import { sql } from "drizzle-orm";

import { failedTrade, payeeOf } from "../lib/offer-rules";

const culpritCases = ([null, "from", "to"] as const).flatMap((payer) =>
  [[], ["a"], ["b"], ["a", "b"]].flatMap((owing) => {
    const { atFault } = failedTrade(
      owing.map((fromUserId) => ({ fromUserId, verifiedAt: null })),
      { userA: "a", userB: "b", payee: payeeOf({ sender: "a", recipient: "b" }, payer) },
    );
    if (atFault === null) return [];
    return sql`
          WHEN a.owes = ${owing.includes("a")} AND b.owes = ${owing.includes("b")}
            AND o.topup_payer IS NOT DISTINCT FROM ${payer}
            THEN ${atFault === "a" ? sql`t.user_a` : sql`t.user_b`}`;
  }),
);

export const faultSql = sql`
      SELECT t.id AS trade_id,
        CASE ${sql.join(culpritCases)}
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
