import { db } from "@repo/db";
import { sql } from "drizzle-orm";

import { pendingCopy } from "../../lib/needs-you-sql";
import {
  failedTrade,
  payeeOf,
  rateRefusal,
  suggestFirstSender,
  type TradeParty,
} from "../../lib/offer-rules";
import { DAY_MS } from "../../lib/time";
import { unique } from "../../lib/unique";
import { type DealRow, mayWaitForPartner } from "../../schemas/chat-deal";
import { RATE_WINDOW_DAYS, type TradeStatus } from "../../schemas/offer";
import { partnerGoesFirst, type TradeCounts } from "../../schemas/trade-step";
import { reputationOf } from "../reputation";
import { readTradeParties } from "../reputation-read";

type DealSqlRow = {
  conversation_id: number;
  offer_id: number;
  offer_status: string;
  offer_to: string;
  offer_expires_at: string;
  topup_payer: "from" | "to" | null;
  trade_id: number | null;
  trade_status: TradeStatus | null;
  user_a: string | null;
  user_b: string | null;
  accepted_at: string | null;
  ended_at: string | null;
  verified: number | null;
  total: number | null;
  confirmed: number | null;
  owed: number | null;
  sendable: number | null;
  stuck: number | null;
  to_decide: number | null;
  both_give: boolean | null;
  me_unverified: boolean | null;
  partner_unverified: boolean | null;
  rated: boolean | null;
  cancel_ask: "you" | "them" | null;
};

/**
 * Each conversation's offers that may still be a deal (open, a running trade, or a trade ended
 * within the rating window), with their trades, by conversation id; one statement for the page.
 */
export async function readDeals(me: string, conversationIds: number[]) {
  const deals = new Map<number, DealRow[]>();
  if (conversationIds.length === 0) return deals;
  const result = await db.execute<DealSqlRow>(sql`
    WITH candidate AS MATERIALIZED (
      SELECT
        o.conversation_id,
        o.id AS offer_id,
        o.status AS offer_status,
        o.to_user_id AS offer_to,
        o.expires_at::text AS offer_expires_at,
        o.topup_payer,
        t.id AS trade_id,
        t.status AS trade_status,
        t.user_a,
        t.user_b,
        t.accepted_at::text AS accepted_at,
        t.ended_at::text AS ended_at,
        -- a pending request counts only while its trade runs
        CASE WHEN t.status = 'in_progress' THEN (
          SELECT CASE WHEN r.asked_by = ${me} THEN 'you' ELSE 'them' END
          FROM trade_cancel_request r
          WHERE r.trade_id = t.id AND r.status = 'pending'
        ) END AS cancel_ask
      FROM offer o
      LEFT JOIN trade t ON t.offer_id = o.id
      WHERE o.conversation_id = ANY(${sql.param(conversationIds)}::int[])
        AND (
          (o.status = 'open' AND o.expires_at > now())
          OR t.status = 'in_progress'
          OR (t.status IN ('completed', 'failed')
            AND t.ended_at > now() - ${RATE_WINDOW_DAYS} * interval '1 day')
        )
    )
    SELECT
      candidate.*,
      legs.*,
      EXISTS (
        SELECT 1 FROM trade_feedback f
        WHERE f.trade_id = candidate.trade_id AND f.from_user_id = ${me}
      ) AS rated
    FROM candidate
    LEFT JOIN LATERAL (
      SELECT
        count(*) FILTER (WHERE l.verified_at IS NOT NULL)::int AS verified,
        count(*)::int AS total,
        count(*) FILTER (WHERE l.confirmed_at IS NOT NULL)::int AS confirmed,
        count(*) FILTER (WHERE l.owed)::int AS owed,
        count(*) FILTER (WHERE l.owed AND l.untransferable_at IS NULL AND NOT l.pending)::int AS sendable,
        count(*) FILTER (WHERE l.owed AND l.untransferable_at IS NOT NULL)::int AS stuck,
        count(*) FILTER (
          WHERE l.from_user_id <> ${me} AND l.open AND l.verified_at IS NULL AND l.pending
        )::int AS to_decide,
        coalesce(bool_or(l.from_user_id = ${me}) AND bool_or(l.from_user_id <> ${me}), false) AS both_give,
        coalesce(bool_or(l.from_user_id = ${me} AND l.verified_at IS NULL), false) AS me_unverified,
        coalesce(bool_or(l.from_user_id <> ${me} AND l.verified_at IS NULL), false) AS partner_unverified
      FROM (
        SELECT l.*,
          l.from_user_id = ${me} AND l.open AND l.verified_at IS NULL AS owed,
          l.open AND ${pendingCopy} AS pending
        FROM trade_leg l WHERE l.trade_id = candidate.trade_id
      ) l
    ) legs ON candidate.trade_id IS NOT NULL
  `);
  const now = new Date();
  const firstPartners = await readFirstPartners(me, result.rows);
  for (const row of result.rows) {
    const rows = deals.get(row.conversation_id) ?? [];
    deals.set(row.conversation_id, rows);
    rows.push({
      offerId: row.offer_id,
      offerStatus: row.offer_status,
      offerToId: row.offer_to,
      offerExpiresAt: row.offer_expires_at,
      trade:
        row.trade_id === null || row.trade_status === null
          ? null
          : {
              id: row.trade_id,
              status: row.trade_status,
              verified: row.verified ?? 0,
              total: row.total ?? 0,
              ...countsOf(row),
              theyFirst: firstPartners.has(row.trade_id),
              dontSend: firstPartners.get(row.trade_id)?.sanction === "ban",
              ...rating(me, row, now),
            },
    });
  }
  return deals;
}

const countsOf = (row: DealSqlRow): TradeCounts => ({
  owed: row.owed ?? 0,
  sendable: row.sendable ?? 0,
  stuck: row.stuck ?? 0,
  toDecide: row.to_decide ?? 0,
  cancelAsk: row.cancel_ask,
});

async function readFirstPartners(me: string, rows: DealSqlRow[]): Promise<Map<number, TradeParty>> {
  const trades = rows.flatMap((row) => {
    const { trade_id: id, user_a: userA, user_b: userB } = row;
    if (id === null || userA === null || userB === null || row.trade_status !== "in_progress") {
      return [];
    }
    const facts = {
      ...countsOf(row),
      bothGive: row.both_give === true,
      partnerUnverified: row.partner_unverified === true,
    };
    return mayWaitForPartner(facts) ? [{ id, userA, userB }] : [];
  });
  if (trades.length === 0) return new Map();
  const parties = await readTradeParties(
    unique(trades.flatMap((trade) => [trade.userA, trade.userB])),
    reputationOf,
  );
  return new Map(
    trades.flatMap((trade) => {
      // both sides of a trade picked here still owe something, which is all the suggestion reads
      const owing = [trade.userA, trade.userB].map((id) => ({ fromUserId: id, verifiedAt: null }));
      const first = suggestFirstSender(trade, owing, parties);
      const viewed = first && { you: first.userId === me, sent: first.sent };
      return first && partnerGoesFirst(true, viewed)
        ? [[trade.id, parties.get(first.userId)!] as const]
        : [];
    }),
  );
}

function rating(me: string, row: DealSqlRow, now: Date) {
  const { user_a: a, user_b: b, trade_status: status } = row;
  if (a === null || b === null || status === null || row.ended_at === null) {
    return { rateable: false, rateUntil: null };
  }
  const partner = a === me ? b : a;
  const owing = [
    ...(row.me_unverified ? [{ fromUserId: me, verifiedAt: null }] : []),
    ...(row.partner_unverified ? [{ fromUserId: partner, verifiedAt: null }] : []),
  ];
  const state = {
    status,
    acceptedAt: row.accepted_at!,
    endedAt: row.ended_at,
    verifiedLegs: 0,
    confirmedLegs: row.confirmed ?? 0,
  };
  const { raters } = failedTrade(owing, {
    userA: a,
    userB: b,
    payee: payeeOf({ sender: a, recipient: b }, row.topup_payer),
  });
  const refusal = rateRefusal(state, now, me, raters);
  return {
    rateable: refusal === null && row.rated !== true,
    rateUntil: new Date(new Date(row.ended_at).getTime() + RATE_WINDOW_DAYS * DAY_MS).toISOString(),
  };
}
