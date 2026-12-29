import { toCanonicalArtist } from "@repo/api/schemas/common/artist";
import {
  validArtists,
  validCustomSorts,
  validEdition,
  validGroupBy,
  validOnlineTypes,
  validSortDirection,
} from "@repo/cosmo/types/common";
import { OBJEKT_VERSIONS } from "@repo/lib/reprint";
import * as z from "zod";

import { LISTED_WINDOWS } from "./listed-window";

function toList(value: unknown): unknown[] {
  const entries = Array.isArray(value) ? value : [value];
  const items: unknown[] = [];
  for (const entry of entries) {
    for (const part of typeof entry === "string" ? entry.split(",") : [entry]) {
      const item = typeof part === "string" ? part.trim() : part;
      if (item === "" || items.includes(item)) continue;
      items.push(item);
    }
  }
  return items;
}

function list<T extends z.ZodType>(item: T) {
  return z.preprocess(toList, z.array(item).min(1)).optional().catch(undefined);
}

export function flag() {
  return z
    .preprocess((value) => (typeof value === "string" ? value === "true" : value), z.boolean())
    .optional()
    .catch(undefined);
}

function num() {
  return z
    .preprocess((value) => (typeof value === "string" ? Number(value) : value), z.number().finite())
    .optional()
    .catch(undefined);
}

function text() {
  return z.string().min(1).optional().catch(undefined);
}

const artistValue = z.string().transform(toCanonicalArtist).pipe(z.enum(validArtists));

const editionValue = z.preprocess(
  (value) => (typeof value === "string" ? Number(value) : value),
  z.literal(validEdition),
);

export const filterSearchSchema = z.object({
  member: list(z.string()),
  artist: list(artistValue),
  season: list(z.string()),
  class: list(z.string()),
  collection: list(z.string()),
  on_offline: list(z.enum(validOnlineTypes)),
  edition: list(editionValue),
  search: text(),
  color: text(),
  colorSensitivity: num(),
  transferable: flag(),
  version: z.enum(OBJEKT_VERSIONS).optional().catch(undefined),
  grouped: flag(),
  hidePin: flag(),
  locked: flag(),
  priced: flag(),
  unowned: flag(),
  missing: flag(),
  floor_min: num(),
  floor_max: num(),
  listed: z.enum(LISTED_WINDOWS).optional().catch(undefined),
  sort: z.enum(validCustomSorts).optional().catch(undefined),
  sort_dir: z.enum(validSortDirection).optional().catch(undefined),
  group_by: z.enum(validGroupBy).optional().catch(undefined),
  group_dir: z.enum(validSortDirection).optional().catch(undefined),
  at: z
    .string()
    .refine((value) => !Number.isNaN(new Date(value).getTime()))
    .optional()
    .catch(undefined),
});

export type FilterSearch = z.infer<typeof filterSearchSchema>;

type FilterKey = keyof FilterSearch;

const FILTER_KEYS = Object.keys(filterSearchSchema.shape) as FilterKey[];

export function pickFilters(search: Record<string, unknown>): FilterSearch {
  const filters: Record<string, unknown> = {};
  for (const key of FILTER_KEYS) {
    if (search[key] !== undefined) filters[key] = search[key];
  }
  return filters as FilterSearch;
}

export const defaultFilters: FilterSearch = Object.fromEntries(
  FILTER_KEYS.map((key) => [key, undefined]),
) as FilterSearch;

export const DEFAULT_SORT = "date";
export const DEFAULT_COLOR_SENSITIVITY = 7;
export const COLOR_SENSITIVITY_RANGE = { min: 1, max: 20 } as const;

export function isFiltering(filters: FilterSearch): boolean {
  return FILTER_KEYS.some((key) => filters[key] !== undefined);
}

export function canReset(filters: FilterSearch): boolean {
  return FILTER_KEYS.some((key) => key !== "at" && filters[key] !== undefined);
}
