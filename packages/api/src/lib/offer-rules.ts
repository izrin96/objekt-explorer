import { copyKeys, copyVersion, type ObjektVersion, wantKey } from "@repo/lib/reprint";

import type { ListType } from "../schemas/list";
import {
  CANCEL_ASK_WAIT_HOURS,
  CANCELLED_TOPUP_REPORT_DAYS,
  type CancelRequestStatus,
  type CancelRequestView,
  type OfferAction,
  type OfferRefusal,
  type OfferSide,
  type OfferStatus,
  type GetItemInput,
  OFFER_SIDE_LIMIT,
  RATE_WINDOW_DAYS,
  REPORT_AFTER_DAYS,
  type SubstituteStatus,
  TOPUP_MAX,
  type TopupInput,
  type TradeStatus,
} from "../schemas/offer";
import { partnerGoesFirst, tradeStep } from "../schemas/trade-step";
import { exactWantsOf, isCovered } from "./exact-wants";
import { DAY_MS, iso } from "./time";

export function shownCancelReason<R extends string>(reason: R | null) {
  return reason === "blocked" ? null : reason;
}

type OfferParties = { fromUserId: string; toUserId: string };
export type OfferState = OfferParties & { status: OfferStatus; expiresAt: string | Date };

export type CreateEffect = "counter" | "replace" | "new";

export function createEffect(open: OfferParties | null, senderId: string): CreateEffect {
  if (open === null) return "new";
  return open.toUserId === senderId ? "counter" : "replace";
}

/** An open offer past `expires_at` reads as expired before any worker writes it. */
export function effectiveStatus(
  offer: Pick<OfferState, "status" | "expiresAt">,
  now: Date,
): OfferStatus {
  if (offer.status !== "open") return offer.status;
  return new Date(offer.expiresAt).getTime() <= now.getTime() ? "expired" : "open";
}

export type ActorLimits = { muted?: boolean; tradeBlocked?: boolean };

export function allowedActions(
  offer: OfferState,
  viewerId: string,
  now: Date,
  limits: ActorLimits = {},
): OfferAction[] {
  if (effectiveStatus(offer, now) !== "open") return [];
  if (offer.toUserId === viewerId) {
    if (limits.tradeBlocked) return ["decline"];
    return limits.muted ? ["accept", "decline"] : ["accept", "decline", "counter"];
  }
  if (offer.fromUserId === viewerId) return ["withdraw"];
  return [];
}

export function actionRefusal(
  offer: OfferState,
  viewerId: string,
  action: OfferAction,
  now: Date,
  limits: ActorLimits = {},
): OfferRefusal | null {
  if (limits.tradeBlocked && (action === "accept" || action === "counter")) {
    return "trade_blocked";
  }
  const status = effectiveStatus(offer, now);
  if (status === "expired") return "expired";
  if (status !== "open") return "not_open";
  if (action === "counter" && limits.muted && offer.toUserId === viewerId) return "muted";
  return allowedActions(offer, viewerId, now, limits).includes(action) ? null : "not_allowed";
}

type SafetyFacts = {
  blocked: boolean;
  muted: boolean;
  tradeBlocked: boolean;
  partnerTradeBlocked: boolean;
};

export function safetyRefusal(
  kind: "send" | "accept" | "respond",
  facts: SafetyFacts,
): OfferRefusal | null {
  if (kind === "respond") return null;
  if (facts.tradeBlocked) return "trade_blocked";
  if (kind === "send" && facts.muted) return "muted";
  if (facts.blocked || facts.partnerTradeBlocked) return "not_accepting";
  return null;
}

type ShapeInput = {
  give: unknown[];
  get: unknown[];
  topup?: TopupInput;
};

type Shape =
  | { ok: true; topup: { amount: string; currency: string; payer: TopupInput["payer"] } | null }
  | { ok: false; reason: OfferRefusal };

const CENTS = 100;

/** The amount as `numeric(12,2)` stores it, or null when it can't be one. */
export function topupAmount(amount: number): string | null {
  if (!Number.isFinite(amount) || amount <= 0 || amount > TOPUP_MAX) return null;
  const cents = Math.round(amount * CENTS);
  if (Math.abs(cents - amount * CENTS) > 1e-6) return null;
  return (cents / CENTS).toFixed(2);
}

/** `currencies` are the codes in `currency_rates`. */
export function validateShape(input: ShapeInput, currencies: ReadonlySet<string>): Shape {
  if (input.give.length === 0 && input.get.length === 0) return { ok: false, reason: "empty" };
  if (input.give.length > OFFER_SIDE_LIMIT || input.get.length > OFFER_SIDE_LIMIT) {
    return { ok: false, reason: "too_many" };
  }
  if (!input.topup) return { ok: true, topup: null };
  const amount = topupAmount(input.topup.amount);
  const currency = input.topup.currency.toUpperCase();
  if (amount === null || !currencies.has(currency)) return { ok: false, reason: "invalid_topup" };
  return { ok: true, topup: { amount, currency, payer: input.topup.payer } };
}

export type OpenOfferHolder = { offerId: number; conversationId: number };

type ItemFlags = {
  transferable: boolean;
  reserved: boolean;
  inOpenOffer: number[];
};

export function openOffersOf(holders: readonly OpenOfferHolder[], conversationId: number | null) {
  return holders
    .filter((offer) => offer.conversationId !== conversationId)
    .map((offer) => offer.offerId)
    .toSorted((a, b) => a - b);
}

/** `openOffers` maps an objekt id to the viewer's open offers holding it. */
export function itemFlags(
  objekt: { id: string; transferable: boolean },
  reserved: ReadonlySet<string>,
  openOffers: ReadonlyMap<string, readonly OpenOfferHolder[]>,
  conversationId: number | null,
): ItemFlags {
  return {
    transferable: objekt.transferable,
    reserved: reserved.has(objekt.id),
    inOpenOffer: openOffersOf(openOffers.get(objekt.id) ?? [], conversationId),
  };
}

type ItemVerdict = "ok" | "not_owned" | "not_transferable" | "reserved";

/** One specific objekt against the side that gives it; `addresses` are lowercase. */
export function itemVerdict(
  objekt: { owner: string; transferable: boolean } | undefined,
  addresses: ReadonlySet<string>,
  reserved: boolean,
): ItemVerdict {
  if (!objekt || !addresses.has(objekt.owner.toLowerCase())) return "not_owned";
  if (!objekt.transferable) return "not_transferable";
  return reserved ? "reserved" : "ok";
}

export function anyCopyShortfall(
  wanted: { collectionSlug: string; objektId?: string | null }[],
  available: ReadonlyMap<string, number>,
): string[] {
  const counts = new Map<string, number>();
  for (const item of wanted) {
    if (item.objektId) continue;
    counts.set(item.collectionSlug, (counts.get(item.collectionSlug) ?? 0) + 1);
  }
  return [...counts]
    .filter(([slug, count]) => (available.get(slug) ?? 0) < count)
    .map(([slug]) => slug);
}

export function overPromisedCopies(
  named: readonly { id: string; slug: string }[],
  left: ReadonlyMap<string, number>,
): string[] {
  return [...Map.groupBy(named, (copy) => copy.slug)].flatMap(([slug, copies]) => {
    const short = -(left.get(slug) ?? 0);
    return short > 0 ? copies.slice(-short).map((copy) => copy.id) : [];
  });
}

export function firstItemRefusal(
  verdicts: { objektId: string; verdict: ItemVerdict }[],
): { reason: Exclude<ItemVerdict, "ok">; objektIds: string[] } | null {
  for (const reason of ["not_owned", "not_transferable", "reserved"] as const) {
    const objektIds = verdicts.filter((v) => v.verdict === reason).map((v) => v.objektId);
    if (objektIds.length > 0) return { reason, objektIds };
  }
  return null;
}

export function offerSummary<T extends { side: OfferSide }>(
  items: T[],
  viewerIsSender: boolean,
): { give: T[]; get: T[] } {
  const own: OfferSide = viewerIsSender ? "give" : "get";
  return {
    give: items.filter((item) => item.side === own),
    get: items.filter((item) => item.side !== own),
  };
}

export function topupPayer(payer: string, viewerIsSender: boolean): "you" | "them" {
  return (payer === "from") === viewerIsSender ? "you" : "them";
}

export type HeldItem = {
  objektId: string;
  /** the giving side's addresses, lowercase */
  holders: string[];
  /** the receiving side's addresses, lowercase */
  receivers: string[];
  since: string;
};
export type SeenTransfer = { objektId: string; from: string; to: string; timestamp: string };

export function itemStillHeld(
  item: HeldItem,
  owner: string | undefined,
  transfers: SeenTransfer[],
): boolean {
  if (owner === undefined) return false;
  return item.holders.includes(owner.toLowerCase()) || earlySend(item, owner, transfers) !== null;
}

export function earlySend(
  item: HeldItem,
  owner: string | undefined,
  transfers: SeenTransfer[],
): SeenTransfer | null {
  if (owner === undefined || !item.receivers.includes(owner.toLowerCase())) return null;
  const since = new Date(item.since).getTime();
  return (
    transfers.find(
      (t) =>
        t.objektId === item.objektId &&
        item.holders.includes(t.from.toLowerCase()) &&
        item.receivers.includes(t.to.toLowerCase()) &&
        new Date(t.timestamp).getTime() >= since,
    ) ?? null
  );
}

export function reachedReceiver(
  item: { collectionSlug: string },
  objekt: { owner: string; slug: string } | undefined,
  receivers: ReadonlySet<string>,
): boolean {
  return objekt?.slug === item.collectionSlug && receivers.has(objekt.owner);
}

type OfferedItem = { objektId: string | null; giverId: string };

export const transferWindowStart = (
  item: { sentAt: string | null },
  offer: { createdAt: string },
): string => item.sentAt ?? offer.createdAt;

export function keptWindowStarts(
  next: OfferedItem[],
  open: { createdAt: string; items: (OfferedItem & { sentAt: string | null })[] } | null,
): Map<string, string> {
  const starts = new Map<string, string>();
  for (const item of open?.items ?? []) {
    const kept = next.some((n) => n.objektId === item.objektId && n.giverId === item.giverId);
    if (item.objektId !== null && kept) starts.set(item.objektId, transferWindowStart(item, open!));
  }
  return starts;
}

export type TradeSanction = "ban" | "trade_block";

export type TradeParty = {
  userId: string;
  verified: number;
  unfinished: number;
  createdAt: string | Date;
  sanction: TradeSanction | null;
};

const SANCTION_RANK: Record<TradeSanction, number> = { ban: 2, trade_block: 1 };
const sanctionRank = ({ sanction }: TradeParty) => (sanction ? SANCTION_RANK[sanction] : 0);

export function firstSender(a: TradeParty, b: TradeParty): string {
  const sanctioned = sanctionRank(a) - sanctionRank(b);
  if (sanctioned !== 0) return sanctioned > 0 ? a.userId : b.userId;
  if (a.unfinished !== b.unfinished) return a.unfinished > b.unfinished ? a.userId : b.userId;
  if (a.verified !== b.verified) return a.verified < b.verified ? a.userId : b.userId;
  const aCreated = new Date(a.createdAt).getTime();
  const bCreated = new Date(b.createdAt).getTime();
  if (aCreated !== bCreated) return aCreated > bCreated ? a.userId : b.userId;
  return b.userId;
}

export function suggestFirstSender(
  row: { userA: string; userB: string },
  legs: { fromUserId: string; verifiedAt: string | null }[],
  parties: Map<string, TradeParty>,
) {
  const givers = [row.userA, row.userB].filter((id) => legs.some((leg) => leg.fromUserId === id));
  if (givers.length === 0) return null;
  const userId =
    givers.length === 1
      ? givers[0]!
      : firstSender(parties.get(row.userA)!, parties.get(row.userB)!);
  const theirs = legs.filter((leg) => leg.fromUserId === userId);
  return { userId, sent: theirs.every((leg) => leg.verifiedAt !== null) };
}

export type TradeState = {
  status: TradeStatus;
  acceptedAt: string | Date;
  endedAt: string | Date | null;
  verifiedLegs: number;
};

export type RatedTrade = Pick<TradeState, "status" | "endedAt"> & { confirmedLegs: number };

type ReportedTrade = Pick<TradeState, "status" | "acceptedAt" | "endedAt"> & { hasTopup: boolean };

export function canReport(trade: ReportedTrade, now: Date): boolean {
  const since = (at: string | Date) => now.getTime() - new Date(at).getTime();
  switch (trade.status) {
    case "failed":
      return true;
    case "in_progress":
      return since(trade.acceptedAt) >= REPORT_AFTER_DAYS * DAY_MS;
    case "cancelled":
      return (
        trade.hasTopup &&
        trade.endedAt !== null &&
        since(trade.endedAt) <= CANCELLED_TOPUP_REPORT_DAYS * DAY_MS
      );
    case "completed":
      return false;
  }
}

export function cancelRefusal(
  trade: TradeState,
  indexerBehind: boolean,
  heldCopies: number,
): OfferRefusal | null {
  if (trade.status !== "in_progress") return "trade_ended";
  if (trade.verifiedLegs > 0 || heldCopies > 0) return "locked";
  return indexerBehind ? "indexer_behind" : null;
}

type CancelRequestRow = {
  askedBy: string;
  status: CancelRequestStatus;
  answeredAt: string | Date | null;
};

/**
 * When `askerId` may ask to cancel again: 24 hours after the decline of their latest declined
 * request, while that is still ahead of `now`; null when they may ask now.
 */
export function cancelAskWait(
  requests: readonly CancelRequestRow[],
  askerId: string,
  now: Date,
): Date | null {
  let last: number | null = null;
  for (const request of requests) {
    if (request.askedBy !== askerId || request.status !== "declined" || !request.answeredAt) {
      continue;
    }
    const at = new Date(request.answeredAt).getTime();
    if (last === null || at > last) last = at;
  }
  if (last === null) return null;
  const opens = last + CANCEL_ASK_WAIT_HOURS * 60 * 60 * 1000;
  return opens > now.getTime() ? new Date(opens) : null;
}

type CancelRequestRecord = {
  askedBy: string;
  askedAt: string;
  status: CancelRequestStatus;
  answeredAt: string | null;
};

export function cancelRequestViews(
  rows: readonly CancelRequestRecord[],
  me: string,
  live: boolean,
  now: Date,
): {
  cancelRequests: CancelRequestView[];
  cancelRequest: { byYou: boolean; at: string } | null;
  cancelAskOpensAt: string | null;
} {
  const open = live ? rows.find((request) => request.status === "pending") : undefined;
  return {
    cancelRequests: rows.map((request) => ({
      byYou: request.askedBy === me,
      at: iso(request.askedAt)!,
      status: request.status === "pending" && !live ? "lapsed" : request.status,
      answeredAt: iso(request.answeredAt),
    })),
    cancelRequest: open ? { byYou: open.askedBy === me, at: iso(open.askedAt)! } : null,
    cancelAskOpensAt: live ? (cancelAskWait(rows, me, now)?.toISOString() ?? null) : null,
  };
}

export function cancelAnswerRefusal(
  tradeStatus: TradeStatus,
  pending: { askedBy: string } | null,
  viewerId: string,
  action: "answer" | "withdraw",
): OfferRefusal | null {
  if (action === "answer" && tradeStatus !== "in_progress") return "trade_ended";
  if (pending === null || tradeStatus !== "in_progress") return "no_cancel_request";
  const asker = pending.askedBy === viewerId;
  return (action === "answer") === asker ? "not_allowed" : null;
}

export type ReminderLeg = {
  fromUserId: string;
  open: boolean;
  verifiedAt: string | null;
  stuck: boolean;
  copyPending: boolean;
};

/** The parties whose turn it is, as the trade page tells them; nobody while the trade waits. */
export function remindedParties(
  { userA, userB }: { userA: string; userB: string },
  legs: ReminderLeg[],
  cancelAskedBy: string | null,
  first: { userId: string; sent: boolean } | null,
  { banned, payee }: { banned: ReadonlySet<string>; payee: string | null },
): string[] {
  const parties = [userA, userB];
  const bothGive = parties.every((id) => legs.some((leg) => leg.fromUserId === id));
  const waiting = legs.filter((leg) => leg.open && leg.verifiedAt === null);
  return parties.filter((id) => {
    const partner = id === userA ? userB : userA;
    if (banned.has(id) || (banned.has(partner) && id === payee)) return false;
    const owed = waiting.filter((leg) => leg.fromUserId === id);
    const step = tradeStep({
      owed: owed.length,
      sendable: owed.filter((leg) => !leg.stuck && !leg.copyPending).length,
      stuck: owed.filter((leg) => leg.stuck).length,
      toDecide: waiting.filter((leg) => leg.fromUserId !== id && leg.copyPending).length,
      cancelAsk: cancelAskedBy === null ? null : cancelAskedBy === id ? "you" : "them",
    });
    const viewed = first && { you: first.userId === id, sent: first.sent };
    return step === "yourTurn" && !partnerGoesFirst(bothGive, viewed);
  });
}

export function substituteRefusal(
  tradeStatus: TradeStatus | null,
  copy: { open: boolean; status: SubstituteStatus } | null,
): OfferRefusal | null {
  if (tradeStatus !== "in_progress") return "trade_ended";
  return copy?.open && copy.status === "pending" ? null : "substitute_closed";
}

type LegOwed = { fromUserId: string; verifiedAt: string | Date | null };

export function payeeOf(
  { sender, recipient }: { sender: string; recipient: string },
  topupPayer: "from" | "to" | null,
): string | null {
  if (topupPayer === null) return null;
  return topupPayer === "from" ? recipient : sender;
}

export function failedTrade(
  legs: LegOwed[],
  { userA, userB, payee }: { userA: string; userB: string; payee: string | null },
): { atFault: string | null; raters: readonly string[] } {
  const owes = (userId: string) =>
    legs.some((leg) => leg.fromUserId === userId && leg.verifiedAt === null);
  const aOwes = owes(userA);
  if (aOwes === owes(userB)) return { atFault: null, raters: [] };
  const [owing, delivered] = aOwes ? [userA, userB] : [userB, userA];
  const onlyPayeeOwes = owing === payee;
  return onlyPayeeOwes
    ? { atFault: null, raters: [userA, userB] }
    : { atFault: owing, raters: [delivered] };
}

export function rateRefusal(
  trade: RatedTrade,
  now: Date,
  viewerId: string,
  raters: readonly string[],
): OfferRefusal | null {
  const rateable =
    trade.status === "completed" || (trade.status === "failed" && raters.includes(viewerId));
  if (!rateable || trade.endedAt === null) return "not_completed";
  if (trade.status === "completed" && trade.confirmedLegs > 0) return "confirmed_trade";
  const closes = new Date(trade.endedAt).getTime() + RATE_WINDOW_DAYS * DAY_MS;
  return now.getTime() > closes ? "rating_closed" : null;
}

type RatingCounts = {
  verified: number;
  unfinished: number;
  positive: number;
  negative: number;
  since: string;
};

export function toReputation(counts: RatingCounts) {
  const rated = counts.positive + counts.negative;
  return {
    verified: counts.verified,
    unfinished: counts.unfinished,
    positive: rated === 0 ? null : Math.round((100 * counts.positive) / rated),
    since: counts.since,
  };
}

export type WantListRef = { userId: string; listType: ListType; discoverable: boolean };

export const isWantOnTrade = (list: Pick<WantListRef, "listType" | "discoverable">) =>
  list.listType === "want" && list.discoverable;

export const isPartnerWants = (partnerId: string, list: WantListRef | null) =>
  list !== null && list.userId === partnerId && isWantOnTrade(list);

/** The collections the give picker keeps, null for all. */
export function giveNarrowing(
  partnerId: string,
  partnerWants: string[] | null,
  wantList: { list: WantListRef | null; slugs: string[] } | null,
): string[] | null {
  if (wantList === null) return partnerWants;
  const named = isPartnerWants(partnerId, wantList.list) ? [...new Set(wantList.slugs)] : [];
  if (partnerWants === null) return named;
  const kept = new Set(partnerWants);
  return named.filter((slug) => kept.has(slug));
}

export function wantGroups(kept: readonly string[], byHand: ReadonlySet<string>) {
  const groups = {
    byHand: kept.filter((slug) => byHand.has(slug)),
    byRule: kept.filter((slug) => !byHand.has(slug)),
  };
  return groups.byHand.length > 0 && groups.byRule.length > 0 ? groups : null;
}

export function keyedWants<E extends { slug: string; version?: ObjektVersion | null }>(
  entries: readonly E[],
): (E & { key: string })[] {
  const rows = entries.map((entry) => ({
    entry,
    listId: 0,
    slug: entry.slug,
    version: entry.version ?? null,
  }));
  const exact = exactWantsOf(rows);
  return rows.flatMap((row) =>
    isCovered(exact, row) ? [] : [{ ...row.entry, key: wantKey(row.slug, row.version) }],
  );
}

export function unfitCopies(
  copies: readonly { id: string; slug: string; reprint: boolean; mintedAt: string }[],
  wanted: ReadonlySet<string>,
  undecidedSince: number,
): string[] {
  return copies.flatMap((copy) =>
    copyKeys(copy.slug, copyVersion(copy, undecidedSince)).some((key) => wanted.has(key))
      ? []
      : [copy.id],
  );
}

export function wantCountsOf(
  partnerId: string,
  wantList: {
    list: WantListRef | null;
    entries: readonly { slug: string; ruleId: number | null; version?: ObjektVersion | null }[];
  } | null,
  slugs: Iterable<string>,
): Record<string, number> | undefined {
  if (wantList === null || !isPartnerWants(partnerId, wantList.list)) return undefined;
  const asked = new Set(slugs);
  const counts: Record<string, number> = {};
  for (const { slug, key, ruleId } of keyedWants(wantList.entries)) {
    if (ruleId === null && asked.has(slug)) counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export type ListEntryRef = {
  listSlug: string;
  collectionSlug: string;
  objektId: string | null;
  hideSerial: boolean;
};

export const entryObjektId = (entry: ListEntryRef) => (entry.hideSerial ? null : entry.objektId);

export function entriesFitting<E extends ListEntryRef>(item: GetItemInput, entries: E[]): E[] {
  return entries.filter(
    (entry) =>
      entry.collectionSlug === item.collectionSlug &&
      (item.objektId === undefined ||
        (!entry.hideSerial && (entry.objektId === null || entry.objektId === item.objektId))),
  );
}

export function matchEntry<E extends ListEntryRef>(item: GetItemInput, entries: E[]): E | null {
  const candidates = entriesFitting(item, entries);
  return candidates.find((entry) => entry.listSlug === item.listSlug) ?? candidates[0] ?? null;
}

/**
 * The copies an any-copy ask may draw on, per collection: null for every copy, when an entry
 * covers the collection; else the tokens its entries name, whatever their list shows, still held.
 */
export function anyCopyScope(entries: ListEntryRef[]) {
  const scope = new Map<string, Set<string> | null>();
  for (const { collectionSlug: slug, objektId } of entries) {
    if (scope.get(slug) === null) continue;
    if (objektId === null) scope.set(slug, null);
    else scope.set(slug, new Set([...(scope.get(slug) ?? []), objektId]));
  }
  return scope;
}

export const inAnyCopyScope = (
  scope: ReadonlyMap<string, ReadonlySet<string> | null>,
  copy: { id: string; slug: string },
) => !scope.get(copy.slug) || scope.get(copy.slug)!.has(copy.id);

export function collectionAskAllowed(
  item: { collectionSlug: string; objektId?: string },
  objekt: { slug: string; owner: string } | undefined,
  addresses: ReadonlySet<string>,
) {
  return (
    item.objektId !== undefined &&
    objekt?.slug === item.collectionSlug &&
    addresses.has(objekt.owner)
  );
}
