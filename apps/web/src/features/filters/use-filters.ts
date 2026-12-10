import { useNavigate, useSearch } from "@tanstack/react-router";
import { useCallback, useMemo } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { noteFilterReset } from "@/stores/filter-resets";

import type { FacetPatch } from "./facet-keys";
import {
  defaultFilters,
  filterSearchSchema,
  type FilterSearch,
  pickFilters,
} from "./search-schema";

export type FilterPatch = Partial<FilterSearch>;

const { at: _at, ...resetPatch } = defaultFilters;

export function useFilters(): FilterSearch;
export function useFilters<T>(select: (filters: FilterSearch) => T): T;
export function useFilters<T>(select?: (filters: FilterSearch) => T): FilterSearch | T {
  return useSearch({
    strict: false,
    structuralSharing: true,
    select: (search) => {
      const filters = pickFilters(search);
      return (select ? select(filters) : filters) as FilterSearch;
    },
  }) as FilterSearch | T;
}

export function useCanonicalFilters(): FilterSearch {
  return useCanonical(useFilters());
}

export function useValidatedCanonicalFilters(): FilterSearch {
  const raw = useFilters();
  return useCanonical(useMemo(() => filterSearchSchema.parse(raw), [raw]));
}

function useCanonical(filters: FilterSearch): FilterSearch {
  const { getMember } = useCosmoArtist();

  return useMemo(() => {
    if (filters.member === undefined) return filters;
    return { ...filters, member: filters.member.map((name) => getMember(name)?.name ?? name) };
  }, [filters, getMember]);
}

function withoutEmpty(search: FilterSearch): FilterSearch {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(search)) {
    if (value === undefined || value === null) continue;
    if (Array.isArray(value) && value.length === 0) continue;
    if (value === "") continue;
    result[key] = value;
  }
  return result as FilterSearch;
}

export function useSetFilters(): (patch: FilterPatch) => void {
  const navigate = useNavigate();

  return useCallback(
    (patch: FilterPatch) => {
      void navigate({
        to: ".",
        replace: true,
        resetScroll: false,
        search: (prev: FilterSearch): FilterSearch => withoutEmpty({ ...prev, ...patch }),
      });
    },
    [navigate],
  );
}

export function useSetFacet(): (patch: FacetPatch) => void {
  const setFilters = useSetFilters();
  return useCallback(
    (patch: FacetPatch) =>
      setFilters(
        Object.fromEntries(
          Object.entries(patch).map(([key, value]) => [key, value.length > 0 ? value : undefined]),
        ),
      ),
    [setFilters],
  );
}

export function useResetFilters(): () => void {
  const setFilters = useSetFilters();
  return useCallback(() => {
    noteFilterReset();
    setFilters(resetPatch);
  }, [setFilters]);
}
