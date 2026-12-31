import { ORPCError } from "@orpc/server";
import { db, type Tx } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import {
  conversation,
  listEntries,
  lists,
  offer,
  offerItem,
  tradeLeg,
  tradePost,
  userAddress,
} from "@repo/db/schema";
import { type SQL, and, eq, gt, inArray, isNull, or, sql } from "drizzle-orm";

import { holdsMessage, pairKey, startFactsOf, startVerdict } from "../../lib/chat-rules";
import { type PartnerRow } from "../../lib/offer-recipient-rules";
import { type ListEntryRef, type OpenOfferHolder, safetyRefusal } from "../../lib/offer-rules";
import type { SaleEntryAsk } from "../../lib/offer-sale-asks";
import { addressesByUser, copyKey } from "../../lib/trade-rank";
import { unique } from "../../lib/unique";
import { type ChatTarget } from "../../schemas/chat";
import { type OfferRefusal } from "../../schemas/offer";
import { entryRatioOf, postOfListIn, type RatioPostRow } from "../../schemas/trade-ratio";
import { lockUsersShared } from "../account/cosmo-link";
import { type chatSafety, findMembership, prepareStart, type StartContext } from "../chat";
import { notBlockedEither, notTradeSanctioned } from "../moderation/safety";
import { isReprint } from "../objekt/reprint";
import { askableOnTrade } from "../trade/lists";

export type Safety = Awaited<ReturnType<typeof chatSafety>>;

const REFUSAL_STATUS: Record<OfferRefusal, ConstructorParameters<typeof ORPCError>[0]> = {
  empty: "BAD_REQUEST",
  too_many: "BAD_REQUEST",
  invalid_topup: "BAD_REQUEST",
  not_listed: "BAD_REQUEST",
  not_wanted: "BAD_REQUEST",
  other_post: "BAD_REQUEST",
  set_partial: "BAD_REQUEST",
  below_ratio: "BAD_REQUEST",
  receive_profile: "BAD_REQUEST",
  self: "BAD_REQUEST",
  not_owned: "CONFLICT",
  not_transferable: "CONFLICT",
  reserved: "CONFLICT",
  not_open: "CONFLICT",
  offer_changed: "CONFLICT",
  expired: "CONFLICT",
  trade_ended: "CONFLICT",
  locked: "CONFLICT",
  indexer_behind: "CONFLICT",
  substitute_closed: "CONFLICT",
  substitute_taken: "CONFLICT",
  leg_closed: "CONFLICT",
  copy_pending: "CONFLICT",
  delivery_arrived: "CONFLICT",
  confirmed_trade: "CONFLICT",
  not_completed: "CONFLICT",
  rating_closed: "CONFLICT",
  links_changed: "CONFLICT",
  cancel_asked: "CONFLICT",
  cancel_wait: "CONFLICT",
  no_cancel_request: "CONFLICT",
  not_allowed: "FORBIDDEN",
  not_receiver: "FORBIDDEN",
  trade_blocked: "FORBIDDEN",
  no_address: "FORBIDDEN",
  partner_no_address: "FORBIDDEN",
  not_accepting: "FORBIDDEN",
  muted: "FORBIDDEN",
  too_many_open: "TOO_MANY_REQUESTS",
  message_limit: "TOO_MANY_REQUESTS",
};

type RefusalDetail = {
  retryAt?: Date;
  objektIds?: string[];
  collectionSlugs?: string[];
  promised?: boolean;
};

export function refuseOffer(reason: OfferRefusal, detail: RefusalDetail = {}): never {
  throw new ORPCError(REFUSAL_STATUS[reason], {
    data: {
      reason,
      ...(detail.retryAt ? { retryAt: detail.retryAt.toISOString() } : {}),
      ...(detail.objektIds?.length ? { objektIds: detail.objektIds } : {}),
      ...(detail.collectionSlugs?.length ? { collectionSlugs: detail.collectionSlugs } : {}),
      ...(detail.promised ? { promised: true } : {}),
    },
  });
}

/**
 * Both parties' user rows `FOR SHARE`, which waits out a deletion's scrub; a deleted party is
 * refused as a block is, so nothing attaches to the account after its offers were cancelled.
 */
export async function lockParties(tx: Tx, ids: string[]) {
  const rows = await lockUsersShared(tx, ids);
  if (rows.some((row) => row.deleted_at !== null)) refuseOffer("not_accepting");
}

export function refuseUnsafe(kind: "send" | "accept" | "respond", safety: Safety) {
  const reason = safetyRefusal(kind, {
    blocked: safety.blocked,
    muted: safety.mute !== null,
    tradeBlocked: safety.tradeBlocked,
    partnerTradeBlocked: safety.partnerTradeBlocked,
  });
  if (reason === null) return;
  const until = reason === "muted" ? safety.mute?.until : null;
  refuseOffer(reason, until ? { retryAt: new Date(until) } : {});
}

/**
 * `refuseUnsafe` again inside the transaction, after `lockParties`: a block or trade block that
 * committed after the pre-transaction read is applied.
 */
export async function refuseUnsafeIn(
  tx: Tx,
  kind: "send" | "accept",
  me: string,
  partnerId: string,
) {
  const { rows } = await tx.execute<{
    blocked: boolean;
    trade_blocked: boolean;
    partner_trade_blocked: boolean;
  }>(sql`
    SELECT NOT ${notBlockedEither(me, partnerId)} AS blocked,
      NOT ${notTradeSanctioned(me)} AS trade_blocked,
      NOT ${notTradeSanctioned(partnerId)} AS partner_trade_blocked
  `);
  const row = rows[0];
  const reason = safetyRefusal(kind, {
    blocked: row?.blocked ?? false,
    muted: false,
    tradeBlocked: row?.trade_blocked ?? false,
    partnerTradeBlocked: row?.partner_trade_blocked ?? false,
  });
  if (reason !== null) refuseOffer(reason);
}

/** Each user's linked addresses, lowercase. */
export async function linkedAddresses(userIds: string[], executor: Pick<typeof db, "select"> = db) {
  const rows =
    userIds.length === 0
      ? []
      : await executor
          .select({ userId: userAddress.userId, address: userAddress.address })
          .from(userAddress)
          .where(inArray(userAddress.userId, unique(userIds)));
  const map = addressesByUser(rows);
  for (const id of userIds) if (!map.has(id)) map.set(id, new Set());
  return map;
}

export type IndexedObjekt = {
  id: string;
  owner: string;
  transferable: boolean;
  serial: number;
  mintedAt: string;
  reprint: boolean;
  slug: string;
  receivedAt: string;
  collectionNo: string;
  member: string;
};

export const objektColumns = {
  id: objekts.id,
  owner: objekts.owner,
  transferable: objekts.transferable,
  serial: objekts.serial,
  mintedAt: objekts.mintedAt,
  reprint: isReprint,
  slug: collections.slug,
  receivedAt: objekts.receivedAt,
  collectionNo: collections.collectionNo,
  member: collections.member,
};

export const lowerOwner = (row: IndexedObjekt) =>
  Object.assign(row, { owner: row.owner.toLowerCase() });

/** `narrow` is an extra condition on the objekt or its collection, such as a picker's filters. */
export async function fetchObjekts(
  ids: string[],
  narrow?: SQL,
): Promise<Map<string, IndexedObjekt>> {
  if (ids.length === 0) return new Map();
  const rows = await indexer
    .select(objektColumns)
    .from(objekts)
    .innerJoin(collections, eq(collections.id, objekts.collectionId))
    .where(and(inArray(objekts.id, unique(ids)), narrow));
  return new Map(rows.map((row) => [row.id, lowerOwner(row)]));
}

/** Every copy of these collections the owners hold; bounded by the collections asked about. */
export async function fetchCopies(
  slugs: string[],
  owners: string[],
  narrow?: SQL,
): Promise<IndexedObjekt[]> {
  if (slugs.length === 0 || owners.length === 0) return [];
  const rows = await indexer
    .select(objektColumns)
    .from(objekts)
    .innerJoin(collections, eq(collections.id, objekts.collectionId))
    .where(
      and(inArray(collections.slug, unique(slugs)), inArray(objekts.owner, unique(owners)), narrow),
    );
  return rows.map(lowerOwner);
}

export async function reservedIds(ids: string[], tx: Tx | typeof db = db) {
  if (ids.length === 0) return new Set<string>();
  const rows = await tx
    .select({ objektId: tradeLeg.objektId })
    .from(tradeLeg)
    .where(
      and(
        eq(tradeLeg.open, true),
        sql`${tradeLeg.objektId} = ANY(${sql.param(unique(ids))}::text[])`,
      ),
    );
  return new Set(rows.flatMap((row) => (row.objektId ? [row.objektId] : [])));
}

/**
 * Open any-copy legs per giver and collection: each one promises a copy, so it counts
 * against the copies a giver can offer again. Keyed by `copyKey`.
 */
export async function openAnyCopyLegs(
  givers: { userId: string; slugs: string[] }[],
  tx: Tx | typeof db = db,
) {
  const wanted = givers.filter((g) => g.slugs.length > 0);
  const counts = new Map<string, number>();
  if (wanted.length === 0) return counts;
  const rows = await tx
    .select({
      userId: tradeLeg.fromUserId,
      slug: tradeLeg.collectionSlug,
      n: sql<number>`count(*)::int`,
    })
    .from(tradeLeg)
    .where(
      and(
        eq(tradeLeg.open, true),
        isNull(tradeLeg.objektId),
        or(
          ...wanted.map((g) =>
            and(eq(tradeLeg.fromUserId, g.userId), inArray(tradeLeg.collectionSlug, g.slugs)),
          ),
        ),
      ),
    )
    .groupBy(tradeLeg.fromUserId, tradeLeg.collectionSlug);
  for (const row of rows) counts.set(copyKey(row.userId, row.slug), row.n);
  return counts;
}

/** The open offers `me` is a party to that hold each of `ids`. */
export async function openOfferHolders(ids: string[], me: string) {
  const map = new Map<string, OpenOfferHolder[]>();
  if (ids.length === 0) return map;
  const rows = await db
    .select({
      objektId: offerItem.objektId,
      offerId: offer.id,
      conversationId: offer.conversationId,
    })
    .from(offerItem)
    .innerJoin(offer, eq(offer.id, offerItem.offerId))
    .where(
      and(
        sql`${offerItem.objektId} = ANY(${sql.param(unique(ids))}::text[])`,
        eq(offer.status, "open"),
        gt(offer.expiresAt, sql`now()`),
        or(eq(offer.fromUserId, me), eq(offer.toUserId, me)),
      ),
    );
  for (const row of rows) {
    if (!row.objektId) continue;
    const { objektId, ...holder } = row;
    map.set(objektId, [...(map.get(objektId) ?? []), holder]);
  }
  return map;
}

export type Addressed = {
  partnerId: string;
  conversationId: number | null;
  /** the conversation holds no message yet, so the offer is its first and its start */
  empty: boolean;
  /** set for a `target`: what a start needs, read once */
  start: StartContext | null;
};

/**
 * The partner and the conversation, if there is one yet, of a `conversationId` or a `target`.
 * A target with no conversation must pass the start verdict before anything of the partner's
 * is read, so the builder can't probe someone who doesn't accept messages.
 */
export async function resolveAddressed(
  me: string,
  meCreatedAt: Date,
  input: { conversationId?: number; target?: ChatTarget },
): Promise<Addressed> {
  if (input.conversationId !== undefined) {
    const { partnerId, lastMessageId } = await findMembership(input.conversationId, me);
    return {
      partnerId,
      conversationId: input.conversationId,
      empty: !holdsMessage(lastMessageId),
      start: null,
    };
  }
  const target = input.target!;
  const start = await prepareStart(me, meCreatedAt, target, new Date());
  const partnerId = start.recipientId;
  if (partnerId === me) refuseOffer("self");
  const { userLow, userHigh } = pairKey(me, partnerId);
  const [existing] = await db
    .select({ id: conversation.id, lastMessageId: conversation.lastMessageId })
    .from(conversation)
    .where(and(eq(conversation.userLow, userLow), eq(conversation.userHigh, userHigh)));
  const verdict = startVerdict(startFactsOf(start, holdsMessage(existing?.lastMessageId)));
  if (!verdict.ok) refuseOffer(verdict.reason, verdict.retryAt ? { retryAt: verdict.retryAt } : {});
  return {
    partnerId,
    conversationId: existing?.id ?? null,
    empty: !holdsMessage(existing?.lastMessageId),
    start,
  };
}

export type AllowedEntry = ListEntryRef & {
  id: number;
  listId: number;
  setId: number | null;
  /** what a have list's entry asks, null when it asks nothing of its own or follows its post; checked only on a post with a ratio */
  ratio: number | null;
  /** what a sale list's entry asks, on a list with a currency, else null; shown, never checked */
  ask: SaleEntryAsk | null;
};

/** The partner's entries the sender may ask for: those on their have and sale lists on Trade. */
export async function allowedEntries(
  addressed: Addressed,
  slugs?: string[],
  fromList?: string,
): Promise<AllowedEntry[]> {
  if (slugs?.length === 0) return [];
  const [posts, rows] = await Promise.all([
    partnerRowsOf(addressed.partnerId),
    db
      .select({
        id: listEntries.id,
        listId: listEntries.listId,
        listSlug: lists.slug,
        collectionSlug: listEntries.collectionSlug,
        objektId: listEntries.objektId,
        setId: listEntries.bundleId,
        hideSerial: lists.hideSerial,
        listType: lists.listType,
        entryRatio: listEntries.ratio,
        listRatio: lists.ratio,
        price: listEntries.price,
        isQyop: listEntries.isQyop,
        currency: lists.currency,
      })
      .from(listEntries)
      .innerJoin(lists, eq(lists.id, listEntries.listId))
      .where(
        and(
          eq(lists.userId, addressed.partnerId),
          askableOnTrade,
          fromList === undefined ? undefined : eq(lists.slug, fromList),
          slugs ? inArray(listEntries.collectionSlug, unique(slugs)) : undefined,
        ),
      )
      .orderBy(listEntries.listId, listEntries.id),
  ]);
  const postOf = new Map(
    unique(rows.map((row) => row.listId)).map((id) => [id, postOfListIn(posts, id)]),
  );
  return rows.flatMap((row) =>
    row.collectionSlug === null
      ? []
      : [
          {
            id: row.id,
            listId: row.listId,
            listSlug: row.listSlug,
            collectionSlug: row.collectionSlug,
            objektId: row.objektId,
            setId: row.setId,
            hideSerial: row.hideSerial,
            ratio:
              row.listType === "have"
                ? entryRatioOf(row.entryRatio, {
                    ratio: row.listRatio,
                    post: postOf.get(row.listId)!,
                  })
                : null,
            ask:
              row.listType === "sale" && row.currency
                ? { price: row.price, qyop: row.isQyop, currency: row.currency }
                : null,
          },
        ],
  );
}

/** Whether the partner has a list the sender must ask through. */
export async function partnerHasLists(partnerId: string) {
  const rows = await db
    .select({ id: lists.id })
    .from(lists)
    .where(and(eq(lists.userId, partnerId), askableOnTrade))
    .limit(1);
  return rows.length > 0;
}

/** Every `trade_post` row the partner owns, with its Want item: what the offer rules read. */
export async function partnerRowsOf(partnerId: string): Promise<(PartnerRow & RatioPostRow)[]> {
  return db
    .select({
      id: tradePost.id,
      leadListId: tradePost.leadListId,
      wantListId: tradePost.wantListId,
      leadIsWant: sql<boolean>`${lists.listType} = 'want'`,
      leadOnTrade: tradePost.leadOnTrade,
      wantOnTrade: tradePost.wantOnTrade,
      openToOffers: tradePost.openToOffers,
      leadType: lists.listType,
      matchHave: tradePost.matchHave,
      ratioGive: tradePost.ratioGive,
      ratioGet: tradePost.ratioGet,
    })
    .from(tradePost)
    .innerJoin(lists, eq(lists.id, tradePost.leadListId))
    .where(eq(tradePost.userId, partnerId))
    .orderBy(tradePost.id);
}

/** The partner's want list a `wantList` slug names: discoverable, with an entry, else null. */
export async function resolveWantList(partnerId: string, slug: string | undefined) {
  if (slug === undefined) return null;
  const [row] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(
      and(
        eq(lists.userId, partnerId),
        eq(lists.slug, slug),
        eq(lists.listType, "want"),
        eq(lists.discoverable, true),
        sql`EXISTS (SELECT 1 FROM ${listEntries} WHERE ${listEntries.listId} = ${lists.id})`,
        sql`NOT EXISTS (SELECT 1 FROM ${tradePost} WHERE ${tradePost.wantListId} = ${lists.id})`,
      ),
    );
  return row?.id ?? null;
}

/** The partner's have or sale list on Trade a `post` slug names, else null: a post never refuses. */
export async function resolvePostList(partnerId: string, slug: string | undefined) {
  if (slug === undefined) return null;
  const [row] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(and(eq(lists.userId, partnerId), eq(lists.slug, slug), askableOnTrade));
  return row?.id ?? null;
}

/**
 * The partner's post (`trade_post` row) a `postId` names, with the list that leads it now: as `post`
 * when it is a have or sale list on Trade, as `wantList` when it is a Buy post's want list (the
 * `resolveWantList` predicate). Null for another person's row or any other lead: a post never refuses.
 */
export async function resolvePostRow(partnerId: string, postId: number | undefined) {
  if (postId === undefined) return null;
  const [row] = await db
    .select({
      row: tradePost.id,
      lead: lists.id,
      askable: sql<boolean>`${askableOnTrade}`,
      buy: sql<boolean>`(${lists.listType} = 'want' AND ${lists.discoverable}
        AND EXISTS (SELECT 1 FROM ${listEntries} WHERE ${listEntries.listId} = ${lists.id})
        AND NOT EXISTS (SELECT 1 FROM ${tradePost} paired WHERE paired.want_list_id = ${lists.id}))`,
    })
    .from(tradePost)
    .innerJoin(lists, eq(lists.id, tradePost.leadListId))
    .where(
      and(eq(tradePost.id, postId), eq(tradePost.userId, partnerId), eq(lists.userId, partnerId)),
    );
  if (!row || (!row.askable && !row.buy)) return null;
  return {
    named: { row: row.row, lead: row.lead },
    post: row.askable ? row.lead : null,
    wantList: row.buy ? row.lead : null,
  };
}
