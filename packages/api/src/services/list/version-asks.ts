import { ORPCError } from "@orpc/server";
import { db, type Tx } from "@repo/db";
import { listEntries } from "@repo/db/schema";
import {
  planVersionPrices,
  type SideAsk,
  sideKey,
  type VersionBoxes,
  type VersionRow,
} from "@repo/lib/list-version";
import { and, eq, isNull, sql } from "drizzle-orm";
import type * as z from "zod";

import type { updateEntryPricesInputSchema } from "../../schemas/list";
import { lockList } from "./lock";
import { touchList } from "./shared";

const ofSlugs = (listId: number, slugs: string[]) =>
  and(
    eq(listEntries.listId, listId),
    isNull(listEntries.ruleId),
    sql`${listEntries.collectionSlug} = ANY(${sql.param(slugs)}::text[])`,
  );

/** A writer takes `lockList` first, or two adds at once each keep their own price. */
export function readVersionRows(
  from: typeof db | Tx,
  listId: number,
  slugs: string[],
): Promise<VersionRow[]> {
  return from
    .select({
      id: listEntries.id,
      slug: sql<string>`${listEntries.collectionSlug}`,
      version: listEntries.version,
      price: listEntries.price,
      isQyop: listEntries.isQyop,
      note: listEntries.note,
    })
    .from(listEntries)
    .where(ofSlugs(listId, slugs))
    .orderBy(listEntries.id);
}

/** Call only after `lockList`. */
export async function writeSideAsks(tx: Tx, listId: number, asks: readonly SideAsk[]) {
  if (asks.length === 0) return;
  await tx.execute(sql`
    UPDATE ${listEntries} AS e
    SET price = v.price, is_qyop = v.is_qyop, note = v.note,
        version = CASE WHEN v.original THEN 'original' ELSE e.version END
    FROM unnest(
      ${sql.param(asks.map((a) => a.slug))}::text[],
      ${sql.param(asks.map((a) => a.reprint))}::boolean[],
      ${sql.param(asks.map((a) => a.price))}::real[],
      ${sql.param(asks.map((a) => a.isQyop))}::boolean[],
      ${sql.param(asks.map((a) => a.note))}::varchar[],
      ${sql.param(asks.map((a) => a.original))}::boolean[]
    ) AS v(slug, reprint, price, is_qyop, note, original)
    WHERE e.list_id = ${listId} AND e.rule_id IS NULL AND e.collection_slug = v.slug
      AND (e.version IS NOT DISTINCT FROM 'reprint') = v.reprint
      AND (e.price, e.is_qyop, e.note, e.version) IS DISTINCT FROM
          (v.price, v.is_qyop, v.note, CASE WHEN v.original THEN 'original' ELSE e.version END)
  `);
}

/** The caller has checked that the list and the collection take a version. */
export async function setVersionPrices(listId: number, slug: string, boxes: VersionBoxes) {
  await db.transaction(async (tx) => {
    await lockList(tx, listId);
    const held = await readVersionRows(tx, listId, [slug]);
    if (held.length === 0) throw new ORPCError("NOT_FOUND");
    const { label, add, asks } = planVersionPrices(held, boxes);
    if (label !== null) {
      await tx
        .update(listEntries)
        .set({ version: label })
        .where(and(ofSlugs(listId, [slug]), isNull(listEntries.version)));
    }
    await writeSideAsks(tx, listId, asks);
    if (add.length === 0) return;
    await tx.insert(listEntries).values(
      add.map((version) => {
        const { price, isQyop, note } = asks.find((a) => a.reprint === (version === "reprint"))!;
        return { listId, collectionSlug: slug, version, price, isQyop, note };
      }),
    );
  });
  await touchList([listId]);
}

/** Writes the whole side, not only the named entries, so a copy added in another tab changes too. */
export async function setSideAsks(
  listId: number,
  updates: z.infer<typeof updateEntryPricesInputSchema>["updates"],
) {
  await db.transaction(async (tx) => {
    await lockList(tx, listId);
    const ids = updates.map((u) => u.entryId);
    const named = await tx
      .select({
        id: listEntries.id,
        slug: sql<string>`${listEntries.collectionSlug}`,
        version: listEntries.version,
        note: listEntries.note,
      })
      .from(listEntries)
      .where(
        and(
          eq(listEntries.listId, listId),
          isNull(listEntries.ruleId),
          sql`${listEntries.id} = ANY(${sql.param(ids)}::int[])`,
        ),
      );
    const entries = new Map(named.map((entry) => [entry.id, entry]));
    const asks = new Map<string, SideAsk>();
    for (const { entryId, price, isQyop, note } of updates) {
      const entry = entries.get(entryId);
      if (!entry) continue;
      asks.set(sideKey(entry), {
        slug: entry.slug,
        reprint: entry.version === "reprint",
        original: false,
        price,
        isQyop,
        note: note === undefined ? entry.note : note,
      });
    }
    await writeSideAsks(tx, listId, [...asks.values()]);
  });
  await touchList([listId]);
}
