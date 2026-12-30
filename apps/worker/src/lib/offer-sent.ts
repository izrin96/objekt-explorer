import { earlySend, type HeldItem, type SeenTransfer } from "@repo/api/lib/offer-rules";

export type SentItem = HeldItem & { itemId: number; offerId: number; marked: boolean };

/**
 * Of the items that moved, the ones a transfer shows leaving the giver for a stranger. Without one
 * nobody can be named: the giver may have unlinked the profile that still holds the objekt, or the
 * receiver passed on one sent early.
 */
export function leftGiver<I extends HeldItem>(moved: I[], transfers: SeenTransfer[]): I[] {
  return moved.filter((item) => {
    const since = new Date(item.since).getTime();
    const parties = new Set([...item.holders, ...item.receivers]);
    return transfers.some(
      (t) =>
        t.objektId === item.objektId &&
        item.holders.includes(t.from.toLowerCase()) &&
        !parties.has(t.to.toLowerCase()) &&
        new Date(t.timestamp).getTime() >= since,
    );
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
