import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { listEntries } from "@repo/db/schema";
import type { List, ListEntry } from "@repo/db/schema";
import { chunkMap } from "@repo/lib";
import { and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import type * as z from "zod";

import { TOKEN_CHUNK_SIZE } from "../../constants";
import { collectionAddCounts, tokenAddCounts } from "../../lib/list-add-counts";
import { keepTransferable } from "../../lib/list-transferable";
import { refuse } from "../../lib/refuse";
import {
  type AddSource,
  type setRatioInputSchema,
  type updateEntryPricesInputSchema,
} from "../../schemas/list";
import { touchList } from "./shared";

type AddableList = Pick<List, "id" | "isProfileBind" | "profileAddress">;

type EntryPricing = { price: number | null; isQyop: boolean; note: string | null };

export function assertTakesPrices(list: Pick<List, "listType">) {
  if (list.listType !== "sale") {
    refuse("BAD_REQUEST", "list_prices_sale_only", "Only sale lists can set prices");
  }
}

/** Every copy `owner` holds of the collections named by `slugs`, with its slug and serial. */
export function ownedCopiesOf(owner: string, slugs: string[]) {
  return chunkMap(slugs, TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({
        id: objekts.id,
        slug: collections.slug,
        serial: objekts.serial,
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
): Promise<{ rows: ListEntry[]; skipped: number; unowned: number; untransferable: number }> {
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
      return { rows, ...collectionAddCounts({ slugs, copies, addedSlugs: added }) };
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
    };
  }

  if (from.type !== "collections") {
    refuse(
      "BAD_REQUEST",
      "list_collections_required",
      "Collections required for non-profile-bound lists",
    );
  }

  const known = await knownSlugs(from.slugs);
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
  return { rows, skipped: from.slugs.length - rows.length, unowned: 0, untransferable: 0 };
}

async function knownSlugs(slugs: string[]) {
  const found = await chunkMap(Array.from(new Set(slugs)), TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({ slug: collections.slug })
      .from(collections)
      .where(inArray(collections.slug, batch)),
  );
  return new Set(found.map((row) => row.slug));
}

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
