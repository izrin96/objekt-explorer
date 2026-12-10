import { LOADER_READ_STALE_MS, orpc } from "@/lib/orpc";

export const collectionOverridesOptions = () =>
  orpc.admin.collectionOverrides.queryOptions({ staleTime: LOADER_READ_STALE_MS, retry: false });

export const collectionSuggestionsOptions = () =>
  orpc.admin.collectionSuggestions.queryOptions({ staleTime: LOADER_READ_STALE_MS, retry: false });

export const cosmoMediaSummaryOptions = orpc.admin.cosmoMediaSummary.queryOptions({
  staleTime: 60_000,
  retry: false,
});
