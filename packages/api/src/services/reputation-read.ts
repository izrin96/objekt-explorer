import { db } from "@repo/db";
import { user } from "@repo/db/schema";
import { inArray, sql } from "drizzle-orm";

import { toReputation, type TradeParty } from "../lib/offer-rules";
import { readTradeSanctions } from "./moderation/safety";
import { faultSql } from "./trade-fault";

type Row = {
  id: string;
  since: string;
  verified: number;
  unfinished: number;
  positive: number;
  negative: number;
};

export async function computeReputation(userIds: string[]) {
  const ids = sql.param(userIds);
  const result = await db.execute<Row>(sql`
    WITH completed AS (
      -- a leg the receiver confirmed by hand earns neither party a verified trade
      SELECT user_a, user_b FROM trade
      WHERE status = 'completed'
        AND (user_a = ANY(${ids}::text[]) OR user_b = ANY(${ids}::text[]))
        AND NOT EXISTS (
          SELECT 1 FROM trade_leg l WHERE l.trade_id = trade.id AND l.confirmed_at IS NOT NULL
        )
    ),
    done AS (
      SELECT id, count(*)::int AS n FROM (
        SELECT user_a AS id FROM completed WHERE user_a = ANY(${ids}::text[])
        UNION ALL
        SELECT user_b FROM completed WHERE user_b = ANY(${ids}::text[])
      ) t GROUP BY id
    ),
    fault AS (${faultSql}),
    linked AS (
      SELECT user_id AS id, array_agg(lower(address::text)) AS addresses
      FROM user_address WHERE user_id = ANY(${ids}::text[])
      GROUP BY user_id
    ),
    unfinished AS (
      SELECT id, count(*)::int AS n FROM (
        SELECT DISTINCT f.trade_id, u.id
        FROM fault f
        CROSS JOIN unnest(${ids}::text[]) AS u(id)
        LEFT JOIN linked ON linked.id = u.id
        WHERE f.culprit IS NOT NULL AND (
          f.culprit = u.id OR EXISTS (
            SELECT 1 FROM trade_leg l
            WHERE l.trade_id = f.trade_id AND l.from_user_id = f.culprit
              AND l.from_addresses && linked.addresses
          )
        )
      ) t GROUP BY id
    ),
    rated AS (
      SELECT to_user_id AS id,
        count(*) FILTER (WHERE rating = 'positive')::int AS positive,
        count(*) FILTER (WHERE rating = 'negative')::int AS negative
      FROM trade_feedback WHERE to_user_id = ANY(${ids}::text[])
      GROUP BY to_user_id
    )
    SELECT u.id, to_char(u.created_at, 'YYYY-MM') AS since,
      coalesce(done.n, 0) AS verified,
      coalesce(unfinished.n, 0) AS unfinished,
      coalesce(rated.positive, 0) AS positive,
      coalesce(rated.negative, 0) AS negative
    FROM "user" u
    LEFT JOIN done ON done.id = u.id
    LEFT JOIN unfinished ON unfinished.id = u.id
    LEFT JOIN rated ON rated.id = u.id
    WHERE u.id = ANY(${ids}::text[])
  `);
  return new Map(result.rows.map(({ id, ...row }) => [id, toReputation(row)]));
}

/**
 * What `suggestFirstSender` weighs, read without the cache unless the caller hands in
 * `reputationOf`: the worker cannot load `./redis`.
 */
export async function readTradeParties(
  userIds: string[],
  reputationsOf: typeof computeReputation = computeReputation,
): Promise<Map<string, TradeParty>> {
  if (userIds.length === 0) return new Map();
  const [reputations, accounts, sanctions] = await Promise.all([
    reputationsOf(userIds),
    db
      .select({ id: user.id, createdAt: user.createdAt })
      .from(user)
      .where(inArray(user.id, userIds)),
    readTradeSanctions(userIds),
  ]);
  return new Map(
    accounts.map(({ id, createdAt }) => [
      id,
      {
        userId: id,
        verified: reputations.get(id)?.verified ?? 0,
        unfinished: reputations.get(id)?.unfinished ?? 0,
        createdAt,
        sanction: sanctions.get(id) ?? null,
      },
    ]),
  );
}
