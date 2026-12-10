import { ORPCError } from "@orpc/client";
import { MAX_USER_SEARCH_LENGTH } from "@repo/api/schemas/user";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import { orpc } from "@/lib/orpc";
import { refusalText } from "@/lib/refusal";

const DEBOUNCE_MS = 350;

export function useUserSearch(initialQuery = "") {
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const debounce = useDebouncedCallback(setDebouncedQuery, DEBOUNCE_MS);
  const trimmed = debouncedQuery.trim();

  const { data, error, isFetching } = useQuery(
    orpc.user.search.queryOptions({
      input: { query: trimmed },
      select: (res) => res.results,
      enabled: trimmed.length > 0 && trimmed.length <= MAX_USER_SEARCH_LENGTH,
      retry: false,
    }),
  );

  const serverError = error instanceof ORPCError ? refusalText(error) : null;

  const searching = query.trim() !== "" && (query.trim() !== trimmed || isFetching);

  return {
    query,
    trimmed,
    results: data,
    serverError,
    searching,
    setQuery: (next: string) => {
      setQuery(next);
      debounce(next);
    },
    reset: () => {
      setQuery("");
      setDebouncedQuery("");
    },
  };
}
