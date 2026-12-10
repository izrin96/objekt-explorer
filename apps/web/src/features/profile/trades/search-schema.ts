import { transferTypeSchema, type TransferType } from "@repo/api/schemas/transfers";
import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback } from "react";
import type * as z from "zod";

import { spinsSearchSchema } from "@/features/activity/spins-search";
import { defaultFilters, filterSearchSchema } from "@/features/filters/search-schema";

const { at: _at, ...resetPatch } = defaultFilters;

export const tradesSearchSchema = filterSearchSchema.extend({
  type: transferTypeSchema.optional().catch(undefined),
  spins: spinsSearchSchema,
});

type TradesSearch = z.infer<typeof tradesSearchSchema>;

export function useTradesType(): TransferType {
  return useSearch({
    from: "/@{$nickname}/trades",
    select: (search) => search.type ?? "all",
  });
}

export function useSetTradesType(): (type: TransferType) => void {
  const navigate = useNavigate();
  return useCallback(
    (type: TransferType) => {
      void navigate({
        from: "/@{$nickname}/trades",
        to: ".",
        replace: true,
        resetScroll: false,
        search: (prev): TradesSearch => ({
          ...prev,
          type: type === "all" ? undefined : type,
        }),
      });
    },
    [navigate],
  );
}

export function useResetTrades(): () => void {
  const navigate = useNavigate();
  return useCallback(() => {
    void navigate({
      from: "/@{$nickname}/trades",
      to: ".",
      replace: true,
      resetScroll: false,
      search: (prev): TradesSearch => ({ ...resetPatch, at: prev.at, spins: prev.spins }),
    });
  }, [navigate]);
}
