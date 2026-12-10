type Entry = { abstractAddress: string; baseAddress: string };

export function pendingAddresses(entries: readonly Entry[]): Set<string> {
  const pending = new Set<string>();
  for (const entry of entries) {
    pending.add(entry.abstractAddress.toLowerCase());
    pending.add(entry.baseAddress.toLowerCase());
  }
  return pending;
}

const touches = (pending: ReadonlySet<string>, addresses: readonly string[]) =>
  addresses.some((address) => pending.has(address.toLowerCase()));

type PartyLeg = {
  trade_id: number;
  from_addresses: readonly string[];
  to_addresses: readonly string[];
  from_current: readonly string[];
  to_current: readonly string[];
};

export function heldTrades(pending: ReadonlySet<string>, legs: readonly PartyLeg[]): Set<number> {
  const held = new Set<number>();
  if (pending.size === 0) return held;
  for (const leg of legs) {
    if (
      touches(pending, leg.from_addresses) ||
      touches(pending, leg.to_addresses) ||
      touches(pending, leg.from_current) ||
      touches(pending, leg.to_current)
    ) {
      held.add(leg.trade_id);
    }
  }
  return held;
}

type PartyItem = { offerId: number; holders: readonly string[]; receivers: readonly string[] };

export function heldOffers(pending: ReadonlySet<string>, items: readonly PartyItem[]): Set<number> {
  const held = new Set<number>();
  if (pending.size === 0) return held;
  for (const item of items) {
    if (touches(pending, item.holders) || touches(pending, item.receivers)) held.add(item.offerId);
  }
  return held;
}
