import type { ConversationRow } from "@repo/api/schemas/chat";
import type { Deal } from "@repo/api/schemas/chat-deal";

import { dealProgress, dealTone, endingSoon, rowText } from "@/features/offers/deal-text";
import { offerNo, offerStatusText } from "@/features/offers/format";
import { stepChipText } from "@/features/offers/next-step-text";
import { formatCount } from "@/lib/number";
import type { Tone } from "@/lib/tone";
import { m } from "@/paraglide/messages";

export const dealNo = (deal: Deal) => `${deal.kind === "offer" ? "O" : "T"}-${deal.id}`;

export const rowTone = (deal: Deal, muted: boolean): Tone => (muted ? "neutral" : dealTone(deal));

export type StripFormat = {
  now: number | null;
  left: (iso: string) => string;
  date: (iso: string) => string;
};

export function offerPreview(
  { mine, offerId, offerStatus }: ConversationRow["last"] & { offerId: number },
  deal: Deal | null,
) {
  if (offerStatus && offerStatus !== "open") {
    const status = offerStatusText({ status: offerStatus, mine, cancelReason: null });
    return `${offerNo(offerId)} · ${status}`;
  }
  const text =
    offerStatus === "open" && deal?.kind === "offer" && deal.id === offerId
      ? m.chat_preview_offer_new()
      : m.chat_preview_offer({ offer: offerNo(offerId) });
  return mine ? m.chat_preview_mine({ text }) : text;
}

export type StripAction = "review" | "view" | "openTrade" | "rate" | "makeOffer";

export type StripText = {
  no: string | null;
  words: string;
  phoneWords: string | null;
  trailing: string | null;
  second: string | null;
  action: StripAction;
  tone: Tone;
};

export function stripText(
  deal: Deal | null,
  hadOffer: boolean,
  name: string,
  format: StripFormat,
): StripText {
  if (deal === null) {
    return {
      no: null,
      words: hadOffer ? m.chat_deal_none_open() : m.chat_deal_none_yet(),
      phoneWords: null,
      trailing: null,
      second: null,
      action: "makeOffer",
      tone: "neutral",
    };
  }
  const base = {
    no: dealNo(deal),
    tone: dealTone(deal),
    trailing: null,
    phoneWords: null,
  };
  const expires = deal.until ? m.chat_deal_expires({ time: format.left(deal.until) }) : null;
  switch (deal.state) {
    case "waitingYou":
      return {
        ...base,
        words: m.offer_status_waiting_you(),
        phoneWords: endingSoon(deal, format.now),
        second: deal.until ? m.chat_deal_offer_from({ name, time: format.left(deal.until) }) : null,
        action: "review",
      };
    case "waitingThem":
      return {
        ...base,
        words: m.offer_status_waiting_them(),
        phoneWords: endingSoon(deal, format.now),
        second: expires,
        action: "view",
      };
    case "completed":
    case "failed":
      return {
        ...base,
        words: stepChipText(deal.state),
        second: deal.until ? m.chat_deal_rate_by({ name, date: format.date(deal.until) }) : null,
        action: "rate",
      };
    default:
      return {
        ...base,
        words: deal.dontSend
          ? m.offer_chip_dont_send()
          : deal.theyFirst
            ? m.offer_chip_they_first()
            : stepChipText(deal.state),
        phoneWords:
          deal.state === "yourTurn" || deal.state === "theirTurn" || deal.state === "stuck"
            ? rowText(deal, format.now).words
            : null,
        trailing: dealProgress(deal),
        second:
          deal.state === "yourTurn"
            ? yourTurnLine(deal, name)
            : deal.state === "theirTurn"
              ? m.offer_next_their_turn({ name })
              : null,
        action: "openTrade",
      };
  }
}

function yourTurnLine(deal: Deal, name: string) {
  if (deal.dontSend) return m.chat_deal_cant_trade({ name });
  const count = deal.count ?? 0;
  if (deal.theyFirst) {
    const objekts =
      count === 1
        ? m.objekt_count_single()
        : m.offer_next_objekts_multiple({ count: formatCount(count) });
    return m.offer_next_they_first({ name, objekts });
  }
  return count === 1
    ? m.chat_deal_send_one({ name })
    : m.chat_deal_send({ count: formatCount(count), name });
}
