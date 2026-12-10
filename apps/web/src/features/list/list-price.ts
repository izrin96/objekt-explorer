import type { ListObjekt } from "@repo/lib/types/objekt";

import { formatCurrency } from "@/features/settings/currency-format";
import { m } from "@/paraglide/messages";

export function formatPrice(currency: string, objekt: ListObjekt, canPrice: boolean): string {
  if (objekt.isQyop) return m.list_manage_objekt_set_price_qyop();
  if (objekt.price === null) return canPrice ? m.objekt_set_price() : m.list_price_none();
  return formatCurrency(objekt.price, currency);
}

export function formatConvertedPrice(
  currency: string,
  objekt: ListObjekt,
  formatConverted: (amount: number, from: string) => string | null,
): string | undefined {
  if (objekt.isQyop || objekt.price === null) return undefined;
  return formatConverted(objekt.price, currency) ?? undefined;
}

export type StackAsk = { price?: { min: number; max: number }; qyop?: boolean };

export function stackPriceText(ask: StackAsk, format: (amount: number) => string) {
  if (ask.price) {
    const { min, max } = ask.price;
    return { text: min === max ? format(min) : `${format(min)}–${format(max)}`, muted: false };
  }
  if (ask.qyop) return { text: m.list_manage_objekt_set_price_qyop(), muted: false };
  return { text: m.list_price_none(), muted: true };
}
