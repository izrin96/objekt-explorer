import { db, type Tx } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { listEntries, listRule, userAddress } from "@repo/db/schema";
import { chunk } from "@repo/lib";
import { and, eq, inArray, sql } from "drizzle-orm";

import { ruleEntryDiff } from "../../../lib/rule-entries";
import { type HeldCopies, heldInVersion } from "../../../lib/rule-held";
import {
  expandRule,
  type ListRuleDef,
  type RuleCollection,
  type RuleExpansion,
  type RuleWant,
} from "../../../schemas/list-rule";
import { lockList } from "../lock";
import { decidedSlugs, dropCovered, writeVersions } from "../wants";

type CollectionRow = {
  slug: string;
  artist: RuleCollection["artist"];
  season: string;
  collection_no: string;
  class: string;
  member: string;
  on_offline: RuleCollection["onOffline"];
};

/** Rules with one key describe the same collections, so one read serves them all. */
export const collectionsKey = (rule: ListRuleDef) =>
  [rule.kind, rule.artist, rule.season ?? "*", rule.collectionNo ?? rule.class ?? "*"].join("|");

/** The online collections a rule can describe; `expandRule` applies the rest. */
export async function ruleCollections(rule: ListRuleDef): Promise<RuleCollection[]> {
  const result = await indexer.execute<CollectionRow>(sql`
    SELECT slug, artist, season, collection_no, class, member, on_offline
    FROM collection
    WHERE artist = ${rule.artist}
      AND on_offline = 'online'
      ${rule.season === null ? sql`` : sql`AND season = ${rule.season}`}
      ${
        rule.kind === "collection"
          ? sql`AND collection_no = ${rule.collectionNo ?? ""}`
          : rule.class === null
            ? sql``
            : sql`AND class = ${rule.class}`
      }
    ORDER BY collection_no, member
  `);
  return result.rows.map((row) => ({
    slug: row.slug,
    artist: row.artist,
    season: row.season,
    collectionNo: row.collection_no,
    class: row.class,
    member: row.member,
    onOffline: row.on_offline,
  }));
}

export async function linkedAddresses(userId: string) {
  const rows = await db
    .select({ address: userAddress.address })
    .from(userAddress)
    .where(eq(userAddress.userId, userId));
  return rows.map((row) => row.address.toLowerCase());
}

/** Which of `slugs` the addresses hold any copy of. Restricted to `slugs`, so no wallet is read whole. */
async function heldSlugs(addresses: string[], slugs: string[]): Promise<Set<string>> {
  if (addresses.length === 0 || slugs.length === 0) return new Set();
  const result = await indexer.execute<{ slug: string }>(sql`
    SELECT DISTINCT c.slug
    FROM collection c
    JOIN objekt o ON o.collection_id = c.id
    WHERE c.slug = ANY(${sql.param(slugs)}::text[])
      AND o.owner = ANY(${sql.param(addresses)}::text[])
  `);
  return new Set(result.rows.map((row) => row.slug));
}

async function heldCopies(addresses: string[], slugs: string[]): Promise<HeldCopies[]> {
  if (addresses.length === 0 || slugs.length === 0) return [];
  const { rows } = await indexer.execute<{ slug: string; reprint: boolean; minted_at: number }>(sql`
    SELECT c.slug, coalesce(v.variant = 'reprint', false) AS reprint,
      (extract(epoch FROM min(o.minted_at)) * 1000)::float8 AS minted_at
    FROM collection c
    JOIN objekt o ON o.collection_id = c.id
    LEFT JOIN objekt_variant v ON v.token_id = o.id
    WHERE c.slug = ANY(${sql.param(slugs)}::text[])
      AND o.owner = ANY(${sql.param(addresses)}::text[])
    GROUP BY 1, 2
  `);
  return rows.map(({ slug, reprint, minted_at }) => ({ slug, reprint, mintedAt: minted_at }));
}

export type RuleReading = RuleExpansion & {
  collections: RuleCollection[];
  held: Set<string>;
};

/**
 * A rule's expansion for its owner, from the indexer as it is now. An RS rule describes only the
 * collections in `reprinted`, which the caller passes in, since the worker can't load Redis from here.
 */
export async function readRule(
  rule: ListRuleDef,
  addresses: string[],
  { collections, reprinted }: { collections?: RuleCollection[]; reprinted?: ReadonlySet<string> },
): Promise<RuleReading> {
  let described = collections ?? (await ruleCollections(rule));
  if (rule.version === "reprint") {
    if (!reprinted) throw new Error("An RS rule can't be read without the reprinted slugs");
    described = described.filter((c) => reprinted.has(c.slug));
  }
  const slugs = described.map((c) => c.slug);
  const held =
    rule.version === null
      ? await heldSlugs(addresses, slugs)
      : heldInVersion(rule.version, described, await heldCopies(addresses, slugs));
  return { ...expandRule(rule, described, held), collections: described, held };
}

type SyncedRule = { id: number; listId: number };

const currentEntries = (from: typeof db | Tx, ruleId: number) =>
  from
    .select({ id: listEntries.id, slug: listEntries.collectionSlug, version: listEntries.version })
    .from(listEntries)
    .where(eq(listEntries.ruleId, ruleId));

/** What the rule writes of its `wants`: with a version, none that its list decides otherwise. */
async function ownWants(
  from: typeof db | Tx,
  listId: number,
  version: ListRuleDef["version"],
  wants: readonly RuleWant[],
) {
  if (version === null) return wants;
  const decided = await decidedSlugs(from, listId);
  return wants.filter(({ slug }) => !decided.has(slug));
}

/**
 * Makes a rule's entries match `wants`: inserts the missing, deletes the extra, gives a kept one
 * its new version in place, and keeps every other row and its id, so the alert cursor never reads
 * them as new. Returns whether anything changed; false too when the rule is gone.
 *
 * `readAt` is the rule's `updated_at` when its wants were worked out: a rule edited since then
 * writes nothing, so a refresh never puts back what the owner just changed.
 */
export async function syncRuleEntries(
  rule: SyncedRule,
  wants: readonly RuleWant[],
  readAt?: string,
) {
  return db.transaction(async (tx) => {
    await lockList(tx, rule.listId);
    return syncRuleEntriesTx(tx, rule, wants, readAt);
  });
}

/**
 * Whether a rule's entries differ from `wants`, read without a lock. A refresh calls
 * `syncRuleEntries` only when they do, so an unchanged rule takes no row lock.
 */
export async function ruleEntriesDiffer(
  rule: SyncedRule & Pick<ListRuleDef, "version">,
  wants: readonly RuleWant[],
) {
  const [current, own] = await Promise.all([
    currentEntries(db, rule.id),
    ownWants(db, rule.listId, rule.version, wants),
  ]);
  return Object.values(ruleEntryDiff(current, own)).some((rows) => rows.length > 0);
}

const WRITE_BATCH = 5000;

/**
 * `syncRuleEntries` inside the caller's transaction, so a rule and its entries land together. The
 * caller holds `lockList`, taken before any lock on a rule: the other order deadlocks.
 */
export async function syncRuleEntriesTx(
  tx: Tx,
  { id: ruleId, listId }: SyncedRule,
  wants: readonly RuleWant[],
  readAt?: string,
) {
  const [rule] = await tx
    .select({ updatedAt: listRule.updatedAt, version: listRule.version })
    .from(listRule)
    .where(eq(listRule.id, ruleId))
    .for("update");
  if (!rule || (readAt !== undefined && rule.updatedAt !== readAt)) return false;

  const { stale, missing, changed } = ruleEntryDiff(
    await currentEntries(tx, ruleId),
    await ownWants(tx, listId, rule.version, wants),
  );

  // batched: Postgres binds at most 65,535 parameters per statement, and an any-class rule
  // can cover a whole artist
  await chunk(stale, WRITE_BATCH, async (ids) => {
    await tx
      .delete(listEntries)
      .where(and(eq(listEntries.ruleId, ruleId), inArray(listEntries.id, ids)));
  });
  await writeVersions(tx, changed);
  await chunk(missing, WRITE_BATCH, async (batch) => {
    await tx
      .insert(listEntries)
      .values(
        batch.map(({ slug, version }) => ({ listId, collectionSlug: slug, ruleId, version })),
      );
  });
  if (rule.version === null) await dropCovered(tx, listId);
  return stale.length + missing.length + changed.length > 0;
}
