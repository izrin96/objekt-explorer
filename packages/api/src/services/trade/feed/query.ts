import { db } from "@repo/db";
import { type SQL, sql } from "drizzle-orm";

import type { AskedSide } from "../../../lib/trade-feed";
import { IDLE_DAYS } from "../../../lib/trade-rank";
import { listsHolding, type ReprintSide } from "../../../lib/trade-reprint";
import {
  TAG_WHERE,
  byOpenToSql,
  hiddenRowsSql,
  offersSwapsSql,
  onTradeRowsSql,
} from "../../../lib/trade-sql";
import type { MatchIndex } from "../../../lib/trade-viewer";
import { type PostType } from "../../../schemas/trade";
import { notBlockedEither, notTradeSanctioned } from "../../moderation/safety";
import { matchableListSql, onTradeSql, postPairsSql } from "../lists";

/**
 * Posts on Trade, one per `trade_post` row side: each list side on Trade in a row, with the row's
 * want side folded into its lead when the lead offers swaps (a have list, or a sale list that takes
 * swaps) and both are on Trade. Trade state, bumps and the post's Open to come from the row's sides
 * (`onTradeSql`); `post_id` is the row. A post's bump is the latest of its sides', its change time
 * the latest of its lists'. A list in two rows is in two posts.
 *
 * `onTrade` is the `on_trade` statement. A read about named posts passes one limited to their
 * rows; filtering `posts` instead would materialize `on_trade` over every post on Trade.
 */
export const postsCteFor = (onTrade: SQL) => sql`
  on_trade AS (${onTrade}),
  posts AS (
    SELECT
      a.id,
      a.post_id,
      a.user_id,
      a.list_type AS type,
      a.match_sale,
      a.match_have,
      a.takes_swaps,
      p.id AS partner_id,
      p.match_sale AS partner_match_sale,
      p.match_have AS partner_match_have,
      -- milliseconds, so the ISO cursor names a row exactly; a post never bumped sorts by its
      -- last change
      date_trunc(
        'milliseconds',
        coalesce(greatest(a.bumped_at, p.bumped_at), greatest(a.updated_at, p.updated_at))
      ) AS bumped_at,
      greatest(a.updated_at, p.updated_at) AS updated_at
    FROM on_trade a
    JOIN trade_post tp ON tp.id = a.post_id
    LEFT JOIN on_trade p ON p.post_id = a.post_id AND ${postPairsSql("tp", "a", "p")}
    WHERE NOT EXISTS (
      SELECT 1 FROM on_trade h WHERE h.post_id = a.post_id AND ${postPairsSql("tp", "h", "a")}
    )
  )
`;

export const postsCte = postsCteFor(onTradeSql);

export const postsCteOfOwners = (ownerIds: string[]) =>
  postsCteFor(
    onTradeRowsSql(
      sql`${matchableListSql("l")} AND tp.user_id = ANY(${sql.param(ownerIds)}::text[])`,
    ),
  );

export const listedPost = sql`greatest(posts.bumped_at, posts.updated_at) > now() - make_interval(days => ${IDLE_DAYS})`;

/**
 * The list sides inside a listed post, as `(post_id, id)`; follows {@link postsCte}. An idle post's
 * sides are in none. Keyed by side, not row alone: a row whose lead takes no swaps is two posts,
 * each idle on its own.
 */
export const listedPostsCte = sql`
  listed_posts AS (
    SELECT post_id, id FROM posts WHERE ${listedPost}
    UNION
    SELECT post_id, partner_id FROM posts WHERE ${listedPost} AND partner_id IS NOT NULL
  )
`;

const hasEntryIn = (listIds: SQL, slugs: string[]) =>
  sql`EXISTS (
    SELECT 1 FROM list_entries e
    WHERE e.list_id IN (${listIds}) AND e.collection_slug = ANY(${sql.param(slugs)}::text[])
  )`;

const wantListId = sql`CASE WHEN posts.type = 'want' THEN posts.id ELSE posts.partner_id END`;

const listIdsOf = (asked: AskedSide | undefined) => {
  if (!asked) return sql`posts.id, posts.partner_id`;
  return asked === "want" ? wantListId : sql`posts.id`;
};

const slugIn = (slugs: string[]) => sql`e.collection_slug = ANY(${sql.param(slugs)}::text[])`;

/**
 * Must pass every post stage 2 keeps under RS. `reprints` is cached, so a new copy can be missed
 * until it expires.
 */
const mayHoldReprint = (reprints: ReprintSide[], slugs: string[], asked?: AskedSide) => {
  const holds = sql`posts.id = ANY(${sql.param(listsHolding(reprints, slugs))}::int[])`;
  const wants = sql`EXISTS (
    SELECT 1 FROM list_entries e
    WHERE e.list_id = ${wantListId}
      AND ${slugIn(slugs)}
      AND e.version IS DISTINCT FROM 'original'
  )`;
  if (asked) return asked === "want" ? wants : holds;
  return sql`(${holds} OR ${wants})`;
};

/**
 * Whether a side of the post holds a collection of the viewer's that matches it. The sides come
 * from the `posts` row itself: a join back to `on_trade` scans all of it for every post.
 *
 * Under RS the matching entry itself must fit a reprint: stage 2 drops a post whose reprint and
 * match are different entries, and enough of those leave a page short.
 */
const matchesIndex = (index: MatchIndex, asked?: AskedSide, reprints?: ReprintSide[]) => {
  const holds = (slugs: string[]) => {
    if (asked === "want") return sql`false`;
    if (!reprints) return slugIn(slugs);
    return sql`t.id = ANY(${sql.param(listsHolding(reprints, slugs))}::int[])`;
  };
  const takes = (slugs: string[]) => {
    if (asked === "sale") return sql`false`;
    if (!reprints) return slugIn(slugs);
    return sql`(${slugIn(slugs)} AND e.version IS DISTINCT FROM 'original')`;
  };
  return sql`EXISTS (
    SELECT 1
    FROM (VALUES
      (posts.id, posts.type, posts.match_sale, posts.match_have, posts.takes_swaps),
      (posts.partner_id, 'want', posts.partner_match_sale, posts.partner_match_have, false)
    ) AS t(id, list_type, match_sale, match_have, takes_swaps)
    -- OFFSET 0 keeps the slug tests out of this read: with short arrays the planner otherwise
    -- reads the slug index for every post
    CROSS JOIN LATERAL (
      SELECT entry.collection_slug${reprints ? sql`, entry.version` : sql``} FROM list_entries entry WHERE entry.list_id = t.id OFFSET 0
    ) e
    WHERE (${offersSwapsSql("t")} AND ${holds(index.tradeWant)})
      OR (t.list_type = 'sale' AND ${holds(index.saleWant)})
      OR (t.list_type = 'want' AND ${byOpenToSql("t", {
        buying: takes(index.saleHave),
        both: takes(index.have),
        swaps: takes(index.tradeHave),
      })})
  )`;
};

export type FeedRow = {
  id: number;
  /** the post's `trade_post` row */
  post_id: number;
  partner_id: number | null;
  user_id: string;
  cursor_at: string;
  message_allow: string | null;
  /** the viewer hid this post; only a read that keeps hidden posts can return one */
  hidden: boolean;
};

export type FeedQuery = {
  viewerId: string | null;
  type: PostType;
  asked?: AskedSide;
  slugs: string[] | null;
  /** set for RS alone */
  reprints?: ReprintSide[];
  slug: string | null;
  /** the viewer's slugs by the post side they match, when matching is on */
  matches: MatchIndex | null;
  /** false on the person and post pages, which keep the posts the viewer hid */
  skipHiddenPosts: boolean;
};

/** The predicates every feed read shares: listed, visible to the viewer, and the filters. */
export function feedWhere(query: FeedQuery): SQL[] {
  const where: SQL[] = [listedPost, notTradeSanctioned(sql`posts.user_id`)];
  if (query.viewerId !== null) {
    where.push(notBlockedEither(query.viewerId, sql`posts.user_id`));
    where.push(sql`NOT EXISTS (
      SELECT 1 FROM hidden_trade_partner h
      WHERE h.user_id = ${query.viewerId} AND h.hidden_user_id = posts.user_id
    )`);
    if (query.skipHiddenPosts) {
      where.push(sql`posts.post_id NOT IN (${hiddenRowsSql(query.viewerId)})`);
    }
  }
  if (query.type !== "all") where.push(TAG_WHERE[query.type]);
  if (query.slugs) {
    where.push(
      query.reprints
        ? mayHoldReprint(query.reprints, query.slugs, query.asked)
        : hasEntryIn(listIdsOf(query.asked), query.slugs),
    );
  }
  if (query.slug !== null) where.push(hasEntryIn(listIdsOf(query.asked), [query.slug]));
  if (query.matches) {
    where.push(matchesIndex(query.matches, query.asked, query.reprints));
    if (query.viewerId !== null) where.push(sql`posts.user_id <> ${query.viewerId}`);
  }
  return where;
}

/** How many of `ownerIds` have at least one post the stage-1 predicates keep. */
export async function countFeedOwners(query: FeedQuery, ownerIds: string[]): Promise<number> {
  if (ownerIds.length === 0) return 0;
  const where = feedWhere(query);
  const result = await db.execute<{ n: number }>(sql`
    WITH ${postsCteOfOwners(ownerIds)}
    SELECT count(DISTINCT posts.user_id)::int AS n FROM posts
    WHERE ${sql.join(where, sql` AND `)}
  `);
  return result.rows[0]?.n ?? 0;
}

const withoutOwners = (ids: string[] | undefined): SQL[] =>
  ids?.length ? [sql`NOT (posts.user_id = ANY(${sql.param(ids)}::text[]))`] : [];

/**
 * People with a kept post in the plain bump order, newest first: the order of Browse and the
 * tail. A person's place is their newest kept post; the keyset `(bump, user id)` holds back
 * everyone up to the last person shown.
 */
export async function fetchBumpPeople(
  query: FeedQuery,
  page: {
    limit: number;
    cursor?: { bumpedAt: string; userId: string };
    excludeOwners?: string[];
  },
): Promise<{ user_id: string; cursor_at: string }[]> {
  const where = [...feedWhere(query), ...withoutOwners(page.excludeOwners)];
  const { cursor } = page;
  const result = await db.execute<{ user_id: string; cursor_at: string }>(sql`
    WITH ${postsCte}
    SELECT posts.user_id, max(posts.bumped_at)::text AS cursor_at
    FROM posts
    WHERE ${sql.join(where, sql` AND `)}
    GROUP BY posts.user_id
    ${
      cursor
        ? sql`HAVING (max(posts.bumped_at), posts.user_id) < (${cursor.bumpedAt}::timestamptz, ${cursor.userId})`
        : sql``
    }
    ORDER BY max(posts.bumped_at) DESC, posts.user_id DESC
    LIMIT ${page.limit}
  `);
  return result.rows;
}

/** Which of `ownerIds` have at least one post the stage-1 predicates keep. */
export async function fetchFeedOwners(query: FeedQuery, ownerIds: string[]): Promise<Set<string>> {
  if (ownerIds.length === 0) return new Set();
  const where = [...feedWhere(query), sql`posts.user_id = ANY(${sql.param(ownerIds)}::text[])`];
  const result = await db.execute<{ user_id: string }>(sql`
    WITH ${postsCte}
    SELECT DISTINCT posts.user_id FROM posts
    WHERE ${sql.join(where, sql` AND `)}
  `);
  return new Set(result.rows.map((row) => row.user_id));
}

/**
 * Every kept post of `ownerIds`, newest bump first within each person. No cap per person: a row
 * that dropped older posts would count matches it can't show. The people's order is the caller's.
 */
export async function fetchPersonRows(query: FeedQuery, ownerIds: string[]): Promise<FeedRow[]> {
  if (ownerIds.length === 0) return [];
  const where = feedWhere(query);
  const result = await db.execute<FeedRow>(sql`
    WITH ${postsCteOfOwners(ownerIds)}
    SELECT
      posts.id,
      posts.post_id,
      posts.partner_id,
      posts.user_id,
      posts.bumped_at::text AS cursor_at,
      mp.allow AS message_allow,
      ${query.viewerId === null ? sql`false` : sql`posts.post_id IN (${hiddenRowsSql(query.viewerId)})`} AS hidden
    FROM posts
    LEFT JOIN message_pref mp ON mp.user_id = posts.user_id
    WHERE ${sql.join(where, sql` AND `)}
    ORDER BY posts.user_id, posts.bumped_at DESC, posts.id DESC, posts.post_id DESC
  `);
  return result.rows;
}
