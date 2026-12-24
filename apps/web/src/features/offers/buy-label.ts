import { formatCurrency } from "@/features/settings/currency-format";
import { m } from "@/paraglide/messages";

export type SalePrice = { amount: number; currency: string } | null;

export function buyLabel(price: SalePrice | undefined) {
  if (price === undefined) return m.trade_buy_offer();
  if (price === null || price.amount === 0) return m.trade_buy_name_price();
  return m.trade_buy_for({ price: formatCurrency(price.amount, price.currency) });
}
