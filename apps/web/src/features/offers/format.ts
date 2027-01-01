import {
  type GoneObjekt,
  TRADE_EXPIRE_DAYS,
  type MineRow,
  OFFER_SIDE_LIMIT,
  type OfferItemView,
  type OfferPayload,
  type OfferView,
  OVER_OBJEKT_REASONS,
  type ShownCopy,
  type TopupView,
  type TradePayload,
  type TradeView,
} from "@repo/api/schemas/offer";

import { collectionName } from "@/features/objekt/collection-name";
import { reprintName } from "@/features/objekt/reprint";
import { formatCurrency } from "@/features/settings/currency-format";
import { intlCached } from "@/lib/intl-cache";
import { formatCount } from "@/lib/number";
import { joinList } from "@/lib/text";
import { relativeTime, untilLabel } from "@/lib/time";
import { statusTone } from "@/lib/tone";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

import { timeLeft } from "./next-step";
import type { Collections } from "./pick";

const HOUR_MS = 60 * 60 * 1000;
const NEAR_LIMIT = OFFER_SIDE_LIMIT - 20;

export function sideCount(count: number) {
  const shown = formatCount(count);
  return count < NEAR_LIMIT ? shown : m.offer_side_count({ count: shown, max: OFFER_SIDE_LIMIT });
}

export const offerNo = (id: number) => `O-${id}`;
export const tradeNo = (id: number) => `T-${id}`;

export function itemName(item: Pick<OfferItemView, "collectionSlug">, collections: Collections) {
  return collectionName(item.collectionSlug, collections[item.collectionSlug]);
}

export function serialText({ serial, estimated, reprint }: ShownCopy) {
  return reprintName(
    serial === null ? m.offer_serial_unnumbered() : `${estimated ? "~" : ""}#${serial}`,
    reprint,
  );
}

export function copyText(
  copy: Pick<OfferItemView, "serial" | "serialEstimated"> & Pick<ShownCopy, "reprint">,
) {
  return serialText({
    serial: copy.serial,
    estimated: copy.serialEstimated,
    reprint: copy.reprint,
  });
}

type LabelledCopy = Pick<OfferItemView, "serial"> &
  Partial<Pick<OfferItemView, "serialEstimated" | "reprint">>;

function copyLabel(
  name: string,
  { serial, serialEstimated: estimated = false, reprint }: LabelledCopy,
) {
  return serial === null
    ? reprintName(name, reprint)
    : `${name} ${serialText({ serial, estimated, reprint })}`;
}

export function itemLabel(
  item: Pick<OfferItemView, "collectionSlug" | "objektId"> & LabelledCopy,
  collections: Collections,
) {
  const name = itemName(item, collections);
  return item.objektId === null
    ? m.offer_item_any({ name: reprintName(name, item.reprint) })
    : copyLabel(name, item);
}

export function topupAmount(topup: Pick<TopupView, "amount" | "currency">) {
  return formatCurrency(Number(topup.amount), topup.currency);
}

/** `whole` is never cut short; after an amount, `names` starts with the list's separator. */
export function offerSides(
  offer: Pick<OfferView, "give" | "get" | "topup">,
  collections: Collections,
) {
  const side = (items: OfferItemView[], pays: boolean) => {
    const names = items.map((item) => reprintName(itemName(item, collections), item.reprint));
    const shown = names.length > 2 ? [...names.slice(0, 2), `+${names.length - 2}`] : names;
    const amount = offer.topup && pays ? topupAmount(offer.topup) : "";
    if (shown.length === 0) return { whole: amount || m.offer_side_nothing(), names: "" };
    const all = joinList(amount ? [amount, ...shown] : shown, "compact");
    return { whole: amount, names: all.slice(amount.length) };
  };
  const youPay = offer.topup?.payer === "you";
  return { get: side(offer.get, !youPay), give: side(offer.give, youPay) };
}

export function offerStatusText(
  offer: Pick<OfferView, "status" | "mine" | "cancelReason">,
): string {
  switch (offer.status) {
    case "open":
      return offer.mine ? m.offer_status_waiting_them() : m.offer_status_waiting_you();
    case "accepted":
      return m.offer_status_accepted();
    case "declined":
      return m.offer_status_declined();
    case "withdrawn":
      return m.offer_status_withdrawn();
    case "countered":
      return m.offer_status_countered();
    case "expired":
      return m.offer_status_expired();
    case "cancelled":
      return m.offer_status_cancelled();
  }
}

export function offerLine(
  offer: Pick<OfferView, "status" | "mine" | "cancelReason" | "tradeId" | "tradeStatus">,
) {
  if (offer.status === "accepted" && offer.tradeId !== null && offer.tradeStatus) {
    return {
      text: m.offer_status_accepted_trade({
        trade: tradeNo(offer.tradeId),
        status: tradeStatusText(offer.tradeStatus).toLocaleLowerCase(getLocale()),
      }),
      tone: statusTone(offer.tradeStatus),
    };
  }
  return { text: offerStatusText(offer), tone: "neutral" as const };
}

export function cancelReasonText(reason: OfferView["cancelReason"] | "party") {
  switch (reason) {
    case "reserved":
      return m.offer_cancel_reserved();
    case "token_moved":
      return m.offer_cancel_token_moved();
    case "not_transferable":
      return m.offer_cancel_not_transferable();
    case "sanction":
      return m.offer_cancel_sanction();
    case "account_deleted":
      return m.offer_cancel_account_deleted();
    case "party":
      return m.offer_cancel_party();
    case "blocked":
    case null:
      return null;
  }
}

type GoneLine = Pick<GoneObjekt, "byYou" | "more"> & { objekt: string };

function goneLines(
  reason: OfferView["cancelReason"] | "party",
  gone: readonly GoneLine[],
  name: string,
) {
  return gone.flatMap(({ byYou, more, objekt: first }) => {
    const objekt =
      more > 0 ? m.offer_gone_more({ objekt: first, count: formatCount(more) }) : first;
    switch (reason) {
      case "reserved":
        return byYou
          ? m.offer_gone_traded_you({ objekt })
          : m.offer_gone_traded_them({ name, objekt });
      case "token_moved":
        return byYou ? m.offer_gone_left_you({ objekt }) : m.offer_gone_left_them({ name, objekt });
      case "not_transferable":
        return byYou
          ? m.offer_gone_stuck_you({ objekt })
          : m.offer_gone_stuck_them({ name, objekt });
      default:
        return [];
    }
  });
}

export function cancelledLines(
  offer: Pick<OfferView, "status" | "cancelReason" | "give" | "get">,
  name: string,
  labelOf: (item: OfferItemView) => string,
): string[] {
  if (offer.status !== "cancelled") return [];
  const of = (items: OfferItemView[], byYou: boolean): GoneLine[] => {
    const [first, ...rest] = items.filter((item) => item.gone);
    return first ? [{ byYou, objekt: labelOf(first), more: rest.length }] : [];
  };
  const gone = [...of(offer.give, true), ...of(offer.get, false)];
  const lines = goneLines(offer.cancelReason, gone, name);
  if (lines.length > 0) return lines;
  const reason = cancelReasonText(offer.cancelReason);
  return reason ? [reason] : [];
}

export const canFixCard = ({ latest, cancelReason }: Pick<OfferView, "latest" | "cancelReason">) =>
  latest && OVER_OBJEKT_REASONS.some((reason) => reason === cancelReason);

export function goneMark(reason: OfferView["cancelReason"]) {
  switch (reason) {
    case "reserved":
      return m.offer_gone_mark_traded();
    case "token_moved":
      return m.offer_gone_mark_left();
    case "not_transferable":
      return m.offer_flag_not_transferable();
    default:
      return null;
  }
}

export function tradeStatusText(status: TradeView["status"]) {
  switch (status) {
    case "in_progress":
      return m.offer_trade_in_progress();
    case "completed":
      return m.offer_trade_completed();
    case "cancelled":
      return m.offer_trade_cancelled();
    case "failed":
      return m.offer_trade_failed();
  }
}

export function mineStatusText(row: MineRow) {
  if (row.kind === "trade") {
    return tradeStatusText(row.status);
  }
  if (row.status === "open") return row.yourTurn ? m.offer_your_turn() : m.offer_sent();
  return offerStatusText({
    status: row.status,
    mine: !row.yourTurn,
    cancelReason: null,
  });
}

export function offerNotificationText(
  payload: OfferPayload,
  partner: string,
  collections: Readonly<Record<string, Parameters<typeof collectionName>[1]>>,
) {
  const params = { partner };
  switch (payload.event) {
    case "received":
      return m.notification_offer_received(params);
    case "countered":
      return m.notification_offer_countered(params);
    case "accepted":
      return m.notification_offer_accepted(params);
    case "declined":
      return m.notification_offer_declined(params);
    case "withdrawn":
      return m.notification_offer_withdrawn(params);
    case "expired":
      return m.notification_offer_expired(params);
    case "cancelled": {
      if (payload.reason === "party" && payload.tradeId !== null) {
        return m.notification_offer_trade_cancelled(params);
      }
      const gone = (payload.gone ?? []).map(({ byYou, more, ...copy }) => ({
        byYou,
        more,
        objekt: copyLabel(
          collectionName(copy.collectionSlug, collections[copy.collectionSlug]),
          copy,
        ),
      }));
      const why =
        goneLines(payload.reason, gone, partner).join(" · ") || cancelReasonText(payload.reason);
      return why
        ? m.notification_offer_cancelled_reason({ ...params, reason: why })
        : m.notification_offer_cancelled(params);
    }
    default:
      payload.event satisfies never;
      return m.notification_offer_updated(params);
  }
}

/** From 1 to 24 hours, whole hours rounded up as `leftLabel` does: the Inbox row and the strip show that beside it. */
export function expiresLabel(iso: string, now: number) {
  const at = new Date(iso).getTime();
  const hours = (at - now) / HOUR_MS;
  const time =
    hours > 1 && hours < 24
      ? relativeTime(now + Math.ceil(hours) * HOUR_MS, now, "hour")
      : relativeTime(at, now, "day");
  return m.offer_expires_in({ time });
}

export function tradeNotificationText(payload: TradePayload, partner = payload.partner.name) {
  const params = { partner };
  const copy = {
    sent: payload.copy ? serialText(payload.copy.sent) : "",
    asked: payload.copy ? serialText(payload.copy.asked) : "",
  };
  switch (payload.event) {
    case "leg_verified":
      if (payload.sender === "you") return m.notification_trade_leg_verified_yours(params);
      return payload.sender === "partner"
        ? m.notification_trade_leg_verified(params)
        : m.notification_trade_leg_verified_either(params);
    case "leg_confirmed":
      return m.notification_trade_leg_confirmed(params);
    case "completed":
      return m.notification_trade_completed(params);
    case "cancel_asked":
      return m.notification_trade_cancel_asked(params);
    case "cancel_declined":
      return m.notification_trade_cancel_declined(params);
    case "cancelled":
      if (payload.reason === "agreed") return m.notification_trade_cancelled_agreed(params);
      return payload.reason === "party"
        ? m.notification_offer_trade_cancelled(params)
        : payload.reason === "expired"
          ? m.notification_trade_cancelled_expired({ ...params, days: TRADE_EXPIRE_DAYS })
          : payload.reason === "not_transferable"
            ? m.notification_trade_cancelled_not_transferable(params)
            : payload.reason === "token_moved"
              ? m.notification_trade_cancelled_moved(params)
              : m.notification_trade_cancelled(params);
    case "failed":
      return payload.reason === "expired"
        ? m.notification_trade_failed_expired({ ...params, days: TRADE_EXPIRE_DAYS })
        : m.notification_trade_failed(params);
    case "reminder":
      return payload.agreePayment
        ? m.notification_trade_reminder_payment(params)
        : m.notification_trade_reminder(params);
    case "stuck":
      return m.notification_trade_stuck(params);
    case "away": {
      const date = payload.breaksAt ? untilLabel(payload.breaksAt) : "";
      if (!payload.away) return m.notification_trade_away({ ...params, date });
      const serial = serialText(payload.away.asked);
      return payload.away.byYou
        ? m.notification_trade_away_yours({ ...params, serial, date })
        : m.notification_trade_away_theirs({ ...params, serial, date });
    }
    case "wrong_copy":
      return payload.acceptBy
        ? m.notification_trade_wrong_copy_until({
            ...params,
            ...copy,
            date: untilLabel(payload.acceptBy),
          })
        : m.notification_trade_wrong_copy({ ...params, ...copy });
    case "wrong_copy_declined":
      return m.notification_trade_wrong_copy_declined({ ...params, ...copy });
    case "wrong_copy_due":
      return payload.acceptBy
        ? m.notification_trade_wrong_copy_due({
            ...params,
            ...copy,
            date: untilLabel(payload.acceptBy),
          })
        : m.notification_trade_wrong_copy_due_soon({ ...params, ...copy });
    case "wrong_copy_auto_accepted":
      return m.notification_trade_wrong_copy_auto_accepted({ ...params, ...copy });
    default:
      payload.event satisfies never;
      return m.notification_trade_updated(params);
  }
}

const shortDates = new Map<string, Intl.DateTimeFormat>();
const leftUnits = new Map<string, Intl.NumberFormat>();

export function shortDate(iso: string) {
  const locale = getLocale();
  return intlCached(
    shortDates,
    locale,
    () => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }),
  ).format(new Date(iso));
}

export function leftLabel(iso: string, now: number) {
  const { unit, value } = timeLeft(iso, now);
  const locale = getLocale();
  return intlCached(
    leftUnits,
    `${locale}|${unit}`,
    () => new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "long" }),
  ).format(value);
}

export function progressText(verified: number, total: number) {
  const done = formatCount(verified);
  return total === 1
    ? m.offer_progress_one({ verified: done })
    : m.offer_progress({ verified: done, total: formatCount(total) });
}
