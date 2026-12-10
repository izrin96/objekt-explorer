import { sql } from "drizzle-orm";

export const pendingCopy = sql`EXISTS (
  SELECT 1 FROM trade_substitute s
  WHERE s.trade_leg_id = l.id AND s.status = 'pending'
    AND NOT EXISTS (
      SELECT 1 FROM trade_leg v WHERE v.tx_hash = s.tx_hash AND v.verified_objekt_id = s.objekt_id
    )
)`;

export const needsYouSql = (me: string) => sql`EXISTS (
  SELECT 1 FROM offer o
  LEFT JOIN trade t ON t.offer_id = o.id
  WHERE o.conversation_id = c.id
    AND ((o.status = 'open' AND o.expires_at > now() AND o.to_user_id = ${me})
    OR (t.status = 'in_progress' AND EXISTS (
      SELECT 1 FROM trade_cancel_request r
      WHERE r.trade_id = t.id AND r.status = 'pending' AND r.asked_by <> ${me}
    ))
    OR (t.status = 'in_progress' AND NOT EXISTS (
      SELECT 1 FROM trade_cancel_request r WHERE r.trade_id = t.id AND r.status = 'pending'
    ) AND EXISTS (
      SELECT 1 FROM trade_leg l
      WHERE l.trade_id = t.id AND l.open AND l.verified_at IS NULL
        AND (
          (l.from_user_id <> ${me} AND ${pendingCopy})
          OR (l.from_user_id = ${me} AND l.untransferable_at IS NULL AND NOT ${pendingCopy})
        )
    )))
)`;
