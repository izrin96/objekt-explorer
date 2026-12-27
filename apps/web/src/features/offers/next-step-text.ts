import {
  CANCELLED_TOPUP_REPORT_DAYS,
  TRADE_EXPIRE_DAYS,
  type TradeView as Trade,
} from "@repo/api/schemas/offer";

import { formatCount } from "@/lib/number";
import { joinSentences } from "@/lib/text";
import { m } from "@/paraglide/messages";

import { topupAmount } from "./format";
import type { Deadline, Leg, NextStep, Note, Payer, StepKind } from "./next-step";

export type CardFormat = {
  left: (iso: string) => string;
  date: (iso: string) => string;
  until: (iso: string) => string;
};

export function noteText(
  note: Note,
  i: { name: string; objekt: string; until: CardFormat["until"] },
) {
  const { name, objekt } = i;
  const date = () => (note.leg.away ? i.until(note.leg.away.breaksAt) : "");
  switch (note.kind) {
    case "ownStuck":
      return m.offer_next_stuck({ objekt });
    case "theirStuck":
      return m.offer_next_their_stuck({ name, objekt });
    case "ownAway":
      return m.offer_next_away({ objekt, date: date() });
    case "theirAway":
      return m.offer_next_their_away({ name, objekt, date: date() });
  }
}

export function endedText(
  t: Pick<Trade, "status" | "cancelReason" | "cancelledByYou" | "progress">,
  name: string,
) {
  if (t.status === "failed") {
    if (t.cancelReason === "expired") {
      return m.offer_trade_failed_expired_desc({ days: TRADE_EXPIRE_DAYS });
    }
    return t.progress.verified === 0
      ? m.offer_trade_failed_copy_desc()
      : m.offer_trade_failed_desc();
  }
  if (t.cancelReason === "agreed") return m.offer_trade_cancelled_agreed({ name });
  if (t.cancelReason === "token_moved") return m.offer_trade_cancelled_moved();
  if (t.cancelReason === "not_transferable") return m.offer_trade_cancelled_not_transferable();
  if (t.cancelReason === "expired") {
    return m.offer_trade_cancelled_expired({ days: TRADE_EXPIRE_DAYS });
  }
  return t.cancelledByYou
    ? m.offer_trade_cancelled_by_you()
    : m.offer_trade_cancelled_by_them({ name });
}

export function ratingTitle(t: Pick<Trade, "partnerAtFault">, name: string) {
  return t.partnerAtFault ? m.offer_rating_title_failed({ name }) : m.offer_rating_title({ name });
}

export function unverifiedText(t: Pick<Trade, "status" | "progress" | "legs">) {
  if (t.status === "in_progress" || t.progress.verified > 0) return null;
  const distinctCopies = new Set(
    t.legs.flatMap((leg) => leg.substitutes.map((copy) => `${copy.txHash}:${copy.objektId}`)),
  ).size;
  if (distinctCopies === 0) return m.offer_exchange_nothing_sent();
  return distinctCopies === 1 ? m.offer_exchange_copy_sent() : m.offer_exchange_copies_sent();
}

export function deadlineText(d: Deadline, f: Pick<CardFormat, "left" | "date">) {
  switch (d.kind) {
    case "ends":
      return {
        label: m.offer_deadline_ends(),
        value: m.offer_deadline_in({ left: f.left(d.at) }),
        note: f.date(d.at),
      };
    case "endsHeld":
      return {
        label: m.offer_deadline_ends(),
        value: m.offer_deadline_paused(),
        note: m.offer_deadline_was({ date: f.date(d.at) }),
      };
    case "decide":
      return {
        label: m.offer_deadline_decide(),
        value: m.offer_deadline_left({ left: f.left(d.at) }),
        note: f.date(d.at),
      };
    case "copyLeft":
      return {
        label: m.offer_deadline_counts(),
        value: m.offer_deadline_in({ left: f.left(d.at) }),
        note: f.date(d.at),
      };
    case "rateBy":
      return {
        label: m.offer_deadline_rate_by(),
        value: f.date(d.at),
        note: m.offer_deadline_rate_note(),
      };
    case "rateUntil":
      return { label: m.offer_deadline_change_until(), value: f.date(d.at), note: null };
    case "ended":
      return d.at ? { label: m.offer_deadline_ended(), value: f.date(d.at), note: null } : null;
  }
}

function sendBody(step: Extract<NextStep, { kind: "yourTurn" }>, name: string) {
  switch (step.body) {
    case "send":
      return m.offer_next_send_body();
    case "firstYou":
      return joinSentences([m.offer_first_you(), m.offer_next_suggestion()]);
    case "firstThem":
      return m.offer_next_suggestion();
    case "firstThemSent":
      return joinSentences([m.offer_first_them({ name }), m.offer_first_them_sent({ name })]);
  }
}

export function yourTurnText(
  step: Extract<NextStep, { kind: "yourTurn" }>,
  name: string,
  nameOf: (leg: Leg) => string,
  sendTo: string = name,
) {
  const [only] = step.legs;
  const objekts =
    step.legs.length === 1 && only
      ? nameOf(only)
      : m.offer_next_objekts_multiple({ count: formatCount(step.legs.length) });
  return {
    title:
      step.body === "firstThem"
        ? m.offer_next_they_first({ name, objekts })
        : m.offer_next_your_turn({ objekts, name: sendTo }),
    body: sendBody(step, name),
  };
}

export function payText(pay: Payer, i: { name: string; amount: string }) {
  return pay === "you" ? m.offer_next_pay(i) : m.offer_next_agree_payment(i);
}

export function cancelMoneyText(topup: Trade["topup"], name: string) {
  if (topup === null) return null;
  const params = { name, amount: topupAmount(topup), days: CANCELLED_TOPUP_REPORT_DAYS };
  return topup.payer === "you"
    ? m.offer_cancel_money_payer(params)
    : m.offer_cancel_money_payee(params);
}

export function askCancelText(kind: "theyAskCancel" | "youAskCancel", name: string) {
  return kind === "theyAskCancel"
    ? { title: m.offer_next_they_ask_cancel({ name }), body: m.offer_next_they_ask_cancel_body() }
    : { title: m.offer_next_you_ask_cancel({ name }), body: m.offer_next_you_ask_cancel_body() };
}

export function bannerChipText(step: NextStep) {
  return step.kind === "yourTurn" && step.body === "firstThem"
    ? m.offer_chip_they_first()
    : stepChipText(step.kind);
}

export function stepChipText(kind: StepKind) {
  switch (kind) {
    case "yourTurn":
      return m.offer_chip_your_turn();
    case "theirTurn":
      return m.offer_chip_their_turn();
    case "youDecide":
      return m.offer_chip_you_decide();
    case "theyDecide":
      return m.offer_chip_they_decide();
    case "theyAskCancel":
      return m.offer_chip_they_ask_cancel();
    case "youAskCancel":
      return m.offer_chip_you_ask_cancel();
    case "stuck":
      return m.offer_chip_stuck();
    case "completed":
      return m.offer_trade_completed();
    case "failed":
      return m.offer_trade_failed();
    case "cancelled":
      return m.offer_trade_cancelled();
  }
}
