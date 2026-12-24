import { db } from "@repo/db";
import { sql } from "drizzle-orm";

import { iso } from "../../../lib/time";
import { type DraftRow, notPostedOf } from "../../../lib/trade-drafts";
import { brokenSetsByList } from "../../../lib/trade-posts";
import { fetchListSets } from "../../list/sets";

/**
 * The viewer's post-only lists in no row, and every list of their rows with both sides off Trade,
 * read in one statement and grouped by `notPostedOf`: drafts, and every post taken off Trade.
 */
export async function fetchMyDrafts(userId: string) {
  const { rows } = await db.execute<{
    id: number;
    slug: string;
    list_name: string;
    post_only: boolean;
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
  }>(sql`
    SELECT l.id, l.slug, l.name AS list_name, l.post_only, l.list_type, l.match_have, l.match_sale, l.takes_swaps,
      l.created_at::text AS created_at, l.updated_at::text AS updated_at,
      (SELECT count(*)::int FROM list_entries e WHERE e.list_id = l.id AND e.rule_id IS NULL) AS count,
      (SELECT count(*)::int FROM list_rule r WHERE r.list_id = l.id) AS rules,
      tp.id AS post_id, tp.number, tp.name, tp.open_to_offers,
      coalesce(tp.lead_on_trade OR tp.want_on_trade, false) AS on_trade
    FROM lists l
    LEFT JOIN trade_post tp ON l.id IN (tp.lead_list_id, tp.want_list_id)
    WHERE l.user_id = ${userId}
      AND l.list_type IN ('have', 'sale', 'want')
      AND CASE
        WHEN tp.id IS NULL THEN l.post_only
        ELSE NOT tp.lead_on_trade AND NOT tp.want_on_trade
      END
  `);
  const sets = await fetchListSets({
    listIds: rows.flatMap((row) => (row.list_type === "want" ? [] : [row.id])),
  });
  const broken = brokenSetsByList(sets.values());
  return notPostedOf(
    rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      listName: row.list_name,
      postOnly: row.post_only,
      listType: row.list_type,
      matchHave: row.match_have,
      matchSale: row.match_sale,
      takesSwaps: row.takes_swaps,
      createdAt: row.created_at,
      updatedAt: iso(row.updated_at)!,
      count: row.count,
      rules: row.rules,
      missingSets: broken.get(row.id) ?? 0,
      postId: row.post_id,
      number: row.number,
      name: row.name,
      openToOffers: row.open_to_offers,
      onTrade: row.on_trade,
    })),
  );
}
