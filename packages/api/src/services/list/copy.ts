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
import { buildCopyRows, type CopyRow, type OwnedCopy, withoutHeld } from "../../lib/list-copy";
import { refuse } from "../../lib/refuse";
import { type copyPreviewInputSchema } from "../../schemas/list";
import {
  carriesPrices,
  carriesRatios,
  copyMode,
  copyUnit,
  needsHoldings,
} from "../../schemas/list-copy";
import { assertProfileOwned } from "../profile";
import { type PreparedList, writeList } from "./create";
import { ownedCopiesOf } from "./entries";
import { copyRulesIntoTx, copyRulesTx } from "./rules";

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

  // the entries read never refuses, so the profile check is still the first refusal
  const [entries] = await Promise.all([
    db
      .select({
        collectionSlug: listEntries.collectionSlug,
        objektId: listEntries.objektId,
        price: listEntries.price,
        isQyop: listEntries.isQyop,
        note: listEntries.note,
        ratio: listEntries.ratio,
      })
      .from(listEntries)
      // a rule's entries travel as the rule (`copyRules`), or not at all
      .where(and(eq(listEntries.listId, source.id), isNull(listEntries.ruleId)))
      .orderBy(listEntries.id),
    profile ? assertProfileOwned(profile, userId) : undefined,
  ]);

  let owned: ReadonlySet<string> | ReadonlyMap<string, OwnedCopy[]> = new Set<string>();
  if (profile) {
    const owner = profile.toLowerCase();

    if (mode === "tokens") {
      const ids = Array.from(new Set(entries.flatMap((entry) => entry.objektId ?? [])));
      const found = await chunkMap(ids, TOKEN_CHUNK_SIZE, (batch) =>
        indexer
          .select({ id: objekts.id })
          .from(objekts)
          .where(and(inArray(objekts.id, batch), eq(objekts.owner, owner))),
      );
      owned = new Set(found.map((row) => row.id));
    } else {
      const slugs = Array.from(new Set(entries.flatMap((entry) => entry.collectionSlug ?? [])));
      const copies = await ownedCopiesOf(owner, slugs);
      const bySlug = new Map<string, OwnedCopy[]>();
      for (const copy of copies) {
        const held = bySlug.get(copy.slug);
        if (held) held.push(copy);
        else bySlug.set(copy.slug, [copy]);
      }
      owned = bySlug;
    }
  }

  const plan = buildCopyRows(
    mode,
    entries,
    owned,
    carriesPrices(source.listType, target.listType),
    carriesRatios(source.listType, target.listType),
  );
  return { ...plan, unit: copyUnit(mode) };
}

/** Inserts planned rows into a list in chunks. */
export async function insertCopyRows(tx: Tx, listId: number, rows: CopyRow[]) {
  for (let i = 0; i < rows.length; i += TOKEN_CHUNK_SIZE) {
    await tx
      .insert(listEntries)
      // oxlint-disable-next-line oxc/no-map-spread
      .values(rows.slice(i, i + TOKEN_CHUNK_SIZE).map((row) => ({ listId, ...row })))
      .onConflictDoNothing();
  }
}

/** Creates the copy, its rows, a carried Ratio for all and a want list's rules, in one transaction. */
export async function writeCopy(
  source: List,
  listType: CopyTarget["listType"],
  prepared: PreparedList,
  rows: CopyRow[],
) {
  return db.transaction(async (tx) => {
    const created = await writeList(tx, prepared);
    await insertCopyRows(tx, created.id, rows);
    if (source.ratio !== null && carriesRatios(source.listType, listType)) {
      await tx.update(lists).set({ ratio: source.ratio }).where(eq(lists.id, created.id));
    }
    // any other copy drops the rules with the objekts they want
    if (listType === "want" && source.listType === "want") {
      await copyRulesTx(tx, source.id, created.id);
    }
    return created;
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
    db
      .select({ collectionSlug: listEntries.collectionSlug, objektId: listEntries.objektId })
      .from(listEntries)
      .where(and(eq(listEntries.listId, target.id), isNull(listEntries.ruleId))),
  ]);

  const ratio = carriesRatios(source.listType, target.listType) ? source.ratio : null;
  const withRatios =
    ratio === null ? plan.rows : plan.rows.map((row) => ({ ...row, ratio: row.ratio ?? ratio }));
  const { rows, skipped } = withoutHeld(withRatios, held);
  const carried =
    plan.unit === "collections" && rows.some((row) => row.objektId !== null)
      ? new Set(rows.map((row) => row.collectionSlug)).size
      : rows.length;
  return { rows, carried, leftOut: plan.leftOut, skipped, unit: plan.unit };
}

/**
 * Adds the source's rows, and a want list's rules from a want list, to the target in one
 * transaction. What the target holds is read under its row lock, the lock Add rule queues on, so
 * two copies or adds can't pass the rule limit or add a row twice together.
 */
export async function writeCopyInto(target: List, source: List, rows: CopyRow[]) {
  await db.transaction(async (tx) => {
    const [locked] = await tx
      .select({ id: lists.id })
      .from(lists)
      .where(eq(lists.id, target.id))
      .for("no key update");
    if (!locked) throw new ORPCError("NOT_FOUND");
    const held = await tx
      .select({ collectionSlug: listEntries.collectionSlug, objektId: listEntries.objektId })
      .from(listEntries)
      .where(and(eq(listEntries.listId, target.id), isNull(listEntries.ruleId)));
    await insertCopyRows(tx, target.id, withoutHeld(rows, held).rows);
    if (target.listType === "want" && source.listType === "want") {
      await copyRulesIntoTx(tx, source.id, target.id);
    }
  });
}
