import * as z from "zod";

import { TRADE_STEPS, type TradeCounts, tradeStep } from "./trade-step";

/** An offer's states, then a running trade's steps, then an ended trade left to rate. */
export const DEAL_STATES = [
  "waitingYou",
  "waitingThem",
  ...TRADE_STEPS,
  "completed",
  "failed",
] as const;
export type DealState = (typeof DEAL_STATES)[number];

/** What the Inbox's Needs you lists; `needsYouSql` (lib/needs-you-sql.ts) is the SQL twin. */
export const NEEDS_YOU_STATES = [
  "waitingYou",
  "theyAskCancel",
  "youDecide",
  "yourTurn",
] as const satisfies readonly DealState[];

export const dealSchema = z.object({
  kind: z.enum(["offer", "trade"]),
  /** the offer's or the trade's number */
  id: z.number(),
  state: z.enum(DEAL_STATES),
  /** objekts the viewer can send now, on Your turn */
  count: z.number().nullable(),
  /** on Your turn: the partner was suggested to send first and hasn't sent it all */
  theyFirst: z.boolean().default(false),
  dontSend: z.boolean().default(false),
  /** verified objekts of all, on a running trade */
  verified: z.number().nullable(),
  total: z.number().nullable(),
  /** the offer's expiry, or the end of the rating window */
  until: z.string().nullable(),
});
export type Deal = z.infer<typeof dealSchema>;

/** One offer of a conversation, its trade, and the viewer's legs in it, as one read gives them. */
export type DealRow = {
  offerId: number;
  offerStatus: string;
  offerToId: string;
  offerExpiresAt: string;
  trade:
    | (TradeCounts & {
        id: number;
        status: string;
        verified: number;
        total: number;
        theyFirst: boolean;
        dontSend: boolean;
        /** the viewer may rate now (`rateRefusal`) and has not */
        rateable: boolean;
        rateUntil: string | null;
      })
    | null;
};

export const needsYou = (state: DealState) =>
  (NEEDS_YOU_STATES as readonly DealState[]).includes(state);

export const mayWaitForPartner = (
  trade: TradeCounts & { bothGive: boolean; partnerUnverified: boolean },
) => trade.bothGive && trade.partnerUnverified && tradeStep(trade) === "yourTurn";

export function dealFor(row: DealRow, viewerId: string, now: Date): Deal | null {
  const { trade } = row;
  if (trade === null) {
    if (row.offerStatus !== "open" || new Date(row.offerExpiresAt) <= now) return null;
    return {
      kind: "offer",
      id: row.offerId,
      state: row.offerToId === viewerId ? "waitingYou" : "waitingThem",
      count: null,
      theyFirst: false,
      dontSend: false,
      verified: null,
      total: null,
      until: new Date(row.offerExpiresAt).toISOString(),
    };
  }
  const base = {
    kind: "trade" as const,
    id: trade.id,
    count: null,
    theyFirst: false,
    dontSend: false,
    verified: null,
    total: null,
  };
  if (trade.status === "completed" || trade.status === "failed") {
    if (!trade.rateable) return null;
    return { ...base, state: trade.status, until: trade.rateUntil };
  }
  if (trade.status !== "in_progress") return null;
  const state = tradeStep(trade);
  const theyFirst = state === "yourTurn" && trade.theyFirst;
  return {
    ...base,
    state,
    count: state === "yourTurn" ? trade.sendable : null,
    theyFirst,
    dontSend: theyFirst && trade.dontSend,
    verified: trade.verified,
    total: trade.total,
    until: null,
  };
}

const urgency = (state: DealState) =>
  needsYou(state) ? 0 : state === "completed" || state === "failed" ? 2 : 1;

/**
 * The deal a conversation's row and strip show, of every offer it holds: one conversation can
 * hold an open offer and several trades at once. The most urgent wins, then the newest offer.
 */
export function dealOf(rows: readonly DealRow[], viewerId: string, now: Date): Deal | null {
  let best: { deal: Deal; offerId: number } | null = null;
  for (const row of rows) {
    const deal = dealFor(row, viewerId, now);
    if (deal === null) continue;
    const rank = urgency(deal.state);
    if (
      best === null ||
      rank < urgency(best.deal.state) ||
      (rank === urgency(best.deal.state) && row.offerId > best.offerId)
    ) {
      best = { deal, offerId: row.offerId };
    }
  }
  return best?.deal ?? null;
}
