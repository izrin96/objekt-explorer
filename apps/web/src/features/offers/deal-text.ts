import type { Deal } from "@repo/api/schemas/chat-deal";

import { formatCount } from "@/lib/number";
import { STEP_TONE, type Tone } from "@/lib/tone";
import { m } from "@/paraglide/messages";

import { leftLabel } from "./format";

export function dealTone({ state, dontSend }: Pick<Deal, "state" | "dontSend">): Tone {
  if (dontSend) return "warning";
  switch (state) {
    case "waitingYou":
      return "warning";
    case "waitingThem":
      return "neutral";
    case "failed":
      return "warning";
    default:
      return STEP_TONE[state];
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function endingSoon({ kind, until }: Deal, now: number | null) {
  if (now === null || kind !== "offer" || until === null) return null;
  const left = Date.parse(until) - now;
  if (left <= 0 || left >= DAY_MS) return null;
  return m.offer_deadline_left({ left: leftLabel(until, now) });
}

export const dealProgress = (deal: Deal) =>
  deal.verified === null || deal.total === null
    ? null
    : m.offer_trade_step_progress({
        verified: formatCount(deal.verified),
        total: formatCount(deal.total),
      });

export function rowText(
  deal: Deal,
  now: number | null,
): { words: string; trailing: string | null } {
  switch (deal.state) {
    case "waitingYou":
      return { words: m.offer_status_waiting_you(), trailing: endingSoon(deal, now) };
    case "waitingThem":
      return { words: m.offer_status_waiting_them(), trailing: endingSoon(deal, now) };
    case "theyAskCancel":
      return { words: m.chat_deal_row_they_ask_cancel(), trailing: null };
    case "youAskCancel":
      return { words: m.chat_deal_row_you_ask_cancel(), trailing: null };
    case "youDecide":
      return { words: m.chat_deal_row_you_decide(), trailing: null };
    case "yourTurn":
      if (deal.dontSend)
        return { words: m.chat_deal_row_dont_send(), trailing: dealProgress(deal) };
      return {
        words: deal.theyFirst ? m.chat_deal_row_they_first() : m.chat_deal_row_your_turn(),
        trailing: m.chat_deal_row_send({ count: formatCount(deal.count ?? 0) }),
      };
    case "theirTurn":
      return { words: m.offer_status_waiting_them(), trailing: dealProgress(deal) };
    case "stuck":
      return { words: m.chat_deal_row_stuck(), trailing: dealProgress(deal) };
    case "theyDecide":
      return { words: m.chat_deal_row_they_decide(), trailing: null };
    case "completed":
      return { words: m.chat_deal_row_completed(), trailing: null };
    case "failed":
      return { words: m.chat_deal_row_failed(), trailing: null };
  }
}

/** A My trades row's chip: the Inbox's words, with no count of verified objekts beside the ring. */
export function mineChipText(deal: Deal, now: number) {
  const { words, trailing } = rowText(deal, now);
  const counted = deal.state === "theirTurn" || deal.state === "stuck" || deal.dontSend;
  return trailing && !counted ? `${words} · ${trailing}` : words;
}
