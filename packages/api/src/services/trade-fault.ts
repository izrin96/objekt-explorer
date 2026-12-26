import { sql } from "drizzle-orm";

/**
 * Who is at fault in each failed trade: the side that still owed a transfer while the other had
 * delivered everything, null when both or neither owed, or when that side is the one the top-up
 * was to be paid to. The SQL twin of `failedTrade` (`lib/offer-rules.ts`): change both.
 */
export const faultSql = sql`
      SELECT t.id AS trade_id,
        CASE
          WHEN a.owes AND NOT b.owes AND o.topup_payer IS DISTINCT FROM 'to' THEN t.user_a
          WHEN b.owes AND NOT a.owes AND o.topup_payer IS DISTINCT FROM 'from' THEN t.user_b
        END AS culprit
      FROM trade t
      JOIN offer o ON o.id = t.offer_id
      CROSS JOIN LATERAL (
        SELECT coalesce(bool_or(l.verified_at IS NULL), false) AS owes
        FROM trade_leg l WHERE l.trade_id = t.id AND l.from_user_id = t.user_a
      ) a
      CROSS JOIN LATERAL (
        SELECT coalesce(bool_or(l.verified_at IS NULL), false) AS owes
        FROM trade_leg l WHERE l.trade_id = t.id AND l.from_user_id = t.user_b
      ) b
      WHERE t.status = 'failed'
    `;
