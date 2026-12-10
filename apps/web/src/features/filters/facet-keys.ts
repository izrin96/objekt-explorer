import type { ComponentType } from "react";

import type { FilterSearch } from "./search-schema";

export const FACET_KEYS = [
  "artist",
  "member",
  "season",
  "class",
  "collection",
  "on_offline",
] as const;

export type FacetKey = (typeof FACET_KEYS)[number];

export type FacetValues = Record<FacetKey, string[]>;

export type FacetPatch = Partial<FacetValues>;

export const facetValues = (filters: Pick<FilterSearch, FacetKey>): FacetValues => ({
  artist: filters.artist ?? [],
  member: filters.member ?? [],
  season: filters.season ?? [],
  class: filters.class ?? [],
  collection: filters.collection ?? [],
  on_offline: filters.on_offline ?? [],
});

export const QUICK_FACET_KEYS: readonly FacetKey[] = ["artist", "member", "season", "class"];

export type FacetSurface = "inline" | "stacked";

export type ExtraFacet = {
  key: string;
  active: boolean;
  quick?: boolean;
  Control: ComponentType<{ className?: string }>;
};

export const NO_EXTRAS: readonly ExtraFacet[] = [];
