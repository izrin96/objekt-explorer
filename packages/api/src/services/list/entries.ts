import { db, type Tx } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { listEntries, lists } from "@repo/db/schema";
import type { List, ListEntry } from "@repo/db/schema";
import { chunkMap } from "@repo/lib";
import { planVersionAdds, type VersionAdd } from "@repo/lib/list-version";
import { canBeReprint, type ObjektVersion } from "@repo/lib/reprint";
import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type * as z from "zod";

import { TOKEN_CHUNK_SIZE } from "../../constants";
import { collectionAddCounts, tokenAddCounts } from "../../lib/list-add-counts";
import { keepTransferable } from "../../lib/list-transferable";
import { refuse } from "../../lib/refuse";
import { unique } from "../../lib/unique";
import {
  countChange,
  fitWants,
  sameTileIds,
  type VersionTarget,
  versionChange,
} from "../../lib/want-count";
import {
  type AddSource,
  holdsVersion,
  type setCountInputSchema,
  type setRatioInputSchema,
  takesVersion,
  type updateEntryPricesInputSchema,
  WANT_COUNT_MAX,
} from "../../schemas/list";
import { isReprint } from "../objekt/reprint";
import { lockList } from "./lock";
import { touchList } from "./shared";
import { readVersionRows, writeSideAsks } from "./version-asks";
import { dropCovered, writeVersions } from "./wants";

type AddableList = Pick<List, "id" | "listType" | "isProfileBind" | "profileAddress">;

type EntryPricing = { price: number | null; isQyop: boolean; note: string | null };

export function assertTakesPrices(list: Pick<List, "listType">) {
  if (list.listType !== "sale") {
    refuse("BAD_REQUEST", "list_prices_sale_only", "Only sale lists can set prices");
  }
}

export function ownedCopiesOf(owner: string, slugs: string[]) {
  return chunkMap(slugs, TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({
        id: objekts.id,
        slug: collections.slug,
        serial: objekts.serial,
        mintedAt: objekts.mintedAt,
        reprint: isReprint,
        transferable: objekts.transferable,
      })
      .from(objekts)
      .innerJoin(collections, eq(collections.id, objekts.collectionId))
      .where(and(inArray(collections.slug, batch), eq(objekts.owner, owner))),
  );
}

export async function addEntries(
  list: AddableList,
  from: AddSource,
  skipDups: boolean,
  pricing?: EntryPricing,
  topUp = false,
): Promise<{
  rows: ListEntry[];
  skipped: number;
  unowned: number;
  untransferable: number;
  overLimit: number;
  turned?: number;
}> {
  const versions = from.type === "collections" ? from.versions : undefined;
  const versionable = takesVersion(list.listType, list.isProfileBind);
  const takes = holdsVersion(list.listType, list.isProfileBind);
  if (!takes && versions?.some((version) => version !== null)) refuseVersion();
  if (topUp && list.listType !== "want") {
    refuse("BAD_REQUEST", "list_count_list_type", "Only want lists take a count");
  }

  const owner = list.isProfileBind ? list.profileAddress?.toLowerCase() : undefined;

  if (owner) {
    if (from.type === "collections") {
      const slugs = Array.from(new Set(from.slugs));
      const copies = await ownedCopiesOf(owner, slugs);
      const { kept } = keepTransferable(copies);
      const order = new Map(slugs.map((slug, i) => [slug, i]));
      const rows = await insertTokens(
        list.id,
        kept.toSorted((a, b) => order.get(a.slug)! - order.get(b.slug)! || a.serial - b.serial),
        pricing,
      );
      const added = new Set(rows.map((row) => row.collectionSlug));
      return { rows, ...collectionAddCounts({ slugs, copies, addedSlugs: added }), overLimit: 0 };
    }

    const tokenIds =
      from.type === "list" ? await resolveEntryTokens(from.slug, from.entryIds) : from.tokenIds;
    const requested = from.type === "list" ? from.entryIds.length : from.tokenIds.length;
    const unique = Array.from(new Set(tokenIds));

    const found = await chunkMap(unique, TOKEN_CHUNK_SIZE, (batch) =>
      indexer
        .select({
          id: objekts.id,
          owner: objekts.owner,
          slug: collections.slug,
          transferable: objekts.transferable,
        })
        .from(objekts)
        .innerJoin(collections, eq(collections.id, objekts.collectionId))
        .where(inArray(objekts.id, batch)),
    );
    const owned = new Map(found.filter((o) => o.owner === owner).map((o) => [o.id, o]));
    const { kept } = keepTransferable(unique.flatMap((id) => owned.get(id) ?? []));
    const rows = await insertTokens(list.id, kept, pricing);
    return {
      rows,
      ...tokenAddCounts({ requested, tokenIds, held: owned, inserted: rows.length }),
      overLimit: 0,
    };
  }

  if (from.type !== "collections") {
    refuse(
      "BAD_REQUEST",
      "list_collections_required",
      "Collections required for non-profile-bound lists",
    );
  }

  const { known, versioned } = await readCollections(from.slugs);
  if (versionable && versions) {
    const adds = from.slugs.flatMap((slug, i): VersionAdd[] =>
      known.has(slug) ? [{ slug, version: versions[i] ?? null, ...pricing }] : [],
    );
    if (adds.some((add) => add.version !== null && !versioned.has(add.slug))) refuseVersion();
    const rows = await addVersioned(list.id, adds, skipDups);
    return {
      rows,
      skipped: from.slugs.length - rows.length,
      unowned: 0,
      untransferable: 0,
      overLimit: 0,
    };
  }
  if (list.listType === "want") {
    const wants = from.slugs.flatMap((slug, i) => {
      const version = versions?.[i] ?? null;
      return known.has(slug) && (version === null || versioned.has(slug))
        ? [{ slug, version }]
        : [];
    });
    const { rows, skipped, overLimit, turned } = await addWants(list.id, wants, skipDups, topUp);
    const taken = new Set(wants.map((want) => want.slug));
    const dropped = topUp
      ? unique(from.slugs.filter((slug) => !taken.has(slug))).length
      : from.slugs.length - wants.length;
    return {
      rows,
      skipped: dropped + skipped,
      unowned: 0,
      untransferable: 0,
      overLimit,
      turned,
    };
  }
  let slugs = from.slugs.filter((slug) => known.has(slug));
  if (skipDups) {
    const existing = await db
      .selectDistinct({ slug: listEntries.collectionSlug })
      .from(listEntries)
      .where(and(eq(listEntries.listId, list.id), isNull(listEntries.ruleId)));
    const existingSlugs = new Set(existing.map((entry) => entry.slug));
    slugs = Array.from(new Set(slugs)).filter((slug) => !existingSlugs.has(slug));
  }

  const rows =
    slugs.length === 0
      ? []
      : await db.transaction((tx) =>
          chunkMap(slugs, TOKEN_CHUNK_SIZE, (batch) =>
            tx
              .insert(listEntries)
              // oxlint-disable-next-line oxc/no-map-spread
              .values(
                batch.map((collectionSlug) => ({ listId: list.id, collectionSlug, ...pricing })),
              )
              .returning(),
          ),
        );
  if (rows.length > 0) await touchList([list.id]);
  return {
    rows,
    skipped: from.slugs.length - rows.length,
    unowned: 0,
    untransferable: 0,
    overLimit: 0,
  };
}

const handAdded = (tx: Tx, listId: number, slugs: string[]) =>
  tx
    .select({
      id: listEntries.id,
      slug: sql<string>`${listEntries.collectionSlug}`,
      ratio: listEntries.ratio,
      note: listEntries.note,
      createdAt: listEntries.createdAt,
      version: listEntries.version,
    })
    .from(listEntries)
    .where(
      and(
        eq(listEntries.listId, listId),
        isNull(listEntries.ruleId),
        sql`${listEntries.collectionSlug} = ANY(${sql.param(slugs)}::text[])`,
      ),
    )
    .orderBy(listEntries.createdAt, listEntries.id);

const insertWants = (
  tx: Tx,
  listId: number,
  wants: {
    slug: string;
    version?: ObjektVersion;
    ratio: number | null;
    note?: string;
    createdAt?: string;
  }[],
) =>
  chunkMap(wants, TOKEN_CHUNK_SIZE, (batch) =>
    tx
      .insert(listEntries)
      // oxlint-disable-next-line oxc/no-map-spread
      .values(batch.map(({ slug, ...want }) => ({ listId, collectionSlug: slug, ...want })))
      .returning(),
  );

async function addWants(
  listId: number,
  wants: { slug: string; version: ObjektVersion | null }[],
  skipDups: boolean,
  topUp: boolean,
) {
  const slugs = wants.map((want) => want.slug);
  const added = await db.transaction(async (tx) => {
    await lockList(tx, listId);
    const {
      add,
      turn = [],
      turned = 0,
      ...counts
    } = fitWants(
      slugs,
      await handAdded(tx, listId, slugs),
      skipDups,
      wants.map((want) => want.version),
      topUp,
    );
    await writeVersions(tx, turn);
    const rows = await insertWants(tx, listId, add);
    await dropCovered(tx, listId);
    return { rows, turned, ...counts };
  });
  if (added.rows.length > 0 || added.turned > 0) await touchList([listId]);
  return added;
}

function refuseVersion(): never {
  refuse("BAD_REQUEST", "list_version", "This objekt or list takes no Original or RS");
}

async function addVersioned(listId: number, adds: VersionAdd[], skipDups: boolean) {
  if (adds.length === 0) return [];
  const slugs = unique(adds.map((add) => add.slug));
  const rows = await db.transaction(async (tx) => {
    await lockList(tx, listId);
    const held = await readVersionRows(tx, listId, slugs);
    const { add, asks } = planVersionAdds(held, adds, { skipDups });
    await writeSideAsks(tx, listId, asks);
    return chunkMap(add, TOKEN_CHUNK_SIZE, (batch) =>
      tx
        .insert(listEntries)
        // oxlint-disable-next-line oxc/no-map-spread
        .values(batch.map(({ slug, ...row }) => ({ listId, collectionSlug: slug, ...row })))
        .returning(),
    );
  });
  if (rows.length > 0) await touchList([listId]);
  return rows;
}

export async function readCollections(slugs: string[]) {
  const found = await chunkMap(unique(slugs), TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({
        slug: collections.slug,
        artist: collections.artist,
        season: collections.season,
        onOffline: collections.onOffline,
      })
      .from(collections)
      .where(inArray(collections.slug, batch)),
  );
  return {
    known: new Set(found.map((row) => row.slug)),
    versioned: new Set(found.filter(canBeReprint).map((row) => row.slug)),
  };
}

export const readHandAdded = (from: typeof db | Tx, listId: number) =>
  from
    .select({
      id: listEntries.id,
      collectionSlug: listEntries.collectionSlug,
      objektId: listEntries.objektId,
      price: listEntries.price,
      isQyop: listEntries.isQyop,
      note: listEntries.note,
      version: listEntries.version,
    })
    .from(listEntries)
    .where(and(eq(listEntries.listId, listId), isNull(listEntries.ruleId)));

async function resolveEntryTokens(slug: string, entryIds: number[]) {
  const source = await db.query.lists.findFirst({ columns: { id: true }, where: { slug } });
  if (!source) return [];

  const entries = await chunkMap(entryIds, TOKEN_CHUNK_SIZE, (batch) =>
    db
      .select({ objektId: listEntries.objektId })
      .from(listEntries)
      .where(
        and(
          eq(listEntries.listId, source.id),
          inArray(listEntries.id, batch),
          isNotNull(listEntries.objektId),
        ),
      ),
  );
  return entries.flatMap((entry) => (entry.objektId ? [entry.objektId] : []));
}

async function insertTokens(
  listId: number,
  tokens: { id: string; slug: string }[],
  pricing?: EntryPricing,
) {
  if (tokens.length === 0) return [];
  const inserted = await db.transaction((tx) =>
    chunkMap(tokens, TOKEN_CHUNK_SIZE, (batch) =>
      tx
        .insert(listEntries)
        .values(
          // oxlint-disable-next-line oxc/no-map-spread
          batch.map((token) => ({
            listId,
            objektId: token.id,
            collectionSlug: token.slug,
            ...pricing,
          })),
        )
        .onConflictDoNothing()
        .returning(),
    ),
  );
  if (inserted.length > 0) await touchList([listId]);
  return inserted;
}

/** A sale list's prices, QYOP flags and notes, one statement for the batch. */
export async function setEntryPrices(
  listId: number,
  updates: z.infer<typeof updateEntryPricesInputSchema>["updates"],
) {
  await db.execute(sql`
      UPDATE ${listEntries}
      SET price = v.price,
          is_qyop = v.is_qyop,
          note = CASE WHEN v.has_note THEN v.note ELSE ${listEntries.note} END
      FROM unnest(
        ${sql.param(updates.map((u) => u.entryId))}::int[],
        ${sql.param(updates.map((u) => u.price))}::real[],
        ${sql.param(updates.map((u) => u.isQyop))}::boolean[],
        ${sql.param(updates.map((u) => u.note !== undefined))}::boolean[],
        ${sql.param(updates.map((u) => u.note ?? null))}::varchar[]
      ) AS v(id, price, is_qyop, has_note, note)
      WHERE ${listEntries.id} = v.id AND ${listEntries.listId} = ${listId}
    `);
  await touchList([listId]);
}

/** Sets the ratio of a list's own entries; refuses, writing nothing, unless every id is one. */
export async function setEntryRatio(
  listId: number,
  entryIds: number[],
  ratio: z.infer<typeof setRatioInputSchema>["ratio"],
) {
  const ids = [...new Set(entryIds)];
  const inIds = sql`${listEntries.id} = ANY(${sql.param(ids)}::int[])`;
  const ownEntries = and(inIds, eq(listEntries.listId, listId), isNull(listEntries.ruleId));
  await db.transaction(async (tx) => {
    const found = await tx
      .select({ id: listEntries.id })
      .from(listEntries)
      .where(ownEntries)
      .for("update");
    if (found.length !== ids.length) {
      refuse(
        "BAD_REQUEST",
        "list_ratio_entry",
        "A rule's objekts take the rule's ratio, and every entry must be on the list",
      );
    }
    await tx.update(listEntries).set({ ratio }).where(ownEntries);
  });
  await touchList([listId]);
}

/**
 * Sets the note of a list's own entries, on a want list of their whole tiles; refuses, writing
 * nothing, unless every id is one.
 */
export async function setEntryNote(
  list: Pick<List, "id" | "listType">,
  entryIds: number[],
  note: string | null,
) {
  const ids = new Set(entryIds);
  await db.transaction(async (tx) => {
    await lockList(tx, list.id);
    const found = await tx
      .select({ id: listEntries.id, slug: sql<string>`${listEntries.collectionSlug}` })
      .from(listEntries)
      .where(
        and(
          eq(listEntries.listId, list.id),
          isNull(listEntries.ruleId),
          sql`${listEntries.id} = ANY(${sql.param([...ids])}::int[])`,
        ),
      );
    if (found.length !== ids.size) {
      refuse(
        "BAD_REQUEST",
        "list_note_entry",
        "A rule's objekts take no note, and every entry must be on the list",
      );
    }
    const written =
      list.listType === "want"
        ? sameTileIds(await handAdded(tx, list.id, unique(found.map((row) => row.slug))), ids)
        : [...ids];
    await tx
      .update(listEntries)
      .set({ note })
      .where(sql`${listEntries.id} = ANY(${sql.param(written)}::int[])`);
  });
  await touchList([list.id]);
}

export async function setEntryCount(
  listId: number,
  {
    collectionSlugs,
    original,
    reprint,
    count,
    removeOnReceive,
  }: Omit<z.infer<typeof setCountInputSchema>, "slug">,
) {
  await db.transaction(async (tx) => {
    await lockList(tx, listId);
    const { missing, removeIds, add, overLimit } = countChange(
      await handAdded(tx, listId, unique([...collectionSlugs, ...original, ...reprint])),
      collectionSlugs,
      count,
      { original, reprint },
    );
    if (missing.length > 0) {
      refuse(
        "BAD_REQUEST",
        "list_count_entry",
        "Every collection must be on the list as its own objekt, not only through a rule",
      );
    }
    if (overLimit) refuseOverVersions();
    if (removeIds.length > 0) {
      await tx
        .delete(listEntries)
        .where(sql`${listEntries.id} = ANY(${sql.param(removeIds)}::int[])`);
    }
    await insertWants(tx, listId, add);
    if (removeOnReceive) {
      await tx.update(lists).set({ removeOnReceive }).where(eq(lists.id, listId));
    }
  });
  await touchList([listId]);
}

function refuseOverVersions(): never {
  refuse(
    "BAD_REQUEST",
    "list_count_versions",
    `Original and RS together can be ${WANT_COUNT_MAX} at most`,
  );
}

export async function setEntryVersion(
  listId: number,
  collectionSlugs: string[],
  target: VersionTarget,
) {
  if (!("version" in target) && target.original + target.reprint > WANT_COUNT_MAX) {
    refuseOverVersions();
  }
  const { versioned } = await readCollections(collectionSlugs);
  const change = await db.transaction(async (tx) => {
    await lockList(tx, listId);
    const rows = await handAdded(tx, listId, [...versioned]);
    const planned = versionChange(rows, collectionSlugs, target);
    if (planned.removeIds.length > 0) {
      await tx
        .delete(listEntries)
        .where(sql`${listEntries.id} = ANY(${sql.param(planned.removeIds)}::int[])`);
    }
    await writeVersions(tx, planned.update);
    await insertWants(tx, listId, planned.add);
    return planned;
  });
  if (change.update.length + change.removeIds.length + change.add.length > 0) {
    await touchList([listId]);
  }
  return { skipped: change.skipped };
}

/** Removes a list's own entries (never a rule's), returning the ids that were there. */
export async function removeEntries(listId: number, entryIds: number[]) {
  const rows = await db
    .delete(listEntries)
    .where(
      and(
        inArray(listEntries.id, entryIds),
        eq(listEntries.listId, listId),
        isNull(listEntries.ruleId),
      ),
    )
    .returning({ id: listEntries.id });
  if (rows.length > 0) await touchList([listId]);
  return rows;
}
