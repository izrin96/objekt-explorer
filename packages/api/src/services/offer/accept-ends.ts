import { db } from "@repo/db";
import { offer, offerItem } from "@repo/db/schema";
import { and, desc, eq } from "drizzle-orm";

import type { AlsoCancelledOffer } from "../../schemas/offer";
import { endedByAccept, offersOf } from "./cancel";
import { partyNames } from "./notes";
import { findOffer } from "./state";

/** The viewer's own offers that accepting `offerId` would cancel, newest first. */
export async function acceptEnds(me: string, offerId: number): Promise<AlsoCancelledOffer[]> {
  // first, or any offer id would tell whether it holds an objekt from one of the caller's offers
  await findOffer(offerId, me);
  const items = await db
    .select({ objektId: offerItem.objektId })
    .from(offerItem)
    .where(eq(offerItem.offerId, offerId));
  const objektIds = items.flatMap((item) => item.objektId ?? []);
  if (objektIds.length === 0) return [];
  const rows = await db
    .select({
      conversationId: offer.conversationId,
      fromUserId: offer.fromUserId,
      toUserId: offer.toUserId,
    })
    .from(offer)
    .where(and(endedByAccept(offerId, objektIds), offersOf(me)))
    .orderBy(desc(offer.createdAt), desc(offer.id));
  if (rows.length === 0) return [];
  const otherOf = (row: (typeof rows)[number]) =>
    row.fromUserId === me ? row.toUserId : row.fromUserId;
  const name = await partyNames(rows.map(otherOf));
  return rows.map((row) => ({
    conversationId: row.conversationId,
    partnerName: name(otherOf(row)).name,
  }));
}
