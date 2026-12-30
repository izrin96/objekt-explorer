import { db, type Tx } from "@repo/db";
import { offer, offerItem } from "@repo/db/schema";
import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { canFix, fixGrants } from "../../lib/offer-fix";
import { transferWindowStart } from "../../lib/offer-rules";
import type { OfferCancelReason, OfferStatus } from "../../schemas/offer";
import { fetchObjekts, linkedAddresses } from "./core";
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

export async function cancelledOffer(me: string, offerId: number) {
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
  if (!row || !canFix(row, me)) return null;
  return {
    offerId,
    conversationId: row.conversationId,
    partnerId: row.fromUserId === me ? row.toUserId : row.fromUserId,
    createdAt: row.createdAt,
    endedAt: row.respondedAt ?? undefined,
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
    sent,
    found,
    holdersOf,
  };
}

/** What naming a cancelled offer lets a new one keep, or null, as with no offer named. */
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
