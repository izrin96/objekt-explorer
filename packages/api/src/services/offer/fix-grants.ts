import { ORPCError } from "@orpc/server";
import { db, type Tx } from "@repo/db";
import { offer, offerItem } from "@repo/db/schema";
import { and, desc, eq, inArray, lte, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { fixGrants, fixStanding, neededGrant, partnerAnswered } from "../../lib/offer-fix";
import { transferWindowStart } from "../../lib/offer-rules";
import {
  type CreateOfferInput,
  OFFER_REFUSALS,
  type OfferCancelReason,
  type OfferStatus,
} from "../../schemas/offer";
import { fetchObjekts, linkedAddresses, refuseOffer } from "./core";
import { sentWhileOpen } from "./items";

const giverId = sql<string>`CASE WHEN ${offerItem.side} = 'give' THEN ${offer.fromUserId} ELSE ${offer.toUserId} END`;

export async function newestOfferId(tx: Tx, conversationId: number) {
  const [newest] = await tx
    .select({ id: offer.id })
    .from(offer)
    .where(eq(offer.conversationId, conversationId))
    .orderBy(desc(offer.id))
    .limit(1);
  return newest?.id ?? null;
}

const EXCHANGE_LIMIT = 20;

const exchangeUpTo = (conversationId: number, offerId: number) =>
  db
    .select({
      fromUserId: offer.fromUserId,
      parentId: offer.parentId,
      status: sql<OfferStatus>`${offer.status}`,
      cancelReason: sql<OfferCancelReason | null>`${offer.cancelReason}`,
    })
    .from(offer)
    .where(and(eq(offer.conversationId, conversationId), lte(offer.id, offerId)))
    .orderBy(desc(offer.id))
    .limit(EXCHANGE_LIMIT);

export async function cancelledOffer(
  me: string,
  offerId: number,
  standing: "fixable" | "superseded" = "fixable",
) {
  const newer = alias(offer, "newer");
  const rows = await db
    .select({
      conversationId: offer.conversationId,
      fromUserId: offer.fromUserId,
      toUserId: offer.toUserId,
      status: sql<OfferStatus>`${offer.status}`,
      cancelReason: sql<OfferCancelReason | null>`${offer.cancelReason}`,
      createdAt: offer.createdAt,
      respondedAt: offer.respondedAt,
      receiveAddress: offer.receiveAddress,
      newest: sql<boolean>`NOT EXISTS (
        SELECT 1 FROM ${offer} ${newer}
        WHERE ${newer.conversationId} = ${offer.conversationId} AND ${newer.id} > ${offer.id})`,
      objektId: offerItem.objektId,
      collectionSlug: offerItem.collectionSlug,
      sentAt: offerItem.sentAt,
      giverId,
    })
    .from(offer)
    .innerJoin(offerItem, eq(offerItem.offerId, offer.id))
    .where(eq(offer.id, offerId))
    .orderBy(offerItem.id);
  const [row] = rows;
  if (!row || fixStanding(row, me) !== standing) return null;
  return {
    offerId,
    conversationId: row.conversationId,
    partnerId: row.fromUserId === me ? row.toUserId : row.fromUserId,
    createdAt: row.createdAt,
    endedAt: row.respondedAt ?? undefined,
    // the partner's own choice is not the reader's to see
    receiveAddress: row.fromUserId === me ? row.receiveAddress : null,
    meetsRatio: !partnerAnswered(await exchangeUpTo(row.conversationId, offerId), me),
    items: rows,
  };
}

type Cancelled = NonNullable<Awaited<ReturnType<typeof cancelledOffer>>>;

export async function grantsOf(me: string, cancelled: Cancelled) {
  const { conversationId, partnerId, items } = cancelled;
  const theirs = items.flatMap((item) => (item.giverId === partnerId ? (item.objektId ?? []) : []));
  const [partnerOffers, addresses, found] = await Promise.all([
    db
      .select({
        offerId: offer.id,
        objektId: offerItem.objektId,
        collectionSlug: offerItem.collectionSlug,
        giverId,
      })
      .from(offer)
      .innerJoin(offerItem, eq(offerItem.offerId, offer.id))
      .where(
        and(
          eq(offer.conversationId, conversationId),
          eq(offer.fromUserId, partnerId),
          or(
            eq(offerItem.side, "get"),
            theirs.length > 0 ? inArray(offerItem.objektId, theirs) : undefined,
          ),
        ),
      ),
    linkedAddresses([me, partnerId]),
    fetchObjekts(items.flatMap((item) => item.objektId ?? [])),
  ]);
  const holdersOf = (userId: string) => addresses.get(userId) ?? new Set<string>();
  const sent = await sentWhileOpen(
    items.map((item) => ({
      side: item.giverId === me ? ("give" as const) : ("get" as const),
      collectionSlug: item.collectionSlug,
      objektId: item.objektId,
    })),
    found,
    {
      holders: (side) => holdersOf(side === "give" ? me : partnerId),
      sent: {
        windowStarts: new Map(
          items.flatMap((item) =>
            item.objektId === null ? [] : [[item.objektId, transferWindowStart(item, cancelled)]],
          ),
        ),
        until: cancelled.endedAt,
        receivers: (side) => holdersOf(side === "give" ? partnerId : me),
      },
    },
  );
  return {
    ...fixGrants({ viewerId: me, items, partnerOffers, sent }),
    partnerOffered: partnerOffers.length > 0,
    sent,
    found,
    holdersOf,
  };
}

export async function fixAtSend(
  me: string,
  conversationId: number | null,
  offerId: number | undefined,
) {
  if (offerId === undefined) return null;
  const cancelled = await cancelledOffer(me, offerId);
  if (!cancelled || cancelled.conversationId !== conversationId) return null;
  const { kept, asked } = await grantsOf(me, cancelled);
  return { ...cancelled, kept: { offerId, objekts: kept }, asked };
}

/** A retry after a lost answer finds its own first send as the newer offer, and loses its grants. */
export async function refuseSuperseded(me: string, input: CreateOfferInput, error: unknown) {
  if (input.fixes === undefined || !(error instanceof ORPCError)) return;
  const reason = OFFER_REFUSALS.find((refusal) => refusal === error.data?.reason);
  if (reason === undefined) return;
  const cancelled = await cancelledOffer(me, input.fixes, "superseded");
  if (!cancelled || cancelled.conversationId !== input.conversationId) return;
  const refused = { reason, objektIds: (error.data.objektIds as string[] | undefined) ?? [] };
  const grants = { ...(await grantsOf(me, cancelled)), meetsRatio: cancelled.meetsRatio };
  if (neededGrant(refused, input, grants)) refuseOffer("offer_changed");
}
