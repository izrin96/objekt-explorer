import {
  CANCELLED_TOPUP_REPORT_DAYS,
  COPY_ACCEPT_HOURS,
  TRADE_EXPIRE_DAYS,
  type TradeView as Trade,
} from "@repo/api/schemas/offer";
import { partnerGoesFirst, tradeStep } from "@repo/api/schemas/trade-step";

import { STEP_TONE, type Tone } from "@/lib/tone";

export type Leg = Trade["legs"][number];
export type Copy = Leg["substitutes"][number];

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;

type HeldCopy = { leg: Leg; copy: Copy };

export type Deadline =
  | { kind: "ends"; at: string }
  | { kind: "endsHeld"; at: string }
  | { kind: "decide"; at: string }
  | { kind: "copyLeft"; at: string }
  | { kind: "rateBy"; at: string }
  | { kind: "rateUntil"; at: string }
  | { kind: "ended"; at: string | null };

export type Note =
  | { kind: "ownStuck"; leg: Leg }
  | { kind: "theirStuck"; leg: Leg }
  | { kind: "ownAway"; leg: Leg }
  | { kind: "ownAwayHeld"; leg: Leg }
  | { kind: "theirAway"; leg: Leg };

type SendBody = "send" | "firstYou" | "firstThem" | "letThemFirst" | "dontSend" | "theySentAll";

export type Primary = "decide" | null;

export type Payer = "you" | "them";

export type PayLine = Payer | "dontPay" | "onlyIfPaid";

type Base = { deadline: Deadline; primary: Primary };
type Live = Base & { notes: Note[] };

export type NextStep =
  | (Base & { kind: "completed"; canRate: boolean; confirmed: boolean })
  | (Base & { kind: "failed"; canReport: boolean; canRate: boolean })
  | (Base & { kind: "cancelled"; reportUntil: string | null })
  | (Live & { kind: "theyAskCancel"; at: string })
  | (Live & { kind: "youAskCancel"; at: string })
  | (Live & ({ kind: "youDecide" } & HeldCopy))
  | (Live & {
      kind: "yourTurn";
      legs: Leg[];
      body: SendBody;
      canCancel: boolean;
      pay: PayLine | null;
    })
  | (Live & { kind: "stuck"; leg: Leg })
  | (Live & ({ kind: "theyDecide" } & HeldCopy))
  | (Live & { kind: "theirTurn"; canReport: boolean; pay: PayLine | null });

export type StepKind = NextStep["kind"];

const time = (iso: string) => new Date(iso).getTime();

const pending = (leg: Leg) => leg.substitutes.filter((copy) => copy.status === "pending");

function dueAt(copy: Copy) {
  return copy.acceptBy ? time(copy.acceptBy) : time(copy.at) + COPY_ACCEPT_HOURS * HOUR_MS;
}

function earliestCopy(legs: Leg[]): HeldCopy | null {
  let best: HeldCopy | null = null;
  for (const leg of legs) {
    const [copy] = pending(leg);
    if (copy && (best === null || dueAt(copy) < dueAt(best.copy))) best = { leg, copy };
  }
  return best;
}

export function tradeEnd(trade: Pick<Trade, "acceptedAt">) {
  return time(trade.acceptedAt) + TRADE_EXPIRE_DAYS * DAY_MS;
}

type Sets = { owed: Leg[]; sendable: Leg[]; toDecide: Leg[] };

function sets(trade: Trade): Sets {
  const waiting = trade.legs.filter((leg) => leg.state === "waiting");
  const owed = waiting.filter((leg) => leg.fromYou);
  return {
    owed,
    sendable: owed.filter((leg) => !leg.stuck && pending(leg).length === 0),
    toDecide: waiting.filter((leg) => !leg.fromYou && pending(leg).length > 0),
  };
}

export function stepKind(trade: Trade): StepKind {
  if (trade.status !== "in_progress") return trade.status;
  const { owed, sendable, toDecide } = sets(trade);
  const ask = trade.cancelRequest;
  return tradeStep({
    owed: owed.length,
    sendable: sendable.length,
    stuck: owed.filter((leg) => leg.stuck).length,
    toDecide: toDecide.length,
    cancelAsk: ask ? (ask.byYou ? "you" : "them") : null,
  });
}

export function bothGive(trade: Pick<Trade, "legs">) {
  return trade.legs.some((leg) => leg.fromYou) && trade.legs.some((leg) => !leg.fromYou);
}

const waitsForPartner = (trade: Trade) => partnerGoesFirst(bothGive(trade), trade.firstSender);

function sendBody(trade: Trade): SendBody {
  const theirs = trade.legs.filter((leg) => !leg.fromYou);
  if (theirs.length > 0 && theirs.every((leg) => leg.state === "verified")) return "theySentAll";
  if (waitsForPartner(trade)) return trade.partnerHold ?? "firstThem";
  return bothGive(trade) && trade.firstSender?.you ? "firstYou" : "send";
}

function payLine(trade: Trade): PayLine | null {
  const payer = trade.topup?.payer ?? null;
  if (payer === null || trade.partnerHold !== "dontSend") return payer;
  if (payer === "you") return "dontPay";
  const theyOwe = trade.legs.some((leg) => !leg.fromYou && leg.state === "waiting");
  return theyOwe ? null : "onlyIfPaid";
}

export function stepTone(step: NextStep): Tone {
  return step.kind === "yourTurn" && step.body === "dontSend" ? "warning" : STEP_TONE[step.kind];
}

function endsDeadline(trade: Trade, now: number): Deadline {
  const at = new Date(tradeEnd(trade)).toISOString();
  return now >= tradeEnd(trade) ? { kind: "endsHeld", at } : { kind: "ends", at };
}

function copyDeadline(copy: Copy, fallback: Deadline, kind: "decide" | "copyLeft"): Deadline {
  return copy.acceptBy ? { kind, at: copy.acceptBy } : fallback;
}

function endedDeadline(trade: Trade): Deadline {
  return trade.canRate && trade.rateUntil
    ? { kind: trade.rating === null ? "rateBy" : "rateUntil", at: trade.rateUntil }
    : { kind: "ended", at: trade.endedAt };
}

export function nextStep(trade: Trade, now: number): NextStep {
  const kind = stepKind(trade);
  if (kind === "completed") {
    return {
      kind,
      canRate: trade.canRate,
      confirmed: trade.legs.some((leg) => leg.confirmedAt !== null),
      primary: null,
      deadline: endedDeadline(trade),
    };
  }
  if (kind === "failed") {
    return {
      kind,
      canReport: trade.canReport,
      canRate: trade.canRate,
      primary: null,
      deadline: endedDeadline(trade),
    };
  }
  if (kind === "cancelled") {
    return {
      kind,
      reportUntil:
        trade.canReport && trade.endedAt
          ? new Date(time(trade.endedAt) + CANCELLED_TOPUP_REPORT_DAYS * DAY_MS).toISOString()
          : null,
      primary: null,
      deadline: { kind: "ended", at: trade.endedAt },
    };
  }

  const { owed, sendable, toDecide } = sets(trade);
  const ends = endsDeadline(trade, now);
  const theirStuck = trade.legs.find((leg) => !leg.fromYou && leg.state === "waiting" && leg.stuck);
  const theirStuckNote: Note[] = theirStuck ? [{ kind: "theirStuck", leg: theirStuck }] : [];
  const awayLeg = (fromYou: boolean) =>
    trade.legs.find((leg) => leg.fromYou === fromYou && leg.state === "waiting" && leg.away);
  const ownAway = awayLeg(true);
  const theirAway = awayLeg(false);
  const ownAwayKind = trade.partnerHold && waitsForPartner(trade) ? "ownAwayHeld" : "ownAway";
  const awayNotes: Note[] = [
    ...(ownAway ? [{ kind: ownAwayKind, leg: ownAway } as const] : []),
    ...(theirAway ? [{ kind: "theirAway", leg: theirAway } as const] : []),
  ];

  switch (kind) {
    case "theyAskCancel":
    case "youAskCancel":
      return {
        kind,
        at: trade.cancelRequest!.at,
        notes: awayNotes,
        primary: kind === "theyAskCancel" ? "decide" : null,
        deadline: ends,
      };
    case "youDecide": {
      const held = earliestCopy(toDecide)!;
      return {
        kind,
        ...held,
        notes: awayNotes,
        primary: "decide",
        deadline: copyDeadline(held.copy, ends, "decide"),
      };
    }
    case "yourTurn": {
      const stuck = owed.find((leg) => leg.stuck);
      return {
        kind,
        legs: sendable,
        body: sendBody(trade),
        canCancel: trade.canCancel,
        pay: payLine(trade),
        primary: null,
        notes: [
          ...(stuck ? [{ kind: "ownStuck", leg: stuck } as const] : []),
          ...theirStuckNote,
          ...awayNotes,
        ],
        deadline: ends,
      };
    }
    case "stuck":
      return {
        kind,
        leg: owed.find((leg) => leg.stuck)!,
        notes: awayNotes,
        primary: null,
        deadline: ends,
      };
    case "theyDecide": {
      const held = earliestCopy(owed)!;
      return {
        kind,
        ...held,
        notes: awayNotes,
        primary: null,
        deadline: copyDeadline(held.copy, ends, "copyLeft"),
      };
    }
    default:
      return {
        kind: "theirTurn",
        canReport: trade.canReport,
        pay: trade.topup?.payer === "you" ? payLine(trade) : null,
        notes: [...theirStuckNote, ...awayNotes],
        primary: null,
        deadline: ends,
      };
  }
}

export type SideStatus =
  | "sentVerified"
  | "waitingOnThem"
  | "youOwe"
  | "afterYouSend"
  | "differentCopy"
  | "verified"
  | "notSent";

export function sideStatus(trade: Trade, side: "give" | "get"): SideStatus | null {
  const legs = trade.legs.filter((leg) => leg.fromYou === (side === "give"));
  if (legs.length === 0) return null;
  const verified = legs.filter((leg) => leg.state === "verified").length;
  if (trade.status !== "in_progress") {
    if (verified === legs.length) return "verified";
    return verified === 0 ? "notSent" : null;
  }
  const waiting = legs.filter((leg) => leg.state === "waiting");
  if (waiting.some((leg) => pending(leg).length > 0)) return "differentCopy";
  if (waiting.length > 0) {
    if (side === "give") return "youOwe";
    const youOwe = trade.legs.some(
      (leg) => leg.fromYou && leg.state === "waiting" && !leg.stuck && pending(leg).length === 0,
    );
    return youOwe && !waitsForPartner(trade) ? "afterYouSend" : "waitingOnThem";
  }
  return side === "give" ? "sentVerified" : "verified";
}

export type LegChip =
  | "verified"
  | "confirmed"
  | "waiting"
  | "sendThis"
  | "differentCopy"
  | "notSent";

export function legChip(leg: Leg, ended: boolean): LegChip {
  if (leg.confirmedAt !== null) return "confirmed";
  if (leg.state === "verified") return "verified";
  if (ended || leg.state === "closed") return "notSent";
  if (pending(leg).length > 0) return "differentCopy";
  return leg.fromYou && !leg.stuck && !leg.hold ? "sendThis" : "waiting";
}

export function canMarkReceived(leg: Leg, ended: boolean) {
  return !ended && !leg.fromYou && leg.state === "waiting" && pending(leg).length === 0;
}

export const localDay = (ms: number) => {
  const date = new Date(ms);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
};

export function timeLeft(at: string, now: number): { unit: "day" | "hour"; value: number } {
  const left = Math.max(0, time(at) - now);
  if (left >= DAY_MS) return { unit: "day", value: localDay(time(at)) - localDay(now) };
  return { unit: "hour", value: Math.max(1, Math.ceil(left / HOUR_MS)) };
}
