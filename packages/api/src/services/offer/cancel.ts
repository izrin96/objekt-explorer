import { db, type Tx } from "@repo/db";
import { offer, offerItem } from "@repo/db/schema";
import { and, eq, gt, inArray, ne, or, sql } from "drizzle-orm";

import { offerNotes } from "../../lib/offer-notes";
import type { OfferCancelReason } from "../../schemas/offer";
import { partyNames, writeNotes } from "./notes";
import { publishTouched } from "./state";

export const cancelledColumns = {
  id: offer.id,
  conversationId: offer.conversationId,
  fromUserId: offer.fromUserId,
  toUserId: offer.toUserId,
};

/** Open offers matching `where`: what `cancelOpenOffers` would cancel. */
export const openOffersWhere = (where: ReturnType<typeof and>) =>
  and(eq(offer.status, "open"), gt(offer.expiresAt, sql`now()`), where);

/** What accepting `offerId` cancels: every other open offer holding one of its objekts. */
export const endedByAccept = (offerId: number, objektIds: string[]) =>
  openOffersWhere(
    and(
      ne(offer.id, offerId),
      inArray(
        offer.id,
        db
          .select({ id: offerItem.offerId })
          .from(offerItem)
          .where(inArray(offerItem.objektId, objektIds)),
      ),
    ),
  );

/**
 * Cancels every open offer matching `where` with `reason`, notifying both parties of each,
 * inside the caller's transaction; the caller publishes the result after commit.
 */
export async function cancelOpenOffers(
  tx: Tx,
  where: ReturnType<typeof and>,
  reason: OfferCancelReason,
) {
  const cancelled = await tx
    .update(offer)
    .set({ status: "cancelled", cancelReason: reason, respondedAt: sql`now()` })
    .where(openOffersWhere(where))
    .returning(cancelledColumns);
  if (cancelled.length === 0) return { conversations: [], notified: [] };
  const name = await partyNames(
    cancelled.flatMap((o) => [o.fromUserId, o.toUserId]),
    tx,
  );
  const notified = await writeNotes(tx, offerNotes(cancelled, "cancelled", reason, name));
  return {
    conversations: cancelled.map((o) => ({
      conversationId: o.conversationId,
      userIds: [o.fromUserId, o.toUserId],
    })),
    notified,
  };
}

export type CancelResult = Awaited<ReturnType<typeof cancelOpenOffers>>;

export const offersBetween = (a: string, b: string) =>
  or(
    and(eq(offer.fromUserId, a), eq(offer.toUserId, b)),
    and(eq(offer.fromUserId, b), eq(offer.toUserId, a)),
  );

export const offersOf = (userId: string) =>
  or(eq(offer.fromUserId, userId), eq(offer.toUserId, userId));

export async function publishCancelled(result: CancelResult) {
  await publishTouched(result.conversations, result.notified);
}
