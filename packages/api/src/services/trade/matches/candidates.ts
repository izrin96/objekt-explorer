import { db } from "@repo/db";
import { type SQL, sql } from "drizzle-orm";

import {
  CANDIDATE_LIMIT,
  type Candidate,
  type CandidateRow,
  startsFromCollections,
  toCandidate,
  type ViewerCollections,
} from "../../../lib/trade-rank";
import {
  hiddenRowsSql,
  offerMatchesWantSql,
  offersSwapsSql,
  onTradeRowsSql,
} from "../../../lib/trade-sql";
import type { TradeFilter } from "../../../schemas/trade";
import { listedPost, postsCte, postsCteFor } from "../feed/query";
import { matchableListSql, tradePartnerSql } from "../lists";

const HAVING: Record<TradeFilter, ReturnType<typeof sql>> = {
  all: sql``,
  mutual: sql`HAVING count(*) FILTER (WHERE they_have AND trade) > 0 AND count(*) FILTER (WHERE NOT they_have AND trade) > 0`,
  they_have: sql`HAVING count(*) FILTER (WHERE they_have) > 0`,
  they_want: sql`HAVING count(*) FILTER (WHERE NOT they_have) > 0`,
};

const entryOrder = sql`ORDER BY place, list_id, objekt_id NULLS LAST, trade, sale`;

const mutualPeopleFirst = sql`least(a_t, b_t) DESC, a + b DESC`;

const ORDER: Record<TradeFilter, ReturnType<typeof sql>> = {
  all: mutualPeopleFirst,
  mutual: mutualPeopleFirst,
  they_have: sql`a DESC`,
  they_want: sql`b DESC`,
};

export type CandidateOptions = {
  ownerIds?: string[];
  limit?: number;
  /** false on the person and post pages, which count the posts the viewer hid */
  skipHiddenPosts?: boolean;
};

const postsCteOfOwners = (ownerIds: string[]) =>
  postsCteFor(
    onTradeRowsSql(
      sql`${matchableListSql("l")} AND tp.user_id = ANY(${sql.param(ownerIds)}::text[])`,
    ),
  );

type SideIds = { haveListIds: number[]; wantListIds: number[] };

async function fetchViewerCollections({ haveListIds, wantListIds }: SideIds) {
  const { rows } = await db.execute<ViewerCollections>(sql`
    SELECT
      coalesce(array_agg(DISTINCT collection_slug)
        FILTER (WHERE list_id = ANY(${sql.param(wantListIds)}::int[])), '{}') AS want,
      coalesce(array_agg(DISTINCT collection_slug)
        FILTER (WHERE list_id = ANY(${sql.param(haveListIds)}::int[])), '{}') AS have
    FROM list_entries
    WHERE list_id = ANY(${sql.param([...wantListIds, ...haveListIds])}::int[])
      AND collection_slug IS NOT NULL
  `);
  return rows[0] ?? { want: [], have: [] };
}

/** Where `matched` reads partners' entries from, as `p` (partner_lists) and `e` (the entry). */
type EntrySource = { ctes: SQL; theyHave: SQL; theyWant: SQL };

const everyPartnerEntry = sql`partner_lists p JOIN list_entries e ON e.list_id = p.id`;
const fromPartnerLists: EntrySource = {
  ctes: sql``,
  theyHave: everyPartnerEntry,
  theyWant: everyPartnerEntry,
};

// values, not a subquery over my_want: the planner cannot tell how few that holds, and read the
// whole table
const entriesOf = (slugs: string[]) =>
  sql`SELECT list_id, collection_slug, objekt_id FROM list_entries
      WHERE collection_slug = ANY(${sql.param(slugs)}::text[])`;

const fromCollections = ({ want, have }: ViewerCollections): EntrySource => ({
  ctes: sql`
    want_hits AS MATERIALIZED (${entriesOf(want)}),
    have_hits AS MATERIALIZED (${entriesOf(have)}),`,
  theyHave: sql`want_hits e JOIN partner_lists p ON p.id = e.list_id`,
  theyWant: sql`have_hits e JOIN partner_lists p ON p.id = e.list_id`,
});

/** The planner misjudges the hits and joins them to partner_lists row by row, for seconds on end. */
const withoutNestedLoops = <Row extends Record<string, unknown>>(query: SQL) =>
  db.transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL enable_nestloop = off`);
    await tx.execute(sql`SET LOCAL statement_timeout = '20s'`);
    return tx.execute<Row>(query);
  });

export async function fetchTradeCandidates(
  userId: string,
  sides: SideIds,
  filter: TradeFilter,
  { ownerIds, limit = CANDIDATE_LIMIT, skipHiddenPosts = true }: CandidateOptions = {},
): Promise<Candidate[]> {
  // a read of named people is small already, and the alert job runs hundreds of them
  const mine = ownerIds ? null : await fetchViewerCollections(sides);
  const start = mine && startsFromCollections(mine) ? fromCollections(mine) : null;
  const entries = start ?? fromPartnerLists;
  // The slug's place in the slug order, for grouped to sort and count every matched entry by:
  // comparing the slugs themselves took a large viewer longer than reading the entries. For named
  // people, working the places out costs more than it saves. Ordered by an expression, as the
  // planner would use an order by the slug itself for a merge join and sort the partners' entries.
  const place = ownerIds
    ? sql`e.collection_slug`
    : sql`row_number() OVER (ORDER BY e.collection_slug || '')`;
  const query = sql`
    WITH ${ownerIds ? postsCteOfOwners(ownerIds) : postsCte},
    -- planned on its own: inlined into partner_posts below, the filters there shrank its estimate
    -- and its anti join became a nested loop over on_trade per post
    all_posts AS MATERIALIZED (SELECT * FROM posts),
    -- my_lists and my_side_flags are joined LEFT below, so my_want and my_have keep the row
    -- estimates of list_entries: an inner join to a CTE there collapsed them to one row and the
    -- planner crossed my_want with partner_lists. Joined to lists itself, each read the whole table
    my_lists AS MATERIALIZED (
      SELECT id, list_type, match_sale, match_have, takes_swaps
      FROM lists
      WHERE id = ANY(${sql.param([...sides.wantListIds, ...sides.haveListIds])}::int[])
    ),
    -- the union of my lists' sides on Trade, by list, as listTradeStateSql reads them
    my_side_flags AS (
      SELECT side.id, bool_or(tp.match_have) AS match_have, bool_or(tp.match_sale) AS match_sale,
        bool_or(tp.takes_swaps) AS takes_swaps
      FROM trade_post tp
      CROSS JOIN LATERAL (VALUES (tp.lead_list_id, tp.lead_on_trade), (tp.want_list_id, tp.want_on_trade))
        AS side(id, on_trade)
      WHERE tp.user_id = ${userId} AND side.on_trade
      GROUP BY side.id
    ),
    my_want AS (
      SELECT e.collection_slug, ${place} AS place,
        bool_or(coalesce(f.match_sale, l.match_sale)) AS match_sale,
        bool_or(coalesce(f.match_have, l.match_have)) AS match_have
      FROM list_entries e
      LEFT JOIN my_lists l ON l.id = e.list_id
      LEFT JOIN my_side_flags f ON f.id = l.id
      WHERE e.list_id = ANY(${sql.param(sides.wantListIds)}::int[]) AND e.collection_slug IS NOT NULL
      GROUP BY e.collection_slug
    ),
    my_have AS (
      SELECT e.collection_slug, ${place} AS place,
        bool_or(l.list_type = 'have' OR (l.list_type = 'sale' AND coalesce(f.takes_swaps, l.takes_swaps)))
          AS on_have,
        bool_or(l.list_type = 'sale') AS on_sale
      FROM list_entries e
      LEFT JOIN my_lists l ON l.id = e.list_id
      LEFT JOIN my_side_flags f ON f.id = l.id
      WHERE e.list_id = ANY(${sql.param(sides.haveListIds)}::int[]) AND e.collection_slug IS NOT NULL
      GROUP BY e.collection_slug
    ),
    -- a post's sides share its freshness and its row's hide, so each post is tested once, and no
    -- side is matched back to its post through a two-column set (whose estimate fell to one row)
    partner_posts AS (
      SELECT posts.id, posts.partner_id, posts.post_id, posts.user_id, posts.type,
        posts.match_sale, posts.match_have, posts.takes_swaps,
        posts.partner_match_sale, posts.partner_match_have
      FROM all_posts posts
      WHERE posts.user_id <> ${userId}
        AND ${listedPost}
        AND ${tradePartnerSql(userId, sql`posts.user_id`)}
        ${skipHiddenPosts ? sql`AND posts.post_id NOT IN (${hiddenRowsSql(userId)})` : sql``}
    ),
    -- each list counts with what any of its posts allows (a paired half is always a want list,
    -- whose takes_swaps no rule reads)
    partner_lists AS (
      SELECT side.id, pp.user_id, l.list_type, bool_or(side.match_sale) AS match_sale,
        bool_or(side.match_have) AS match_have, bool_or(side.takes_swaps) AS takes_swaps,
        l.updated_at
      FROM partner_posts pp
      CROSS JOIN LATERAL (VALUES
        (pp.id, pp.match_sale, pp.match_have, pp.takes_swaps),
        (pp.partner_id, pp.partner_match_sale, pp.partner_match_have, false)
      ) AS side(id, match_sale, match_have, takes_swaps)
      JOIN lists l ON l.id = side.id
      GROUP BY side.id, pp.user_id, l.list_type, l.updated_at
    ),
    -- a post is a pair: a posts row with a partner (its lead offers swaps, both halves listed and
    -- not hidden), keyed by its row
    partner_post AS (
      SELECT pp.user_id, half.id, pp.post_id AS post_key, pp.id AS lead_id
      FROM partner_posts pp
      CROSS JOIN LATERAL (VALUES (pp.id), (pp.partner_id)) AS half(id)
      WHERE pp.partner_id IS NOT NULL
    ),
    ${entries.ctes}
    matched AS (
      -- a swap when the list offers swaps and my want list takes them; a sale when it is a sale
      -- list and my want list buys. A Sell or swap entry can be both
      SELECT p.user_id, p.id AS list_id, p.updated_at, true AS they_have,
        ${offersSwapsSql("p")} AND w.match_have AS trade, p.list_type = 'sale' AND w.match_sale AS sale,
        e.collection_slug, w.place, e.objekt_id
      FROM ${entries.theyHave}
      JOIN my_want w ON w.collection_slug = e.collection_slug
      WHERE p.list_type IN ('have', 'sale') AND ${offerMatchesWantSql("p", "w")}
      UNION ALL
      SELECT p.user_id, p.id, p.updated_at, false,
        p.match_have AND h.on_have, false, e.collection_slug, h.place, NULL
      FROM ${entries.theyWant}
      JOIN my_have h ON h.collection_slug = e.collection_slug
      WHERE p.list_type = 'want' AND ((p.match_have AND h.on_have) OR (p.match_sale AND h.on_sale))
    ),
    grouped AS (
      SELECT
        user_id,
        count(DISTINCT place) FILTER (WHERE they_have) AS a,
        count(DISTINCT place) FILTER (WHERE NOT they_have) AS b,
        count(DISTINCT place) FILTER (WHERE they_have AND trade) AS a_t,
        count(DISTINCT place) FILTER (WHERE NOT they_have AND trade) AS b_t,
        -- ordered by slug then list: the offer picker prefills in this order and cuts at its side
        -- limit, so it must not follow the query plan. Every field emitted is a key, so rows that
        -- tie are identical. Each order here is a start of the longest, so one sort serves them all
        json_agg(collection_slug ${entryOrder}) FILTER (WHERE they_have) AS have_slugs,
        json_agg(list_id ${entryOrder}) FILTER (WHERE they_have) AS have_lists,
        json_agg(objekt_id ${entryOrder}) FILTER (WHERE they_have) AS have_objekts,
        json_agg(trade ${entryOrder}) FILTER (WHERE they_have) AS have_swap,
        json_agg(sale ${entryOrder}) FILTER (WHERE they_have) AS have_sale,
        json_agg(collection_slug ORDER BY place, list_id) FILTER (WHERE NOT they_have) AS want_slugs,
        json_agg(list_id ORDER BY place, list_id) FILTER (WHERE NOT they_have) AS want_lists,
        max(updated_at) AS updated_at
      FROM matched
      GROUP BY user_id
      ${HAVING[filter]}
    ),
    list_of AS (
      SELECT user_id, jsonb_object_agg(id, jsonb_build_object(
        'updatedAt', updated_at, 'matchSale', match_sale, 'matchHave', match_have
      )) AS lists
      FROM partner_lists
      GROUP BY user_id
    ),
    -- every partner list's post keys and each key's lead, per person, apart from matched so it
    -- keeps one row per entry; the caller keeps the matched lists' (keyMatchedLists)
    post_of AS (
      SELECT user_id, jsonb_object_agg(id, post_keys) AS post_of
      FROM (
        SELECT user_id, id, array_agg(DISTINCT post_key ORDER BY post_key) AS post_keys
        FROM partner_post GROUP BY user_id, id
      ) keys
      GROUP BY user_id
    ),
    post_leads AS (
      SELECT user_id, jsonb_object_agg(post_key, lead_id) AS post_leads
      FROM (SELECT DISTINCT user_id, post_key, lead_id FROM partner_post) leads
      GROUP BY user_id
    )
    SELECT g.user_id, lo.lists, coalesce(po.post_of, '{}') AS post_of,
      coalesce(pl.post_leads, '{}') AS post_leads, g.have_slugs, g.have_lists, g.have_objekts,
      g.have_swap, g.have_sale, g.want_slugs, g.want_lists
    FROM grouped g
    JOIN list_of lo ON lo.user_id = g.user_id
    LEFT JOIN post_of po ON po.user_id = g.user_id
    LEFT JOIN post_leads pl ON pl.user_id = g.user_id
    ORDER BY ${ORDER[filter]}, g.updated_at DESC, g.user_id
    LIMIT ${limit}
  `;
  const result = start
    ? await withoutNestedLoops<CandidateRow>(query)
    : await db.execute<CandidateRow>(query);

  return result.rows.map(toCandidate);
}
