export const CURRENCY_ALIASES: Record<string, string> = {
  NTD: "TWD",
  NTW: "TWD",
  TPE: "TWD",
  RMB: "CNY",
  WON: "KRW",
  JPN: "JPY",
  YEN: "JPY",
};

export function normalizeCurrency(code: string): string {
  const upper = code.toUpperCase();
  return CURRENCY_ALIASES[upper] ?? upper;
}

const digitsByCode = new Map<string, number>();

export function currencyDigits(code: string): number {
  const currency = normalizeCurrency(code);
  let digits = digitsByCode.get(currency);
  if (digits === undefined) {
    digits = readDigits(currency);
    digitsByCode.set(currency, digits);
  }
  return digits;
}

function readDigits(currency: string): number {
  try {
    return (
      new Intl.NumberFormat("en", { style: "currency", currency }).resolvedOptions()
        .maximumFractionDigits ?? 2
    );
  } catch {
    return 2;
  }
}
