import { formatCurrency } from "@/features/settings/currency-format";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

export type SetTerms = {
  size: number;
  price: number | null;
  asks: number | null;
  /** objekts the set can no longer trade; absent where only whole sets are read */
  missing?: number;
};

export function setLabel(
  { size, price, asks, missing = 0 }: SetTerms,
  currency: string | null,
): string {
  const count = formatCount(size);
  if (missing > 0) {
    return m.list_set_label_missing({ count, missing: formatCount(missing) });
  }
  if (price !== null) {
    return m.list_set_label_price({ count, price: formatCurrency(price, currency ?? "") });
  }
  if (asks !== null) return m.list_set_label_asks({ count, asks: formatCount(asks) });
  return m.list_set_label({ count });
}

export function missingSetsText(count: number): string {
  return count === 1
    ? m.list_set_missing_one()
    : m.list_set_missing_some({ count: formatCount(count) });
}
