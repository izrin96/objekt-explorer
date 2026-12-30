import {
  hiddenRowAtSql,
  offerMatchesWantSql,
  ownMatchListSql,
  saleMatchesWantSql,
} from "@repo/api/lib/trade-sql";
import { notTradeSanctioned } from "@repo/api/services/moderation/safety";
import { listedPostsCte, postsCte } from "@repo/api/services/trade/feed/query";
import { boundOfferListSql, tradePartnerSql } from "@repo/api/services/trade/lists";
import { db } from "@repo/db";
import { type SQL, sql } from "drizzle-orm";

import { unique } from "../../lib/array";
import { type AlertPair, type Match, wholeEntries } from "../../lib/want-alert-match";

type PairRow = {
  entry_id: number;
  list_id: number;
  post_id: number;
  direction: "forward" | "reverse";
  offer_list_id: number;
  want_list_id: number;
  slug: string;
  objekt_id: string | null;
  hidden: boolean;
  for_sale: boolean;
  for_alert: boolean;
};

export type Pair = AlertPair & { entryId: number; listId: number };
export type Order = "entry" | "list";
export type Due = Match & { forAlert: boolean };

type Read = {
  /** names `e`, a new entry, only: it is read before anything is joined to it */
  where: SQL;
  order: Order;
  limit: number | null;
  /** the recipient's own entry must be the older one, except against these: a list newly on Trade counts as new */
  newLists: readonly number[];
  /**
   * leaves out matches that already wait to alert, which only a change or the six-hour pass tests
   * again. One that waits only for a hidden post is read, in case the alert is on by now.
   */
  skipWaiting?: boolean;
};

export async function takeWhole(read: Read & { limit: number }) {
  const cut = wholeEntries(await fetchPairs({ ...read, limit: read.limit + 1 }), read.limit);
  if (cut.complete || cut.oversized === null) return cut;
  return {
    complete: false,
    taken: await fetchPairs({
      ...read,
      where: sql`e.id = ${cut.oversized}`,
      order: "entry",
      limit: null,
    }),
  } as const;
}

type Shape = {
  /** the recipient's own entries for a candidate, under this alias: `list_id` and `objekt_id` */
  own: (alias: "w" | "o") => SQL;
  /** more steps before the candidates, and what the candidates take from them */
  steps?: { ctes: SQL; columns: SQL; join: SQL };
  filter?: SQL;
  forAlert: SQL;
};

const pairsSql = (
  { where, order, limit }: Pick<Read, "where" | "order" | "limit">,
  { own, steps, filter = sql``, forAlert }: Shape,
) => sql`
    WITH ${postsCte},
    ${listedPostsCte},
    -- read on its own first: joined straight to on_trade, the planner expects a few new entries
    -- and reads the whole id range again for every list side
    entries AS MATERIALIZED (
      SELECT e.id, e.list_id, e.collection_slug AS slug, e.objekt_id, e.created_at, e.rule_id
      FROM list_entries e
      WHERE e.collection_slug IS NOT NULL AND ${where}
    ),
    ${steps?.ctes ?? sql``}
    cand AS (
      SELECT e.id, e.list_id, e.slug, e.objekt_id, e.created_at, e.rule_id,
        l.post_id, l.list_type,
        l.match_sale, l.match_have, l.takes_swaps, l.user_id${steps?.columns ?? sql``}
      FROM entries e
      JOIN on_trade l ON l.id = e.list_id
      ${steps?.join ?? sql``}
      -- IS TRUE keeps this a hashed test: as a join on two columns the planner expects one row left
      -- and compares every list side with every entry
      WHERE ((l.post_id, l.id) IN (SELECT post_id, id FROM listed_posts)) IS TRUE
        AND ${notTradeSanctioned(sql`l.user_id`)}
    ),
    list_flags AS (
      SELECT id, bool_or(match_have) AS match_have, bool_or(match_sale) AS match_sale,
        bool_or(takes_swaps) AS takes_swaps
      FROM on_trade
      GROUP BY id
    ),
    -- the lists an entry can pair with, worked out once and hashed: joined in pairs instead, lists
    -- is read by key for every entry that shares a collection, several hundred thousand a run
    want_lists AS MATERIALIZED (
      SELECT wl.id, wl.user_id, coalesce(f.match_have, wl.match_have) AS match_have,
        coalesce(f.match_sale, wl.match_sale) AS match_sale
      FROM lists wl
      LEFT JOIN list_flags f ON f.id = wl.id
      WHERE wl.list_type = 'want' AND ${ownMatchListSql("wl")}
        AND ${notTradeSanctioned(sql`wl.user_id`)}
    ),
    offer_lists AS MATERIALIZED (
      SELECT ol.id, ol.user_id, ol.list_type, coalesce(f.takes_swaps, ol.takes_swaps) AS takes_swaps
      FROM lists ol
      LEFT JOIN list_flags f ON f.id = ol.id
      WHERE ${boundOfferListSql("ol")} AND ${ownMatchListSql("ol")}
        AND ${notTradeSanctioned(sql`ol.user_id`)}
    ),
    pairs AS (
      SELECT c.id AS entry_id, c.list_id, c.post_id, 'forward' AS direction,
        c.list_id AS offer_list_id, w.list_id AS want_list_id, c.slug, c.objekt_id,
        c.user_id AS offer_user_id, wl.user_id AS want_user_id, c.created_at AS entry_at,
        false AS by_rule, ${saleMatchesWantSql("c", "wl")} AS for_sale,
        ${forAlert} AS for_alert
      FROM cand c
      ${own("w")}
      JOIN want_lists wl ON wl.id = w.list_id
      WHERE c.list_type IN ('have', 'sale')
        AND wl.user_id <> c.user_id
        AND ${offerMatchesWantSql("c", "wl")}
      UNION ALL
      SELECT c.id, c.list_id, c.post_id, 'reverse', o.list_id, c.list_id, c.slug, o.objekt_id,
        ol.user_id, c.user_id, c.created_at, c.rule_id IS NOT NULL,
        ${saleMatchesWantSql("ol", "c")}, ${forAlert}
      FROM cand c
      ${own("o")}
      JOIN offer_lists ol ON ol.id = o.list_id
      WHERE c.list_type = 'want'
        AND ol.user_id <> c.user_id
        AND ${offerMatchesWantSql("ol", "c")}
    )
    SELECT p.entry_id, p.list_id, p.post_id, p.direction, p.offer_list_id, p.want_list_id, p.slug,
      p.objekt_id, hid.at IS NOT NULL AS hidden, p.for_sale, p.for_alert
    FROM pairs p
    CROSS JOIN LATERAL (
      SELECT ${hiddenRowAtSql(
        sql`CASE p.direction WHEN 'forward' THEN p.want_user_id ELSE p.offer_user_id END`,
        sql`p.post_id`,
      )} AS at
    ) hid
    WHERE CASE p.direction
        WHEN 'forward' THEN ${tradePartnerSql(sql`p.want_user_id`, sql`p.offer_user_id`)}
        ELSE ${tradePartnerSql(sql`p.offer_user_id`, sql`p.want_user_id`)}
      END
      AND (hid.at IS NULL OR (p.entry_at > hid.at AND NOT p.by_rule))
      AND NOT EXISTS (
      SELECT 1 FROM want_alert_sent s
      WHERE s.want_list_id = p.want_list_id
        AND s.source_list_id = p.offer_list_id
        AND s.collection_slug = p.slug
        -- a want of a version is stopped by its own row, which judge reads. One index probe for each:
        -- as a set of every versioned row, it was read again for every pair once too big to hash
        AND (EXISTS (
          SELECT 1 FROM list_entries x
          WHERE x.list_id = s.want_list_id AND x.collection_slug = s.collection_slug
            AND x.version IS NOT NULL
        )) IS NOT TRUE
    )
      ${filter}
    ORDER BY ${order === "list" ? sql`p.list_id, p.entry_id` : sql`p.entry_id`}
    ${limit === null ? sql`` : sql`LIMIT ${limit}`}
  `;

const notWaiting = sql`AND NOT EXISTS (
      SELECT 1 FROM want_alert_waiting r
      WHERE r.for_alert AND r.entry_id = p.entry_id
        AND r.list_id = CASE p.direction WHEN 'forward' THEN p.want_list_id ELSE p.offer_list_id END
    )`;

export function fetchPairs(read: Read): Promise<Pair[]> {
  return run(
    pairsSql(read, {
      own: (alias) => {
        const own = sql.raw(alias);
        return sql`JOIN list_entries ${own} ON ${own}.collection_slug = c.slug
        AND (${own}.id < c.id OR c.list_id = ANY(${sql.param(read.newLists)}::int[]))`;
      },
      filter: read.skipWaiting ? notWaiting : sql``,
      forAlert: sql`true`,
    }),
  );
}

/** The pairs of these waiting matches and no others, though an entry shares its collection widely. */
export async function fetchDuePairs(due: readonly Due[]): Promise<Pair[]> {
  if (due.length === 0) return [];
  return run(
    pairsSql(
      {
        where: sql`e.id = ANY(${sql.param(unique(due.map((row) => row.entryId)))}::int[])`,
        order: "entry",
        limit: null,
      },
      {
        own: (alias) => sql`CROSS JOIN LATERAL (
        SELECT c.own_list_id AS list_id, c.own_objekt_id AS objekt_id
      ) ${sql.raw(alias)}`,
        steps: {
          // each step on its own, so each is planned with its real size: in one join the planner
          // expects one row and reads a recipient's whole list again for every waiting match
          ctes: sql`due AS MATERIALIZED (
      SELECT d.entry_id, d.list_id, d.for_alert, e.slug
      FROM unnest(
        ${sql.param(due.map((row) => row.entryId))}::int[],
        ${sql.param(due.map((row) => row.listId))}::int[],
        ${sql.param(due.map((row) => row.forAlert))}::boolean[]
      ) AS d(entry_id, list_id, for_alert)
      JOIN entries e ON e.id = d.entry_id
    ),
    own_entries AS MATERIALIZED (
      SELECT o.list_id, o.collection_slug, o.objekt_id
      FROM list_entries o
      WHERE o.list_id = ANY(${sql.param(unique(due.map((row) => row.listId)))}::int[])
    ),
    -- byte order: a busy partner's lists hold several hundred thousand entries to sort, three times
    -- slower in the database's own collation
    own AS MATERIALIZED (
      SELECT d.entry_id, d.list_id, d.for_alert, o.objekt_id
      FROM due d
      JOIN own_entries o ON o.list_id = d.list_id AND o.collection_slug COLLATE "C" = d.slug COLLATE "C"
    ),`,
          columns: sql`, own.list_id AS own_list_id, own.objekt_id AS own_objekt_id, own.for_alert`,
          join: sql`JOIN own ON own.entry_id = e.id`,
        },
        forAlert: sql`c.for_alert`,
      },
    ),
  );
}

async function run(query: SQL): Promise<Pair[]> {
  // its cost estimate passes the point where Postgres compiles a query, which adds about 0.6 s
  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`SET LOCAL jit = off`);
    return tx.execute<PairRow>(query);
  });
  return result.rows.map((row): Pair => ({
    entryId: row.entry_id,
    listId: row.list_id,
    postId: row.post_id,
    direction: row.direction,
    offerListId: row.offer_list_id,
    wantListId: row.want_list_id,
    slug: row.slug,
    objektId: row.objekt_id,
    hidden: row.hidden,
    forSale: row.for_sale,
    forAlert: row.for_alert,
  }));
}
