import type { Tx } from "@repo/db";
import { sql } from "drizzle-orm";

import type { GoneItem } from "../../lib/offer-notes";

type Row = {
  id: number;
  offer_id: number;
  side: GoneItem["side"];
  collection_slug: string;
  objekt_id: string;
};

const goneItems = (rows: Row[]): GoneItem[] =>
  rows.map((row) => ({
    id: row.id,
    offerId: row.offer_id,
    side: row.side,
    collectionSlug: row.collection_slug,
    objektId: row.objekt_id,
  }));

/**
 * Marks what an accept took out of the offers it cancelled. Only an objekt with the same giver in
 * both is marked: after its profile moved to another account, nobody in the old offer traded it.
 */
export async function markTraded(
  tx: Tx,
  offerIds: number[],
  traded: { objektId: string; giverId: string }[],
) {
  if (offerIds.length === 0 || traded.length === 0) return [];
  const { rows } = await tx.execute<Row>(sql`
    UPDATE offer_item i SET gone = true
    FROM offer o, unnest(
      ${sql.param(traded.map((t) => t.objektId))}::text[],
      ${sql.param(traded.map((t) => t.giverId))}::text[]
    ) AS t(objekt_id, giver_id)
    WHERE i.offer_id = ANY(${sql.param(offerIds)}::int[]) AND o.id = i.offer_id
      AND i.objekt_id = t.objekt_id
      AND t.giver_id = CASE WHEN i.side = 'give' THEN o.from_user_id ELSE o.to_user_id END
    RETURNING i.id, i.offer_id, i.side, i.collection_slug, i.objekt_id
  `);
  return goneItems(rows);
}

/** Marks these items, where their offer is one of `offerIds`: the ones the caller did cancel. */
export async function markItems(tx: Tx, offerIds: number[], itemIds: number[]) {
  if (offerIds.length === 0 || itemIds.length === 0) return [];
  const { rows } = await tx.execute<Row>(sql`
    UPDATE offer_item i SET gone = true
    WHERE i.id = ANY(${sql.param(itemIds)}::int[]) AND i.offer_id = ANY(${sql.param(offerIds)}::int[])
    RETURNING i.id, i.offer_id, i.side, i.collection_slug, i.objekt_id
  `);
  return goneItems(rows);
}
