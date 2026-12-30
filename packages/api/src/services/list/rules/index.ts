import { ORPCError } from "@orpc/server";
import { db } from "@repo/db";
import type { Tx } from "@repo/db";
import { listEntries, listRule } from "@repo/db/schema";
import type { List } from "@repo/db/schema";
import { and, asc, count, eq, inArray, sql } from "drizzle-orm";

import { rulesNotHeld } from "../../../lib/list-copy";
import { refuse } from "../../../lib/refuse";
import { rulePage } from "../../../lib/rule-groups";
import { ruleSamples } from "../../../lib/rule-samples";
import {
  type ListRuleDef,
  type ListRuleInput,
  RULE_MAX_PER_LIST,
  ruleCovers,
  ruleDef,
  ruleLine,
  ruleProblem,
  type RuleCollection,
} from "../../../schemas/list-rule";
import { fetchCollectionsBySlug } from "../collections";
import { lockList } from "../lock";
import { touchList } from "../shared";
import {
  collectionsKey,
  linkedAddresses,
  readRule,
  ruleCollections,
  syncRuleEntriesTx,
} from "./expand";

export { linkedAddresses, readRule, syncRuleEntries } from "./expand";

const ruleColumns = {
  id: listRule.id,
  listId: listRule.listId,
  kind: listRule.kind,
  artist: listRule.artist,
  season: listRule.season,
  collectionNo: listRule.collectionNo,
  class: listRule.class,
  editions: listRule.editions,
  members: listRule.members,
  prio: listRule.prio,
  skipOwned: listRule.skipOwned,
  version: listRule.version,
  ratio: listRule.ratio,
};

type RuleRow = ListRuleDef & { id: number; listId: number; ratio: number | null };

const ruleFields = {
  id: true,
  listId: true,
  kind: true,
  artist: true,
  season: true,
  collectionNo: true,
  class: true,
  editions: true,
  members: true,
  prio: true,
  skipOwned: true,
  version: true,
  ratio: true,
} as const;

const ownerAddresses = {
  columns: { id: true },
  with: { userAddresses: { columns: { address: true } } },
} as const;

const addressesOf = (owner: { userAddresses: { address: string }[] } | null) =>
  (owner?.userAddresses ?? []).map((row) => row.address.toLowerCase());

const toDef = (row: RuleRow): ListRuleDef => ({
  kind: row.kind,
  artist: row.artist,
  season: row.season,
  collectionNo: row.collectionNo,
  class: row.class,
  editions: row.editions,
  members: row.members,
  prio: row.prio,
  skipOwned: row.skipOwned,
  version: row.version,
});

/** The counts the Add rule dialog shows, for the caller's own holdings. */
export async function previewRule(input: ListRuleInput, userId: string) {
  const def = ruleDef(input);
  const reading = await readRule(def, await linkedAddresses(userId));
  return {
    covers: reading.covers,
    owned: reading.owned,
    canMatch: reading.canMatch,
    problem: ruleProblem(def, reading),
  };
}

function assertWantList(list: Pick<List, "listType">) {
  if (list.listType !== "want") {
    refuse("BAD_REQUEST", "list_rule_not_want", "Only want lists hold rules");
  }
}

async function checkedSlugs(def: ListRuleDef, userId: string) {
  const reading = await readRule(def, await linkedAddresses(userId));
  const problem = ruleProblem(def, reading);
  if (problem === "no_collections") {
    refuse("BAD_REQUEST", "list_rule_no_collections", "No collection matches this rule");
  }
  if (problem === "nothing_to_match") {
    refuse("BAD_REQUEST", "list_rule_nothing_to_match", "You own everything this rule describes");
  }
  return reading.wants.map((want) => want.slug);
}

export async function addRule(
  list: List,
  input: ListRuleInput,
  ratio: number | null,
  userId: string,
) {
  assertWantList(list);
  const def = ruleDef(input);
  const slugs = await checkedSlugs(def, userId);
  const id = await db.transaction(async (tx) => {
    await lockList(tx, list.id);
    const [{ n } = { n: 0 }] = await tx
      .select({ n: count() })
      .from(listRule)
      .where(eq(listRule.listId, list.id));
    if (n >= RULE_MAX_PER_LIST) {
      refuse("BAD_REQUEST", "list_rule_limit", `A list holds up to ${RULE_MAX_PER_LIST} rules`);
    }
    const [row] = await tx
      .insert(listRule)
      .values({ listId: list.id, ...def, ratio })
      .returning({ id: listRule.id });
    await syncRuleEntriesTx(tx, row!.id, slugs);
    return row!.id;
  });
  await touchList([list.id]);
  return { id };
}

async function findRule(list: List, ruleId: number) {
  const [row] = await db
    .select(ruleColumns)
    .from(listRule)
    .where(and(eq(listRule.id, ruleId), eq(listRule.listId, list.id)));
  if (!row) throw new ORPCError("NOT_FOUND");
  return row;
}

/** `ratio` undefined keeps the stored one. */
export async function updateRule(
  list: List,
  ruleId: number,
  input: ListRuleInput,
  ratio: number | null | undefined,
  userId: string,
) {
  assertWantList(list);
  const stored = await findRule(list, ruleId);
  const def = ruleDef(input, stored.version);
  const slugs = await checkedSlugs(def, userId);
  await db.transaction(async (tx) => {
    const updated = await tx
      .update(listRule)
      .set({ ...def, ratio, updatedAt: sql`now()` })
      .where(and(eq(listRule.id, ruleId), eq(listRule.listId, list.id)))
      .returning({ id: listRule.id });
    if (updated.length === 0) throw new ORPCError("NOT_FOUND");
    await syncRuleEntriesTx(tx, ruleId, slugs);
  });
  await touchList([list.id]);
}

export async function deleteRule(list: List, ruleId: number) {
  const rows = await db
    .delete(listRule)
    .where(and(eq(listRule.id, ruleId), eq(listRule.listId, list.id)))
    .returning({ id: listRule.id });
  if (rows.length > 0) await touchList([list.id]);
}

/**
 * Turn into objekts: the rule's entries become the list's own, frozen as they are now.
 * A slug the list already holds by hand is not added twice.
 */
export async function detachRule(list: List, ruleId: number) {
  const changed = await db.transaction(async (tx) => {
    // without it, an add or an overlapping rule at the same moment leaves a collection wanted twice
    await lockList(tx, list.id);
    const [rule] = await tx
      .select({ id: listRule.id, ratio: listRule.ratio })
      .from(listRule)
      .where(and(eq(listRule.id, ruleId), eq(listRule.listId, list.id)))
      .for("update");
    if (!rule) return false;

    await tx.execute(sql`
      DELETE FROM ${listEntries} r
      USING ${listEntries} h
      WHERE r.rule_id = ${ruleId}
        AND h.list_id = ${list.id}
        AND h.rule_id IS NULL
        AND h.collection_slug = r.collection_slug
    `);
    await tx
      .update(listEntries)
      .set({ ruleId: null, ratio: rule.ratio })
      .where(eq(listEntries.ruleId, ruleId));
    await tx.delete(listRule).where(eq(listRule.id, ruleId));
    return true;
  });
  if (changed) await touchList([list.id]);
}

/**
 * Any list's rules by its slug, oldest first; NOT_FOUND when no list has it. `canMatch` counts
 * the entries the rule keeps, which is what matching reads; `owned` and `range` come from the
 * indexer now, for the strip's line.
 */
export async function fetchListRules(slug: string) {
  const list = await db.query.lists.findFirst({
    columns: { id: true },
    where: { slug },
    with: {
      rules: {
        columns: ruleFields,
        orderBy: { id: "asc" },
        extras: {
          canMatch: (rule) => db.$count(listEntries, eq(listEntries.ruleId, rule.id)),
        },
      },
      user: ownerAddresses,
    },
  });
  if (!list) throw new ORPCError("NOT_FOUND");
  const rows = list.rules;
  if (rows.length === 0) return [];

  const addresses = addressesOf(list.user);
  const described = new Map<string, Promise<RuleCollection[]>>();
  const read = await Promise.all(
    rows.map(async (row) => {
      const def = toDef(row);
      const key = collectionsKey(def);
      if (!described.has(key)) described.set(key, ruleCollections(def));
      const reading = await readRule(def, addresses, await described.get(key)!);
      const covered = reading.collections.filter((c) => ruleCovers(def, c));
      const numbers = [...new Set(covered.map((c) => c.collectionNo))].toSorted();
      const samples = ruleSamples(reading.wants.map(({ slug }, id) => ({ id, slug })));
      const rule = Object.assign(def, {
        id: row.id,
        ratio: row.ratio,
        canMatch: row.canMatch,
        covers: reading.covers,
        owned: reading.owned,
        range:
          numbers.length > 0
            ? { from: numbers[0]!, to: numbers.at(-1)!, count: numbers.length }
            : null,
      });
      return { rule, samples };
    }),
  );
  const drawn = await fetchCollectionsBySlug(
    read.flatMap(({ samples }) => samples),
    [],
  );
  const collectionOf = new Map(drawn.map((collection) => [collection.slug, collection]));
  return read.map(({ rule, samples }) =>
    Object.assign(rule, { samples: samples.flatMap((slug) => collectionOf.get(slug) ?? []) }),
  );
}

const SAMPLE_CANDIDATES_PER_RULE = 24;

/**
 * What a list's rules add to it, from its entries alone: how many collections it does not already
 * want by hand, each once however many rules want it, and each rule's samples.
 */
export async function fetchRuleAdditions(listId: number) {
  const [counted, sampled] = await Promise.all([
    // ranked in one pass: a LIMIT per rule was 70 times slower on a broad rule
    db.execute<{ n: number }>(sql`
      SELECT (
        count(DISTINCT collection_slug)
        - count(DISTINCT collection_slug) FILTER (WHERE rule_id IS NULL)
      )::int AS n
      FROM list_entries
      WHERE list_id = ${listId}
    `),
    db.execute<{ id: number; rule_id: number; slug: string }>(sql`
      SELECT id, rule_id, slug
      FROM (
        SELECT
          id,
          rule_id,
          collection_slug AS slug,
          row_number() OVER (PARTITION BY rule_id ORDER BY id DESC) AS place
        FROM list_entries
        WHERE list_id = ${listId} AND rule_id IS NOT NULL AND collection_slug IS NOT NULL
      ) e
      WHERE place <= ${SAMPLE_CANDIDATES_PER_RULE}
      ORDER BY rule_id, id DESC
    `),
  ]);
  const byRule = Map.groupBy(sampled.rows, (entry) => entry.rule_id);
  const slugs = [...byRule.values()].flatMap((entries) => ruleSamples(entries));
  const collectionOf = new Map((await fetchCollectionsBySlug(slugs, [])).map((c) => [c.slug, c]));
  return {
    count: counted.rows[0]?.n ?? 0,
    samples: slugs.flatMap((slug) => collectionOf.get(slug) ?? []),
  };
}

/** The rule definitions of several lists, with each rule's own ratio, for export and the Discord format. */
export async function fetchRuleDefs(listIds: number[]) {
  type Def = ListRuleDef & { ratio: number | null };
  if (listIds.length === 0) return new Map<number, Def[]>();
  const rows = await db
    .select(ruleColumns)
    .from(listRule)
    .where(inArray(listRule.listId, listIds))
    .orderBy(asc(listRule.id));
  const byList = new Map<number, Def[]>();
  for (const row of rows) {
    const defs = byList.get(row.listId) ?? [];
    defs.push(Object.assign(toDef(row), { ratio: row.ratio }));
    byList.set(row.listId, defs);
  }
  return byList;
}

/**
 * See the objekts, a page at a time from `cursor`: the collections the rule describes, grouped
 * by season and collection number, with whether the owner holds each and whether the rule wants
 * it now. The counts and `headed` cover the whole rule; only the page's collections are read
 * whole, which is most of the cost of a rule spanning thousands.
 */
export async function ruleObjekts(slug: string, ruleId: number, cursor?: number) {
  const list = await db.query.lists.findFirst({
    columns: { id: true },
    where: { slug },
    with: { rules: { columns: ruleFields }, user: ownerAddresses },
  });
  if (!list) throw new ORPCError("NOT_FOUND");
  // picked here, not bound in SQL: an id past int4 would fail the whole statement, list lookup included
  const row = list.rules.find((rule) => rule.id === ruleId);
  if (!row) throw new ORPCError("NOT_FOUND");
  const def = toDef(row);
  const reading = await readRule(def, addressesOf(list.user));
  const wanted = new Set(reading.wants.map((want) => want.slug));
  const page = rulePage(
    reading.collections.filter((c) => ruleCovers(def, c)),
    wanted,
    { cursor },
  );
  const full = await fetchCollectionsBySlug(
    page.groups.flatMap((group) => group.objekts.map((c) => c.slug)),
    [],
  );
  const bySlug = new Map(full.map((c) => [c.slug, c]));

  return {
    covers: reading.covers,
    owned: reading.owned,
    canMatch: reading.canMatch,
    headed: page.headed,
    nextCursor: page.nextCursor,
    groups: page.groups.flatMap((group) => {
      const objekts = group.objekts.flatMap((c) => {
        const collection = bySlug.get(c.slug);
        return collection
          ? [
              Object.assign({}, collection, {
                held: reading.held.has(c.slug),
                wanted: wanted.has(c.slug),
              }),
            ]
          : [];
      });
      return objekts.length === 0 ? [] : [Object.assign({}, group, { objekts })];
    }),
  };
}

async function insertRuleCopies(tx: Tx, rows: RuleRow[], targetListId: number) {
  const inserted: number[] = [];
  for (const row of rows) {
    const [copy] = await tx
      .insert(listRule)
      .values({ listId: targetListId, ...toDef(row), ratio: row.ratio })
      .returning({ id: listRule.id });
    await tx.execute(sql`
      INSERT INTO ${listEntries} (list_id, collection_slug, rule_id)
      SELECT ${targetListId}, collection_slug, ${copy!.id}
      FROM ${listEntries} WHERE rule_id = ${row.id}
    `);
    inserted.push(copy!.id);
  }
  return inserted;
}

/** Copy as new list: a want-list copy keeps the rules and, until the next refresh, their entries. */
export async function copyRulesTx(tx: Tx, sourceListId: number, targetListId: number) {
  const rows = await tx
    .select(ruleColumns)
    .from(listRule)
    .where(eq(listRule.listId, sourceListId))
    .orderBy(asc(listRule.id));
  return insertRuleCopies(tx, rows, targetListId);
}

/**
 * Copy from a list: adds the source's rules the target does not already hold by definition, and
 * refuses past the limit. The caller holds the target's row lock, so the count is not racing.
 */
export async function copyRulesIntoTx(tx: Tx, sourceListId: number, targetListId: number) {
  const source = await tx
    .select(ruleColumns)
    .from(listRule)
    .where(eq(listRule.listId, sourceListId))
    .orderBy(asc(listRule.id));
  const held = await tx.select(ruleColumns).from(listRule).where(eq(listRule.listId, targetListId));
  const fresh = rulesNotHeld(source, held);
  if (held.length + fresh.length > RULE_MAX_PER_LIST) {
    refuse("BAD_REQUEST", "list_rule_limit", `A list holds up to ${RULE_MAX_PER_LIST} rules`);
  }
  return insertRuleCopies(tx, fresh, targetListId);
}

/** Rule definitions by id, for the feed's rule tiles. */
export async function fetchRulesById(ruleIds: number[]) {
  if (ruleIds.length === 0) return new Map<number, ListRuleDef>();
  const rows = await db.select(ruleColumns).from(listRule).where(inArray(listRule.id, ruleIds));
  return new Map(rows.map((row) => [row.id, toDef(row)]));
}

/** The Discord format's rule lines of the caller's list. */
export async function ownRuleLines(slug: string, userId: string) {
  const list = await db.query.lists.findFirst({
    columns: { id: true },
    where: { slug, userId },
    with: { rules: { columns: ruleFields, orderBy: { id: "asc" } } },
  });
  return (list?.rules ?? []).map((row) =>
    ruleLine(Object.assign(toDef(row), { ratio: row.ratio })),
  );
}
