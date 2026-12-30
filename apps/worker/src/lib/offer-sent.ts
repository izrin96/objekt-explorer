import type { OfferRef } from "@repo/api/lib/offer-notes";
import { earlySend, type HeldItem, type SeenTransfer } from "@repo/api/lib/offer-rules";

export type SentItem = HeldItem & { itemId: number; offerId: number; marked: boolean };

export type LinkEvent = {
  address: string;
  userId: string;
  event: "linked" | "unlinked";
  at: string;
};

/**
 * For an address that is not the user's now. The next event decides, not the last one before: a
 * profile whose address moved has no link event at its new address.
 */
function wasLinked(address: string, userId: string, time: number, events: LinkEvent[]) {
  const [next] = events
    .filter(
      (e) =>
        e.userId === userId &&
        e.address.toLowerCase() === address &&
        new Date(e.at).getTime() >= time,
    )
    .toSorted((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  return next?.event === "unlinked";
}

/**
 * Of the items that moved, the ones a transfer shows leaving the giver for a stranger. Without one
 * nobody can be named: the giver may have unlinked the profile that still holds the objekt, or the
 * receiver passed on one sent early, or unlinked the profile it was sent to.
 */
export function leftGiver<
  I extends HeldItem & { offer: Pick<OfferRef, "fromUserId" | "toUserId"> },
>(moved: I[], transfers: SeenTransfer[], events: LinkEvent[]): I[] {
  return moved.filter((item) => {
    const since = new Date(item.since).getTime();
    const parties = new Set([...item.holders, ...item.receivers]);
    const users = [item.offer.fromUserId, item.offer.toUserId];
    return transfers.some((t) => {
      const to = t.to.toLowerCase();
      const time = new Date(t.timestamp).getTime();
      return (
        t.objektId === item.objektId &&
        item.holders.includes(t.from.toLowerCase()) &&
        time >= since &&
        !parties.has(to) &&
        !users.some((userId) => wasLinked(to, userId, time, events))
      );
    });
  });
}

export function stuckItems<I extends HeldItem>(
  items: I[],
  ownerOf: Map<string, string>,
  transfers: SeenTransfer[],
  untransferable: ReadonlySet<string>,
): I[] {
  return items.filter(
    (item) =>
      untransferable.has(item.objektId) &&
      earlySend(item, ownerOf.get(item.objektId), transfers) === null,
  );
}

export function sentChanges(
  items: SentItem[],
  ownerOf: Map<string, string>,
  transfers: SeenTransfer[],
  cancelling: Set<number>,
) {
  const mark: { itemId: number; offerId: number; at: string }[] = [];
  const clear: { itemId: number; offerId: number }[] = [];
  for (const item of items) {
    if (cancelling.has(item.offerId)) continue;
    const send = earlySend(item, ownerOf.get(item.objektId), transfers);
    if (send !== null && !item.marked) {
      mark.push({ itemId: item.itemId, offerId: item.offerId, at: send.timestamp });
    } else if (send === null && item.marked) {
      clear.push({ itemId: item.itemId, offerId: item.offerId });
    }
  }
  return { mark, clear };
}
