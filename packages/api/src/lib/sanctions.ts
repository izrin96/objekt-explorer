import type { StoredCard } from "../schemas/chat";
import {
  type ExcerptEntry,
  type ExcerptOffer,
  type ModAction,
  REPORT_WINDOW_HOURS,
} from "../schemas/moderation";
import type { OfferSide, OfferStatus } from "../schemas/offer";
import { effectiveStatus } from "./offer-rules";
import { DAY_MS, HOUR_MS, iso } from "./time";

export function sanctionEnd(action: ModAction, days: number | undefined, now: Date): Date | null {
  switch (action) {
    case "chat_mute":
    case "ban":
      return days === undefined ? null : new Date(now.getTime() + days * DAY_MS);
    case "warn":
    case "trade_block":
    case "dismiss":
      return null;
  }
}

/** When the reporter may report this account again, or null when they may now. */
export function reportRetryAt(lastReportAt: string | null, now: Date): Date | null {
  if (lastReportAt === null) return null;
  const next = new Date(lastReportAt).getTime() + REPORT_WINDOW_HOURS * HOUR_MS;
  return next > now.getTime() ? new Date(next) : null;
}

type TopupSource = {
  topupAmount: string | null;
  topupCurrency: string | null;
  topupPayer: string | null;
};

export function staffTopup(offer: TopupSource, targetSent: boolean): ExcerptOffer["topup"] {
  if (offer.topupAmount === null || offer.topupCurrency === null || offer.topupPayer === null) {
    return null;
  }
  return {
    amount: offer.topupAmount,
    currency: offer.topupCurrency,
    payer: (offer.topupPayer === "from") === targetSent ? "target" : "reporter",
  };
}

export type ExcerptOfferSource = TopupSource & {
  id: number;
  fromUserId: string;
  toUserId: string;
  status: OfferStatus;
  expiresAt: string;
  note: string | null;
  items: { side: OfferSide; collectionSlug: string; objektId: string | null }[];
};

export function shapeExcerptOffer(
  offer: ExcerptOfferSource,
  targetUserId: string,
  now: Date,
  copyOf: (objektId: string) => { serial: number | null; reprint?: true },
): ExcerptOffer {
  const targetSent = offer.fromUserId === targetUserId;
  const targetGives: OfferSide = targetSent ? "give" : "get";
  const item = (i: ExcerptOfferSource["items"][number]) => ({
    collectionSlug: i.collectionSlug,
    objektId: i.objektId,
    ...(i.objektId === null ? { serial: null } : copyOf(i.objektId)),
  });
  return {
    offerId: offer.id,
    status: effectiveStatus(offer, now),
    give: offer.items.filter((i) => i.side === targetGives).map(item),
    get: offer.items.filter((i) => i.side !== targetGives).map(item),
    topup: staffTopup(offer, targetSent),
    note: offer.note,
  };
}

export type ExcerptSource = {
  id: number;
  senderId: string;
  body: string | null;
  card: StoredCard | null;
  offer: ExcerptOffer | null;
  createdAt: string;
  unsent: boolean;
};

/** Every message, oldest first, without ids or sender ids; an unsent one keeps its content. */
export function shapeExcerpt(messages: ExcerptSource[], targetUserId: string): ExcerptEntry[] {
  return messages
    .toSorted((a, b) => a.id - b.id)
    .map((message) => ({
      fromTarget: message.senderId === targetUserId,
      body: message.body,
      card: message.card,
      offer: message.offer,
      at: new Date(message.createdAt).toISOString(),
      unsent: message.unsent,
    }));
}

type EffectiveSanction = { reason: string; until: string | null };

export function effectiveSanction(
  active: { reason: string; expiresAt: string | null }[],
): EffectiveSanction | null {
  if (active.length === 0) return null;
  const last =
    active.find((sanction) => sanction.expiresAt === null) ??
    active.reduce((a, b) =>
      new Date(a.expiresAt!).getTime() >= new Date(b.expiresAt!).getTime() ? a : b,
    );
  return {
    reason: last.reason,
    until: iso(last.expiresAt),
  };
}
