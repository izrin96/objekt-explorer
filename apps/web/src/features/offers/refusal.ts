import {
  CANCEL_ASK_WAIT_HOURS,
  OFFER_REFUSALS,
  OFFER_SIDE_LIMIT,
  type OfferRefusal,
} from "@repo/api/schemas/offer";

import { refusalText as chatRefusalText } from "@/features/chat/format";
import { errorData, errorReason } from "@/lib/orpc-error";
import { untilLabel } from "@/lib/time";
import { m } from "@/paraglide/messages";

import { anyKey, type OfferPick } from "./pick";

export function offerRefusalOf(error: unknown) {
  const { reason: code, retryAt } = errorReason(error);
  const reason = OFFER_REFUSALS.find((item) => item === code);
  if (!reason) return null;
  const { objektIds, collectionSlugs, promised } = errorData(error);
  const strings = (value: unknown) =>
    Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
  return {
    reason,
    retryAt,
    objektIds: strings(objektIds),
    collectionSlugs: strings(collectionSlugs),
    promised: promised === true,
  };
}

export type OfferRefusalInfo = NonNullable<ReturnType<typeof offerRefusalOf>>;

export function offerRefusalText(
  refusal: OfferRefusalInfo,
  named: string,
  action: "send" | "accept" = "send",
) {
  const reason: OfferRefusal = refusal.reason;
  switch (reason) {
    case "not_owned":
      return refusal.promised
        ? m.offer_refused_promised({ objekts: named })
        : m.offer_refused_not_owned({ objekts: named });
    case "not_transferable":
      return m.offer_refused_not_transferable({ objekts: named });
    case "reserved":
      return m.offer_refused_reserved({ objekts: named });
    case "not_listed":
      return m.offer_refused_not_listed();
    case "not_wanted":
      return m.offer_refused_not_wanted({ objekts: named });
    case "other_post":
      return m.offer_refused_other_post({ objekts: named });
    case "set_partial":
      return m.offer_refused_set_partial({ objekts: named });
    case "empty":
      return m.offer_refused_empty();
    case "too_many":
      return m.offer_refused_too_many({ max: OFFER_SIDE_LIMIT });
    case "invalid_topup":
      return m.offer_refused_invalid_topup();
    case "too_many_open":
      return m.offer_refused_too_many_open();
    case "not_open":
      return m.offer_refused_not_open();
    case "offer_changed":
      return m.offer_refused_offer_changed();
    case "expired":
      return m.offer_refused_expired();
    case "not_allowed":
      return m.offer_refused_not_allowed();
    case "trade_blocked":
      return m.offer_refused_trade_blocked();
    case "trade_ended":
      return m.offer_refused_trade_ended();
    case "locked":
      return m.offer_cancel_locked();
    case "indexer_behind":
      return m.offer_refused_indexer_behind();
    case "not_receiver":
      return m.offer_refused_not_receiver();
    case "substitute_closed":
      return m.offer_refused_substitute_closed();
    case "substitute_taken":
      return m.offer_refused_substitute_taken();
    case "leg_closed":
      return m.offer_refused_leg_closed();
    case "copy_pending":
      return m.offer_refused_copy_pending();
    case "confirmed_trade":
      return m.offer_refused_confirmed_trade();
    case "not_completed":
      return m.offer_refused_not_completed();
    case "rating_closed":
      return m.offer_refused_rating_closed();
    case "links_changed":
      return m.offer_refused_links_changed();
    case "cancel_asked":
      return m.offer_refused_cancel_asked();
    case "cancel_wait":
      return refusal.retryAt
        ? m.offer_refused_cancel_wait({ date: untilLabel(refusal.retryAt) })
        : m.offer_refused_cancel_wait_soon({ hours: CANCEL_ASK_WAIT_HOURS });
    case "no_cancel_request":
      return m.offer_refused_no_cancel_request();
    case "receive_profile":
      return m.offer_refused_receive_profile();
    case "no_address":
      return action === "accept" ? m.offer_accept_no_profile() : m.offer_no_profile();
    case "partner_no_address":
      return m.offer_accept_partner_no_profile();
    case "self":
    case "not_accepting":
    case "message_limit":
    case "muted":
      return chatRefusalText({ reason, retryAt: refusal.retryAt });
  }
}

export function refusedKeys(refusal: Pick<OfferRefusalInfo, "objektIds" | "collectionSlugs">) {
  return new Set([...refusal.objektIds, ...refusal.collectionSlugs.map(anyKey)]);
}

/** `refusedKeys`, with the picks of a set asked for by collection, whose keys name the set. */
export function refusedPickKeys(
  refusal: Pick<OfferRefusalInfo, "objektIds" | "collectionSlugs">,
  picks: readonly OfferPick[],
) {
  const inSets = picks.filter(
    (pick) =>
      pick.setId !== undefined &&
      pick.objektId === null &&
      refusal.collectionSlugs.includes(pick.collectionSlug),
  );
  return new Set([...refusedKeys(refusal), ...inSets.map((pick) => pick.key)]);
}

/** After `set_partial` the lists are read again and judge a set, so only loose picks stay marked. */
export function stillRefused(
  keys: ReadonlySet<string>,
  reason: OfferRefusal | null,
  picks: readonly OfferPick[],
): ReadonlySet<string> {
  if (reason !== "set_partial") return keys;
  const inSets = new Set(picks.flatMap((pick) => (pick.setId === undefined ? [] : [pick.key])));
  return new Set([...keys].filter((key) => !inSets.has(key)));
}
