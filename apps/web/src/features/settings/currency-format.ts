import { normalizeCurrency } from "@repo/lib/currency";

import { intlCached } from "@/lib/intl-cache";
import { formatCount } from "@/lib/number";
import { getLocale } from "@/paraglide/runtime";

const currencyFormats = new Map<string, Intl.NumberFormat>();

export function formatCurrency(amount: number, code: string): string {
  const currency = normalizeCurrency(code);
  const locale = getLocale();
  const key = `${locale}|${currency}`;
  try {
    let formatter = currencyFormats.get(key);
    if (formatter === undefined) {
      formatter = new Intl.NumberFormat(locale, { style: "currency", currency });
      currencyFormats.set(key, formatter);
    }
    return formatter.format(amount);
  } catch {
    return `${formatCount(amount)} ${currency}`;
  }
}

export function currencyDigits(code: string): number {
  try {
    return (
      new Intl.NumberFormat("en", {
        style: "currency",
        currency: normalizeCurrency(code),
      }).resolvedOptions().maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}

const currencyNames = new Map<string, Intl.DisplayNames>();

export function currencyName(code: string): string {
  try {
    const locale = getLocale();
    const names = intlCached(
      currencyNames,
      locale,
      () => new Intl.DisplayNames(locale, { type: "currency" }),
    );
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}
