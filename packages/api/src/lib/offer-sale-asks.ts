import type { CollectionAsk, EntryAsk, SalePrices } from "../schemas/offer";
import type { ListEntryRef } from "./offer-rules";

/** A sale entry's price, QYOP flag and its list's currency; null off a sale list with a currency. */
export type SaleEntryAsk = { price: number | null; qyop: boolean; currency: string };

export type PricedEntry = ListEntryRef & { ask: SaleEntryAsk | null };

/** A copy the partner holds at a linked address; `spare` is transferable and not reserved. */
export type HeldCopy = { id: string; slug: string; spare: boolean };

/**
 * The copies `objekts` holds at `owners`, each once (a token read for its entry may also be among
 * a collection's copies), with `spare` as the any item counts it.
 */
export function heldCopies(
  objekts: Iterable<{ id: string; slug: string; owner: string; transferable: boolean }>,
  owners: ReadonlySet<string>,
  reserved: ReadonlySet<string>,
): HeldCopy[] {
  const held = new Map<string, HeldCopy>();
  for (const o of objekts) {
    if (held.has(o.id) || !owners.has(o.owner)) continue;
    held.set(o.id, { id: o.id, slug: o.slug, spare: o.transferable && !reserved.has(o.id) });
  }
  return [...held.values()];
}

const entryAsk = (ask: SaleEntryAsk): EntryAsk => (ask.qyop ? "qyop" : ask.price);

/**
 * Each sale list's asks for the copies the partner holds. `objekts` keys a copy by objekt id on a
 * list that shows serials, its own entry winning over a whole-collection one; `any` folds the
 * spare copies an any ask on that list can take, per collection, so a list that hides serials
 * never ties a price to a copy.
 */
export function saleAsksOf(entries: readonly PricedEntry[], held: readonly HeldCopy[]): SalePrices {
  const heldBySlug = Map.groupBy(held, (copy) => copy.slug);
  const byList = Map.groupBy(
    entries.filter((entry) => entry.ask !== null),
    (entry) => entry.listSlug,
  );
  const prices: SalePrices = {};
  for (const [listSlug, listEntries] of byList) {
    const hideSerial = listEntries[0]!.hideSerial;
    const objekts: Record<string, EntryAsk> = {};
    const any: Record<string, CollectionAsk> = {};
    for (const [slug, slugEntries] of Map.groupBy(listEntries, (entry) => entry.collectionSlug)) {
      const named = new Map<string, SaleEntryAsk>();
      let whole: SaleEntryAsk | undefined;
      for (const entry of slugEntries) {
        if (entry.objektId === null) whole ??= entry.ask!;
        else if (!named.has(entry.objektId)) named.set(entry.objektId, entry.ask!);
      }
      const folded: CollectionAsk = {};
      let spare = 0;
      for (const copy of heldBySlug.get(slug) ?? []) {
        const ask = named.get(copy.id) ?? whole;
        if (!ask) continue;
        if (!hideSerial) objekts[copy.id] = entryAsk(ask);
        // a copy with an ask on this list is in its any-copy scope: named here, or a whole entry
        if (!copy.spare) continue;
        spare++;
        if (ask.qyop) folded.qyop = true;
        else if (ask.price === null) folded.unpriced = true;
        else {
          folded.price = folded.price
            ? {
                min: Math.min(folded.price.min, ask.price),
                max: Math.max(folded.price.max, ask.price),
              }
            : { min: ask.price, max: ask.price };
        }
      }
      if (spare > 0) any[slug] = folded;
    }
    prices[listSlug] = { currency: listEntries[0]!.ask!.currency, objekts, any };
  }
  return prices;
}
