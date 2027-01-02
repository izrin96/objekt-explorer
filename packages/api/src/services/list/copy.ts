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
  type CopyVersions,
  heldCopiesBySlug,
  heldTokens,
  type OwnedCopy,
  type SourceSet,
  countSets,
  setsCarried,
  withoutHeld,
} from "../../lib/list-copy";
import { refuse } from "../../lib/refuse";
import { type copyPreviewInputSchema, holdsVersion, LIST_SETS_MAX } from "../../schemas/list";
import {
  carriesPrices,
  carriesRatios,
  copyMode,
  copyUnit,
  needsHoldings,
} from "../../schemas/list-copy";
import { type ListPost, listRatioInForce } from "../../schemas/trade-ratio";
import { reprintsAmong } from "../objekt/reprint";
import { assertProfileOwned } from "../profile";
import { type PreparedList, writeList } from "./create";
import { ownedCopiesOf, readCollections, readHandAdded } from "./entries";
import { lockList } from "./lock";
import { copyRulesIntoTx, copyRulesTx, countRulesToCopy } from "./rules";
import { countHeldSets, fetchSetRows, writeSets } from "./sets";
import { dropCovered } from "./wants";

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
        version: listEntries.version,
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
  let versions: CopyVersions | undefined;
  if (
    holdsVersion(target.listType, isProfileBind) &&
    (target.listType === "want") === (source.listType === "want")
  ) {
    const bound = mode === "distinct-collections";
    const [reprintTokens, { versioned }] = await Promise.all([
      reprintsAmong(bound ? entries.flatMap((entry) => entry.objektId ?? []) : []),
      readCollections(bound ? entries.flatMap((entry) => entry.collectionSlug ?? []) : []),
    ]);
    versions = { reprintTokens, versioned };
  }
  const plan = buildCopyRows(mode, entries, owned, prices, ratios, target.listType, versions);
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

async function groupCopied(
  tx: Tx,
  listId: number,
  rows: CopyRow[],
  added: Awaited<ReturnType<typeof insertCopyRows>>,
  sourceSets: readonly SourceSet[],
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

export async function writeCopy(
  source: List & { post: ListPost },
  listType: CopyTarget["listType"],
  prepared: PreparedList,
  rows: CopyRow[],
  sourceSets: readonly SourceSet[],
) {
  return db.transaction(async (tx) => {
    const created = await writeList(tx, prepared);
    const added = await insertCopyRows(tx, created.id, rows);
    const counts = await groupCopied(tx, created.id, rows, added, sourceSets);
    const ratio = listRatioInForce(source.ratio, source.post);
    if (ratio !== null && carriesRatios(source.listType, listType)) {
      await tx.update(lists).set({ ratio }).where(eq(lists.id, created.id));
    }
    if (listType === "want" && source.listType === "want") {
      await copyRulesTx(tx, source.id, created.id);
      await dropCovered(tx, created.id);
    }
    return { changed: created.changed, slug: created.slug, setCounts: counts };
  });
}

/**
 * What adding `source`'s entries to `target` would do: `planCopy` under the target's binding,
 * minus what the target already holds. The source's Ratio for all stays behind: a row with no ratio
 * of its own follows the target. `carried` counts what the plan counts (collections for a bound
 * target holding copies), `skipped` the rows the target already had.
 */
export async function planCopyInto(target: List, source: List, userId: string) {
  const takesRules = target.listType === "want" && source.listType === "want";
  const [plan, held, rules] = await Promise.all([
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
    takesRules ? countRulesToCopy(source.id, target.id) : 0,
  ]);

  const { rows, skipped, overLimit = 0 } = withoutHeld(plan.rows, held, target.listType);
  const carried =
    plan.unit === "collections" && rows.some((row) => row.objektId !== null)
      ? new Set(rows.map((row) => row.collectionSlug)).size
      : rows.length;
  const { sourceSets } = plan;
  const whole = setsCarried(rows, sourceSets, Infinity).groups.length > 0;
  const room = whole ? LIST_SETS_MAX - (await countHeldSets(target.id)) : 0;
  return {
    rows,
    sourceSets,
    counts: { carried, rules, leftOut: plan.leftOut + overLimit, skipped, unit: plan.unit },
    setCounts: countSets(rows, sourceSets, room),
  };
}

export async function writeCopyInto(
  target: List,
  source: List,
  rows: CopyRow[],
  sourceSets: readonly SourceSet[],
) {
  return db.transaction(async (tx) => {
    if (!(await lockList(tx, target.id))) throw new ORPCError("NOT_FOUND");
    const fresh = withoutHeld(rows, await readHandAdded(tx, target.id), target.listType).rows;
    const added = await insertCopyRows(tx, target.id, fresh);
    const counts = await groupCopied(tx, target.id, fresh, added, sourceSets);
    if (target.listType === "want" && source.listType === "want") {
      await copyRulesIntoTx(tx, source.id, target.id);
    }
    if (target.listType === "want") await dropCovered(tx, target.id);
    return counts;
  });
}
