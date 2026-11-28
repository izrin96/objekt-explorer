type Pin = { id: number; tokenId: number; order: number | null };

/**
 * Every pin of an address with its new order: the requested pins first in request order, then
 * the rest in their current order (top first, ties by newer id). The top pin gets the largest
 * value, as the reads sort. Pins the address no longer holds stay in the list, so one it buys back
 * does not return above the pins the owner just ordered. Returns only the pins whose order changes.
 */
export function renumberPins(allPins: Pin[], requestedTokenIds: number[]) {
  const effective = (p: Pin) => p.order ?? p.id;
  const byTokenId = new Map(allPins.map((p) => [p.tokenId, p]));

  const first = new Set<Pin>();
  for (const tokenId of requestedTokenIds) {
    const pin = byTokenId.get(tokenId);
    if (pin) first.add(pin);
  }
  const rest = allPins
    .filter((p) => !first.has(p))
    .toSorted((a, b) => effective(b) - effective(a) || b.id - a.id);

  const sequence = [...first, ...rest];
  const changes: { id: number; order: number }[] = [];
  sequence.forEach((pin, i) => {
    const order = sequence.length - i;
    if (order !== effective(pin)) changes.push({ id: pin.id, order });
  });
  return changes;
}
