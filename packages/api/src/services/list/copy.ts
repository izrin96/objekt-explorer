import { ORPCError } from "@orpc/server";
import { db, type Tx } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { objekts } from "@repo/db/indexer/schema";
import { listEntries, lists } from "@repo/db/schema";
import type { List } from "@repo/db/schema";
import { chunkMap } from "@repo/lib";
import { and, eq, inArray, isNull } from "drizzle-orm";
import type * as z from "zod";

import { TOKEN_CHUNK_SIZE } from "../../constants";
import {
  buildCopyRows,
  type CopyRow,
  heldCopiesBySlug,
  heldTokens,
  type OwnedCopy,
  countSets,
  setsCarried,
  withoutHeld,
} from "../../lib/list-copy";
import { refuse } from "../../lib/refuse";
import { type copyPreviewInputSchema, LIST_SETS_MAX } from "../../schemas/list";
import {
  carriesPrices,
  carriesRatios,
  copyMode,
  copyUnit,
  needsHoldings,
} from "../../schemas/list-copy";
import { assertProfileOwned } from "../profile";
import { type PreparedList, writeList } from "./create";
import { ownedCopiesOf, readHandAdded } from "./entries";
import { lockList } from "./lock";
import { copyRulesIntoTx, copyRulesTx } from "./rules";
import { countHeldSets, fetchSetRows, writeSets } from "./sets";

type CopyTarget = Pick<
  z.infer<typeof copyPreviewInputSchema>,
  "listType" | "isProfileBind" | "profileAddress"
>;

/**
 * What a copy of `source` would hold under `target`'s binding, read but not written.
 * A bound target's profile is checked before its holdings are read.
 */
export async function planCopy(source: List, target: CopyTarget, userId: string) {
  const isProfileBind = ["have", "sale"].includes(target.listType) && target.isProfileBind;
  const binding = { ...target, isProfileBind };
  const mode = copyMode(source, binding);
  const holdings = needsHoldings(mode);
  if (holdings && !target.profileAddress) {
    refuse(
      "BAD_REQUEST",
      "list_profile_required",
      "Profile address is required for profile-bound lists",
    );
  }
  const profile = holdings ? target.profileAddress : null;

  const [entries, , setRows] = await Promise.all([
    db
      .select({
        collectionSlug: listEntries.collectionSlug,
        objektId: listEntries.objektId,
        price: listEntries.price,
        isQyop: listEntries.isQyop,
        note: listEntries.note,
        ratio: listEntries.ratio,
        sourceSetId: listEntries.bundleId,
      })
      .from(listEntries)
      .where(and(eq(listEntries.listId, source.id), isNull(listEntries.ruleId)))
      .orderBy(listEntries.id),
    profile ? assertProfileOwned(profile, userId) : undefined,
    mode === "tokens" ? fetchSetRows({ listIds: [source.id] }) : [],
  ]);

  let owned: ReadonlySet<string> | ReadonlyMap<string, OwnedCopy[]> = new Set<string>();
  if (profile) {
    const owner = profile.toLowerCase();

    if (mode === "tokens") {
      const ids = Array.from(new Set(entries.flatMap((entry) => entry.objektId ?? [])));
      const found = await chunkMap(ids, TOKEN_CHUNK_SIZE, (batch) =>
        indexer
          .select({ id: objekts.id, transferable: objekts.transferable })
          .from(objekts)
          .where(and(inArray(objekts.id, batch), eq(objekts.owner, owner))),
      );
      owned = heldTokens(found);
    } else {
      const slugs = Array.from(new Set(entries.flatMap((entry) => entry.collectionSlug ?? [])));
      owned = heldCopiesBySlug(await ownedCopiesOf(owner, slugs));
    }
  }

  const prices = carriesPrices(source.listType, target.listType);
  const ratios = carriesRatios(source.listType, target.listType);
  const plan = buildCopyRows(mode, entries, owned, prices, ratios, target.listType);
  // a set's price goes with entry prices, its number with ratios: sale to sale, have to have
  const sourceSets = setRows.map((set) =>
    Object.assign(set, { price: prices ? set.price : null, asks: ratios ? set.asks : null }),
  );
  return { ...plan, unit: copyUnit(mode), sourceSets };
}

export async function insertCopyRows(tx: Tx, listId: number, rows: CopyRow[]) {
  return chunkMap(rows, TOKEN_CHUNK_SIZE, (batch) =>
    tx
      .insert(listEntries)
      // oxlint-disable-next-line oxc/no-map-spread
      .values(batch.map(({ sourceSetId: _, ...row }) => ({ listId, ...row })))
      .onConflictDoNothing()
      .returning({ id: listEntries.id, objektId: listEntries.objektId }),
  );
}

/**
 * Groups the rows really inserted as the source had them. A row the target skipped leaves its set
 * short, so the rest of that set stays loose.
 */
async function groupCopied(
  tx: Tx,
  listId: number,
  rows: CopyRow[],
  added: Awaited<ReturnType<typeof insertCopyRows>>,
  sourceSets: Awaited<ReturnType<typeof planCopy>>["sourceSets"],
) {
  const setOf = new Map(rows.map((row) => [row.objektId, row.sourceSetId]));
  const inserted = added.map(({ id, objektId }) => ({ id, sourceSetId: setOf.get(objektId) }));
  const { groups, loosened } = setsCarried(inserted, sourceSets, Infinity);
  if (groups.length === 0 && loosened === 0) return undefined;

  const written =
    groups.length === 0
      ? 0
      : await writeSets(
          tx,
          listId,
          groups.map(({ set, rows }) => ({
            entryIds: rows.map((row) => row.id),
            price: set.price,
            asks: set.asks,
          })),
        );
  const overLimit = groups.slice(written).reduce((sum, group) => sum + group.rows.length, 0);
  return { sets: written, loosened: loosened + overLimit };
}

/** Creates the copy, its rows and sets, a carried Ratio for all and a want list's rules, in one transaction. */
export async function writeCopy(
  source: List,
  listType: CopyTarget["listType"],
  prepared: PreparedList,
  rows: CopyRow[],
  sourceSets: Awaited<ReturnType<typeof planCopy>>["sourceSets"],
) {
  return db.transaction(async (tx) => {
    const created = await writeList(tx, prepared);
    const added = await insertCopyRows(tx, created.id, rows);
    const counts = await groupCopied(tx, created.id, rows, added, sourceSets);
    if (source.ratio !== null && carriesRatios(source.listType, listType)) {
      await tx.update(lists).set({ ratio: source.ratio }).where(eq(lists.id, created.id));
    }
    if (listType === "want" && source.listType === "want") {
      await copyRulesTx(tx, source.id, created.id);
    }
    return { changed: created.changed, slug: created.slug, setCounts: counts };
  });
}

/**
 * What adding `source`'s entries to `target` would do: `planCopy` under the target's binding,
 * minus what the target already holds. A row with no ratio of its own takes the source's Ratio
 * for all, since the target keeps its own; `carried` counts what the plan counts (collections for
 * a bound target holding copies), `skipped` the rows the target already had.
 */
export async function planCopyInto(target: List, source: List, userId: string) {
  const [plan, held] = await Promise.all([
    planCopy(
      source,
      {
        listType: target.listType,
        isProfileBind: target.isProfileBind,
        profileAddress: target.profileAddress,
      },
      userId,
    ),
    readHandAdded(db, target.id),
  ]);

  const ratio = carriesRatios(source.listType, target.listType) ? source.ratio : null;
  const withRatios =
    ratio === null ? plan.rows : plan.rows.map((row) => ({ ...row, ratio: row.ratio ?? ratio }));
  const { rows, skipped } = withoutHeld(withRatios, held);
  const carried =
    plan.unit === "collections" && rows.some((row) => row.objektId !== null)
      ? new Set(rows.map((row) => row.collectionSlug)).size
      : rows.length;
  const { sourceSets } = plan;
  // the target's sets are counted only when a set would be written
  const whole = setsCarried(rows, sourceSets, Infinity).groups.length > 0;
  const room = whole ? LIST_SETS_MAX - (await countHeldSets(target.id)) : 0;
  return {
    rows,
    sourceSets,
    counts: { carried, leftOut: plan.leftOut, skipped, unit: plan.unit },
    setCounts: countSets(rows, sourceSets, room),
  };
}

/**
 * Adds the source's rows and sets, and a want list's rules from a want list, to the target in one
 * transaction. What the target holds is read under its row lock, the lock Add rule queues on, so
 * two copies or adds can't pass the rule limit or add a row twice together.
 */
export async function writeCopyInto(
  target: List,
  source: List,
  rows: CopyRow[],
  sourceSets: Awaited<ReturnType<typeof planCopy>>["sourceSets"],
) {
  return db.transaction(async (tx) => {
    if (!(await lockList(tx, target.id))) throw new ORPCError("NOT_FOUND");
    const fresh = withoutHeld(rows, await readHandAdded(tx, target.id)).rows;
    const added = await insertCopyRows(tx, target.id, fresh);
    const counts = await groupCopied(tx, target.id, fresh, added, sourceSets);
    if (target.listType === "want" && source.listType === "want") {
      await copyRulesIntoTx(tx, source.id, target.id);
    }
    return counts;
  });
}
