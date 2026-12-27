import type { ListObjekt } from "@repo/lib/types/objekt";

import { formatCurrency } from "@/features/settings/currency-format";
import { m } from "@/paraglide/messages";

export type StackAsk = { price?: { min: number; max: number }; qyop?: boolean };

export function stackPriceText(ask: StackAsk, format: (amount: number) => string) {
  if (ask.price) {
    const { min, max } = ask.price;
    return { text: min === max ? format(min) : `${format(min)}–${format(max)}`, muted: false };
  }
  if (ask.qyop) return { text: m.list_manage_objekt_set_price_qyop(), muted: false };
  return { text: m.list_price_none(), muted: true };
}

type EntryPrice = Pick<ListObjekt, "price" | "isQyop">;
type EntryTerms = EntryPrice & Pick<ListObjekt, "note">;

export function entriesAsk(entries: readonly EntryPrice[]): StackAsk {
  const prices = entries.flatMap(({ price, isQyop }) => (isQyop || price === null ? [] : [price]));
  return {
    ...(prices.length > 0 && { price: { min: Math.min(...prices), max: Math.max(...prices) } }),
    ...(entries.some(({ isQyop }) => isQyop) && { qyop: true }),
  };
}

export function askText(ask: StackAsk, currency: string, canPrice: boolean) {
  const shown = stackPriceText(ask, (amount) => formatCurrency(amount, currency));
  return shown.muted && canPrice ? { ...shown, text: m.objekt_set_price() } : shown;
}

export function convertedAskText(
  { price }: StackAsk,
  currency: string,
  formatConverted: (amount: number, from: string) => string | null,
): string | undefined {
  if (!price) return undefined;
  const min = formatConverted(price.min, currency);
  const max = formatConverted(price.max, currency);
  if (min === null || max === null) return undefined;
  return min === max ? min : `${min}–${max}`;
}

const noteOf = ({ note }: Pick<ListObjekt, "note">) => note?.trim() || null;

const termsKey = (entry: EntryTerms) =>
  JSON.stringify([entry.isQyop || entry.price, noteOf(entry)]);

export function sharedNote(entries: readonly Pick<ListObjekt, "note">[]): string | null {
  const notes = new Set(entries.map(noteOf));
  const [note = null] = notes;
  return notes.size === 1 ? note : null;
}

export function entriesDiffer(entries: readonly EntryTerms[]): boolean {
  return new Set(entries.map(termsKey)).size > 1;
}

export type NotedPrice<T> = { note: string | null; entries: T[] };

export function notedPrices<T extends EntryTerms & { entryId: number }>(
  entries: readonly T[],
): NotedPrice<T>[] | null {
  const told = entries
    .filter((entry) => entry.isQyop || entry.price !== null || noteOf(entry) !== null)
    .toSorted((a, b) => a.entryId - b.entryId);
  if (sharedNote(entries) !== null || told.every((entry) => noteOf(entry) === null)) return null;
  return [...Map.groupBy(told, termsKey).values()].map((same) => ({
    note: noteOf(same[0]!),
    entries: same,
  }));
}
