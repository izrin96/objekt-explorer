import { normalizeCurrency } from "@repo/lib/currency";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { orpc } from "@/lib/orpc";
import { useSettings } from "@/stores/settings";

import { formatCurrency } from "./currency-format";

const RATES_STALE_TIME = 1000 * 60 * 60;

export type RatesStatus = "ready" | "loading" | "failed";

export function useCurrency() {
  const preferred = useSettings((s) => s.currency);
  const { data: rates, isFetched } = useQuery(
    orpc.market.rates.queryOptions({
      staleTime: RATES_STALE_TIME,
      refetchOnWindowFocus: false,
    }),
  );

  const usdPerUnit = preferred === "USD" ? 1 : rates?.[preferred];
  const currency = usdPerUnit === undefined ? "USD" : preferred;
  const rate = usdPerUnit ?? 1;
  // A refetch after a failure puts the query back to pending, and mounting a field that reads this
  // hook starts one: read from `status`, a placeholder in the field's place would come back forever.
  const status: RatesStatus = rates ? "ready" : isFetched ? "failed" : "loading";

  return useMemo(
    () => ({
      currency,
      rates: status,
      codes: [...new Set(["USD", ...Object.keys(rates ?? {})])].sort(),
      fromUsd: (usd: number) => usd / rate,
      toUsd: (amount: number) => amount * rate,
      format: (amount: number) => formatCurrency(amount, currency),
      formatUsd: (usd: number) => formatCurrency(usd / rate, currency),
      formatConverted: (amount: number, code: string) => {
        const from = normalizeCurrency(code);
        if (from === currency) return null;
        const usdPerFrom = from === "USD" ? 1 : rates?.[from];
        if (usdPerFrom === undefined) return null;
        return formatCurrency((amount * usdPerFrom) / rate, currency);
      },
    }),
    [currency, rate, rates, status],
  );
}
