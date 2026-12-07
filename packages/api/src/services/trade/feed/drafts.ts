import { db } from "@repo/db";
import { sql } from "drizzle-orm";

import { iso } from "../../../lib/time";
import { type DraftRow, notPostedOf } from "../../../lib/trade-drafts";

/**
 * The viewer's post-only lists with the row each is in, if any, read in one statement and grouped
 * by `notPostedOf`: drafts, and new posts taken off Trade.
 */
export async function fetchMyDrafts(userId: string) {
  const { rows } = await db.execute<{
    id: number;
    slug: string;
    list_type: DraftRow["listType"];
    match_have: boolean;
    match_sale: boolean;
    takes_swaps: boolean;
    created_at: string;
    updated_at: string;
    count: number;
    rules: number;
    post_id: number | null;
    number: number | null;
    name: string | null;
    open_to_offers: boolean | null;
    on_trade: boolean;
    all_post_only: boolean;
  }>(sql`
    SELECT l.id, l.slug, l.list_type, l.match_have, l.match_sale, l.takes_swaps,
      l.created_at::text AS created_at, l.updated_at::text AS updated_at,
      (SELECT count(*)::int FROM list_entries e WHERE e.list_id = l.id AND e.rule_id IS NULL) AS count,
      (SELECT count(*)::int FROM list_rule r WHERE r.list_id = l.id) AS rules,
      tp.id AS post_id, tp.number, tp.name, tp.open_to_offers,
      coalesce(tp.lead_on_trade OR tp.want_on_trade, false) AS on_trade,
      NOT EXISTS (
        SELECT 1 FROM lists o
        WHERE o.id IN (tp.lead_list_id, tp.want_list_id) AND NOT o.post_only
      ) AS all_post_only
    FROM lists l
    LEFT JOIN trade_post tp ON l.id IN (tp.lead_list_id, tp.want_list_id)
    WHERE l.user_id = ${userId} AND l.post_only
  `);
  return notPostedOf(
    rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      listType: row.list_type,
      matchHave: row.match_have,
      matchSale: row.match_sale,
      takesSwaps: row.takes_swaps,
      createdAt: row.created_at,
      updatedAt: iso(row.updated_at)!,
      count: row.count,
      rules: row.rules,
      postId: row.post_id,
      number: row.number,
      name: row.name,
      openToOffers: row.open_to_offers,
      onTrade: row.on_trade,
      allPostOnly: row.all_post_only,
    })),
  );
}
