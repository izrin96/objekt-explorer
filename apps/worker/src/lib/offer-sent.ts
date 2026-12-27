import { earlySend, type HeldItem, type SeenTransfer } from "@repo/api/lib/offer-rules";

export type SentItem = HeldItem & { itemId: number; offerId: number; marked: boolean };

export function stuckOffers(
  items: (HeldItem & { offerId: number })[],
  ownerOf: Map<string, string>,
  transfers: SeenTransfer[],
  untransferable: ReadonlySet<string>,
): Set<number> {
  return new Set(
    items
      .filter(
        (item) =>
          untransferable.has(item.objektId) &&
          earlySend(item, ownerOf.get(item.objektId), transfers) === null,
      )
      .map((item) => item.offerId),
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
