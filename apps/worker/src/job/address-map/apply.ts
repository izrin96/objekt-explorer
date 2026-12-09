import type { PoolClient } from "@repo/db/pool";
import { Addresses } from "@repo/lib";
import { open, seal, sessionAad } from "@repo/lib/server/sealed";

import { STAMP_ONE_SQL, TARGETED_SQL } from "../../lib/address-rewrite";
import {
  type AddressMap,
  type ListRow,
  type Profile,
  type TokenRow,
  planLists,
  planProfiles,
  planTokenRows,
  rewriteAddresses,
  sessionAction,
} from "../../lib/address-rewrite-app";

/**
 * The database writes that carry `address_map` entries into stored addresses, shared by
 * `script/apply-address-map.ts` and the `address-map` job (openspec `address-map-auto-apply`).
 * Each takes a dedicated client, since it runs its own transaction.
 */

export type Client = PoolClient;
export type Entry = { abstract_address: string; base_address: string };

/** Never a person's wallet, so never rewritten from or to. */
export const RESERVED = [Addresses.SPIN, Addresses.NULL];

const CHUNK = 20_000;

/** Never throws, so the failure that led here is the one reported. Returns false when it failed. */
async function rollback(client: Client) {
  try {
    await client.query("ROLLBACK");
    return true;
  } catch {
    return false;
  }
}

function chunks<T>(items: readonly T[], size = CHUNK) {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function byAddress<T extends Record<string, unknown>>(
  client: Client,
  text: (param: string) => string,
  addresses: readonly string[],
) {
  const rows: T[] = [];
  for (const slice of chunks(addresses)) {
    rows.push(...(await client.query<T>(text("$1::citext[]"), [slice])).rows);
  }
  return rows;
}

/**
 * One entry's indexer rewrite and its stamp, in one transaction. Returns the rows changed per
 * statement of `TARGETED_SQL`: transfer senders, transfer receivers, objekt owners, votes.
 */
export async function applyIndexerEntry(client: Client, entry: Entry) {
  const values = [entry.abstract_address, entry.base_address];
  const changed: number[] = [];
  try {
    await client.query("BEGIN");
    await client.query("SET LOCAL lock_timeout = '10s'");
    // one account can hold tens of thousands of transfers
    await client.query("SET LOCAL statement_timeout = 0");
    for (const statement of TARGETED_SQL) {
      changed.push((await client.query(statement, values)).rowCount ?? 0);
    }
    await client.query(STAMP_ONE_SQL, values);
    await client.query("COMMIT");
  } catch (error) {
    await rollback(client);
    throw error;
  }
  return changed;
}

type SessionRow = { id: number; userId: string; address: string; sealed: string | null };

export type AppRewrite = {
  /**
   * `planned` wrote nothing (a dry run); `committed` wrote; `needs-key` and `bad-key` wrote
   * nothing because a live mapped session could not be resealed safely.
   */
  status: "planned" | "committed" | "needs-key" | "bad-key";
  profiles: ReturnType<typeof planProfiles>;
  pins: ReturnType<typeof planTokenRows>;
  locks: ReturnType<typeof planTokenRows>;
  lists: ReturnType<typeof planLists>;
  linkEvents: number;
  legs: number;
  sessions: { id: number; address: string; base: string; action: string }[];
  /** live sessions at a mapped address; unchecked when a dry run has no key */
  mappedLive: number;
  written: {
    profilesMoved: number;
    pins: number;
    locks: number;
    lists: number;
    linkEvents: number;
    legs: number;
    sessions: number;
  } | null;
};

/**
 * The app-database rewrite for `map` (design Decision 8 of `base-chain-migration`): profiles,
 * lists, pins, locks, link history, unverified trade legs and Cosmo sessions, in one transaction
 * that holds those tables against writers. With `apply` false it only reads and plans.
 */
export async function rewriteApp(
  client: Client,
  map: AddressMap,
  { apply, key }: { apply: boolean; key: string | undefined },
): Promise<AppRewrite> {
  try {
    // inside the `try`: a lock that times out must still be rolled back, or the pooled connection
    // goes back with an aborted transaction and fails every query after it
    if (apply) {
      await client.query("BEGIN");
      await client.query("SET LOCAL lock_timeout = '10s'");
      await client.query(
        "LOCK TABLE user_address, lists, pins, locked_objekts, address_link_event, trade_leg, cosmo_session IN SHARE ROW EXCLUSIVE MODE",
      );
    }
    const everyAddress = [...new Set([...map.keys(), ...map.values()])];
    const profileRows = await byAddress<Profile>(
      client,
      (
        p,
      ) => `SELECT id, lower(address::text) AS address, nickname::text AS nickname, user_id AS "userId",
          linked_at::text AS "linkedAt", is_default AS "isDefault", banner_img_url AS "bannerImgUrl",
          banner_img_type AS "bannerImgType", banner_updated_at::text AS "bannerUpdatedAt", bio,
          grid_columns AS "gridColumns", cosmo_id AS "cosmoId", last_cosmo_check::text AS "lastCosmoCheck"
        FROM user_address WHERE address = ANY(${p})`,
      everyAddress,
    );
    const profiles = planProfiles(map, profileRows);
    const applied = profiles.applied;
    const appliedAddresses = [...new Set([...applied.keys(), ...applied.values()])];
    const pins = planTokenRows(
      applied,
      await byAddress<TokenRow>(
        client,
        (p) =>
          `SELECT id, lower(address::text) AS address, token_id AS "tokenId" FROM pins WHERE address = ANY(${p})`,
        appliedAddresses,
      ),
    );
    const locks = planTokenRows(
      applied,
      await byAddress<TokenRow>(
        client,
        (p) =>
          `SELECT id, lower(address::text) AS address, token_id AS "tokenId" FROM locked_objekts WHERE address = ANY(${p})`,
        appliedAddresses,
      ),
    );
    const lists = planLists(
      applied,
      await byAddress<ListRow>(
        client,
        (p) =>
          `SELECT id, lower(profile_address::text) AS "profileAddress", profile_slug AS "profileSlug" FROM lists WHERE profile_address = ANY(${p})`,
        appliedAddresses,
      ),
    );
    const linkEvents = (
      await byAddress<{ n: number }>(
        client,
        (p) => `SELECT count(*)::int AS n FROM address_link_event WHERE address = ANY(${p})`,
        [...applied.keys()],
      )
    ).reduce((sum, row) => sum + row.n, 0);
    const { rows: legRows } = await client.query<{ id: number; from: string[]; to: string[] }>(
      `SELECT id, from_addresses AS "from", to_addresses AS "to" FROM trade_leg
       WHERE transfer_id IS NULL AND verified_at IS NULL`,
    );
    const legs = legRows.flatMap((leg) => {
      const from = rewriteAddresses(applied, leg.from);
      const to = rewriteAddresses(applied, leg.to);
      return from || to ? [{ leg, from: from ?? leg.from, to: to ?? leg.to }] : [];
    });

    const { rows: sessionRows } = await client.query<SessionRow>(
      `SELECT id, user_id AS "userId", lower(cosmo_address::text) AS address, cookie_sealed AS sealed FROM cosmo_session`,
    );
    const sessionAt = new Set(sessionRows.map((s) => s.address));
    const live = sessionRows.filter((s) => s.sealed !== null);
    const opens = (s: SessionRow, address: string) => {
      if (!key || s.sealed === null) return null;
      try {
        return open(s.sealed, key, sessionAad(s.userId, address));
      } catch {
        return null;
      }
    };
    const mappedSessions = sessionRows.filter((s) => applied.has(s.address));
    const mappedLive = mappedSessions.filter((s) => s.sealed !== null).length;
    const sessions = mappedSessions.map((s) => {
      const base = applied.get(s.address)!;
      const plaintext = opens(s, s.address);
      return {
        session: s,
        base,
        plaintext,
        action: sessionAction({
          sealed: s.sealed !== null,
          opened: plaintext !== null,
          targetTaken: sessionAt.has(base),
        }),
      };
    });
    const result = (status: AppRewrite["status"], written: AppRewrite["written"]): AppRewrite => ({
      status,
      profiles,
      pins,
      locks,
      lists,
      linkEvents,
      legs: legs.length,
      sessions: sessions.map((s) => ({
        id: s.session.id,
        address: s.session.address,
        base: s.base,
        action: s.action,
      })),
      mappedLive,
      written,
    });

    if (mappedLive > 0) {
      // the wrong key would open nothing and mark every mapped session dead
      const refusal = !key
        ? apply
          ? "needs-key"
          : null
        : live.some((s) => opens(s, s.address) !== null)
          ? null
          : "bad-key";
      if (refusal) {
        if (apply) await client.query("ROLLBACK");
        return result(refusal, null);
      }
    }
    if (!apply) return result("planned", null);

    const moveRows = async (
      table: string,
      column: string,
      moves: { id: number; address: string }[],
    ) => {
      let n = 0;
      for (const slice of chunks(moves)) {
        const { rowCount } = await client.query(
          `UPDATE ${table} t SET ${column} = v.address FROM unnest($1::int[], $2::citext[]) v(id, address) WHERE t.id = v.id`,
          [slice.map((m) => m.id), slice.map((m) => m.address)],
        );
        n += rowCount ?? 0;
      }
      return n;
    };
    const deleteRows = async (table: string, ids: number[]) =>
      ids.length === 0
        ? 0
        : ((await client.query(`DELETE FROM ${table} WHERE id = ANY($1::int[])`, [ids])).rowCount ??
          0);

    await deleteRows(
      "user_address",
      profiles.merges.map((m) => m.deleteId),
    );
    // in chunks, never a statement per merge: tens of thousands of round trips take over an hour
    for (const slice of chunks(profiles.merges)) {
      await client.query(
        `UPDATE user_address t SET address = v.address, nickname = v.nickname, cosmo_id = v.cosmo_id,
           last_cosmo_check = v.last_cosmo_check, user_id = v.user_id, linked_at = v.linked_at,
           is_default = v.is_default, banner_img_url = v.banner_img_url, banner_img_type = v.banner_img_type,
           banner_updated_at = v.banner_updated_at, bio = v.bio, grid_columns = v.grid_columns
         FROM unnest($1::int[], $2::citext[], $3::citext[], $4::int[], $5::timestamptz[], $6::text[],
           $7::timestamptz[], $8::boolean[], $9::text[], $10::text[], $11::timestamptz[], $12::text[], $13::int[])
           v(id, address, nickname, cosmo_id, last_cosmo_check, user_id, linked_at, is_default, banner_img_url,
             banner_img_type, banner_updated_at, bio, grid_columns)
         WHERE t.id = v.id`,
        [
          slice.map((m) => m.keepId),
          slice.map((m) => m.set.address),
          slice.map((m) => m.set.nickname),
          slice.map((m) => m.set.cosmoId),
          slice.map((m) => m.set.lastCosmoCheck),
          slice.map((m) => m.set.userId),
          slice.map((m) => m.set.linkedAt),
          slice.map((m) => m.set.isDefault),
          slice.map((m) => m.set.bannerImgUrl),
          slice.map((m) => m.set.bannerImgType),
          slice.map((m) => m.set.bannerUpdatedAt),
          slice.map((m) => m.set.bio),
          slice.map((m) => m.set.gridColumns),
        ],
      );
    }
    const profilesMoved = await moveRows("user_address", "address", profiles.moves);
    await deleteRows("pins", pins.deletes);
    const pinsMoved = await moveRows("pins", "address", pins.moves);
    await deleteRows("locked_objekts", locks.deletes);
    const locksMoved = await moveRows("locked_objekts", "address", locks.moves);
    const listsMoved = await moveRows("lists", "profile_address", lists.moves);
    let eventsMoved = 0;
    for (const slice of chunks([...applied])) {
      const { rowCount } = await client.query(
        `UPDATE address_link_event e SET address = v.base FROM unnest($1::citext[], $2::citext[]) v(old, base) WHERE e.address = v.old`,
        [slice.map(([old]) => old), slice.map(([, base]) => base)],
      );
      eventsMoved += rowCount ?? 0;
    }
    let legsMoved = 0;
    for (const { leg, from, to } of legs) {
      const { rowCount } = await client.query(
        `UPDATE trade_leg SET from_addresses = $2, to_addresses = $3
         WHERE id = $1 AND transfer_id IS NULL AND verified_at IS NULL`,
        [leg.id, from, to],
      );
      legsMoved += rowCount ?? 0;
    }
    let sessionsMoved = 0;
    for (const { session, base, plaintext, action } of sessions) {
      if (action === "taken") continue;
      sessionsMoved += 1;
      if (action === "reseal") {
        await client.query(
          "UPDATE cosmo_session SET cosmo_address = $2, cookie_sealed = $3 WHERE id = $1",
          [session.id, base, seal(plaintext!, key!, sessionAad(session.userId, base))],
        );
      } else if (action === "dead") {
        await client.query(
          `UPDATE cosmo_session SET cosmo_address = $2, dead_at = now(), cookie_sealed = NULL,
             last_error = 'session_dead', sync_cursor = NULL, sync_requested_at = NULL WHERE id = $1`,
          [session.id, base],
        );
      } else {
        await client.query("UPDATE cosmo_session SET cosmo_address = $2 WHERE id = $1", [
          session.id,
          base,
        ]);
      }
    }
    await client.query("COMMIT");
    return result("committed", {
      profilesMoved,
      pins: pinsMoved,
      locks: locksMoved,
      lists: listsMoved,
      linkEvents: eventsMoved,
      legs: legsMoved,
      sessions: sessionsMoved,
    });
  } catch (error) {
    if (apply) await rollback(client);
    throw error;
  }
}

/** Rows an applied entry left behind or gave up, which nothing retries once it is stamped. */
export type Leftovers = {
  /** lists kept at the old address: the new one already has that slug */
  lists: number;
  /** sessions kept at the old address: the new one already has a session */
  sessions: number;
  /** live sessions that did not open under the key, now dead */
  dead: number;
};

export type EntryOutcome =
  | {
      kind: "applied";
      app: NonNullable<AppRewrite["written"]>;
      merged: number;
      indexer: number[];
      left: Leftovers;
    }
  /** left unapplied in both databases, for the owner */
  | { kind: "refused"; reason: "shared-target" | "moved-again" | "both-linked" }
  /** left for a later run */
  | { kind: "waiting"; reason: "needs-key" | "bad-key" };

/** The app database holds the entry and the indexer does not; the next run finishes it. */
export class HalfAppliedError extends Error {
  constructor(cause: unknown) {
    super(`applied in the app database, not in the indexer: ${String(cause)}`, { cause });
    this.name = "HalfAppliedError";
  }
}

function refusal(rewrite: AppRewrite, keyless: boolean): EntryOutcome | null {
  if (rewrite.status === "needs-key" || rewrite.status === "bad-key") {
    return { kind: "waiting", reason: rewrite.status };
  }
  // a plan without a key leaves live sessions unchecked, and the write would refuse them
  if (rewrite.mappedLive > 0 && keyless) return { kind: "waiting", reason: "needs-key" };
  if (rewrite.profiles.skipped.length > 0) return { kind: "refused", reason: "both-linked" };
  return null;
}

/**
 * One late entry into both databases: the app first, then the indexer history and the stamp, so
 * `applied_at` means both hold it. A failure after the app half leaves the entry unapplied, and
 * the next run finds the app half already done. With `apply` false it plans only.
 *
 * Every entry is planned with plain reads first, and only one that plan accepts opens the write
 * transaction: a refused or waiting entry is read again on every run, and must not queue a lock on
 * seven tables ahead of the web's writes each time.
 */
export async function applyEntry(
  app: Client,
  indexerClient: Client,
  entry: Entry,
  { apply, key }: { apply: boolean; key: string | undefined },
): Promise<EntryOutcome | { kind: "planned"; rewrite: AppRewrite }> {
  const neighbours = await indexerClient.query<{ sharing: number; moved: number }>(
    `SELECT (SELECT count(*) FROM address_map WHERE base_address = $2)::int AS sharing,
       (SELECT count(*) FROM address_map WHERE base_address = $1)::int AS moved`,
    [entry.abstract_address, entry.base_address],
  );
  // two Abstract addresses on one Base wallet means one of the entries is wrong
  if ((neighbours.rows[0]?.sharing ?? 0) > 1) return { kind: "refused", reason: "shared-target" };
  // the old address is a Base wallet an earlier entry moved an account to, so its rows include
  // real Base history, which a rewrite would falsify
  if ((neighbours.rows[0]?.moved ?? 0) > 0) return { kind: "refused", reason: "moved-again" };

  const map = new Map([[entry.abstract_address, entry.base_address]]);
  const plan = await rewriteApp(app, map, { apply: false, key });
  const refusedPlan = refusal(plan, apply && !key);
  if (refusedPlan) return refusedPlan;
  if (!apply) return { kind: "planned", rewrite: plan };

  const rewrite = await rewriteApp(app, map, { apply: true, key });
  // the rows may have changed between the plan and the lock; a skipped entry is in no plan, so
  // the transaction wrote nothing
  const refusedWrite = refusal(rewrite, !key);
  if (refusedWrite) return refusedWrite;

  const written = rewrite.written!;
  const merged = rewrite.profiles.merges.length;
  let changed: number[];
  try {
    changed = await applyIndexerEntry(indexerClient, entry);
  } catch (first) {
    if (merged === 0 && Object.values(written).every((n) => n === 0)) throw first;
    try {
      changed = await applyIndexerEntry(indexerClient, entry);
    } catch (error) {
      throw new HalfAppliedError(error);
    }
  }
  return {
    kind: "applied",
    app: written,
    merged,
    indexer: changed,
    left: {
      lists: rewrite.lists.conflicts.length,
      sessions: rewrite.sessions.filter((s) => s.action === "taken").length,
      dead: rewrite.sessions.filter((s) => s.action === "dead").length,
    },
  };
}
