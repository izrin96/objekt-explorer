import type { ValidCustomSort, ValidSortDirection } from "@repo/cosmo/types/common";

export const SORT_DEFAULT_DIR: Record<ValidCustomSort, ValidSortDirection> = {
  date: "desc",
  season: "asc",
  collectionNo: "asc",
  member: "asc",
  serial: "asc",
  duplicate: "desc",
  rare: "asc",
  price: "asc",
  floor: "asc",
  listedAt: "desc",
  supply: "desc",
};

export type SortOption = { sort: ValidCustomSort; dir: ValidSortDirection };

export type SortOptionValue = `${ValidCustomSort}:${ValidSortDirection}`;

export function sortOptionValue({ sort, dir }: SortOption): SortOptionValue {
  return `${sort}:${dir}`;
}

export function parseSortOptionValue(value: SortOptionValue): SortOption {
  const [sort, dir] = value.split(":") as [ValidCustomSort, ValidSortDirection];
  return { sort, dir };
}

export function currentSortOption(
  sorts: readonly ValidCustomSort[],
  sort: ValidCustomSort | undefined,
  dir: ValidSortDirection | undefined,
): SortOption {
  const current = sort ?? sorts[0] ?? "date";
  return { sort: current, dir: dir ?? SORT_DEFAULT_DIR[current] };
}

export function sortMenu(sorts: readonly ValidCustomSort[], current: SortOption): SortOption[] {
  const options = sorts.flatMap((sort): SortOption[] => {
    const dir = SORT_DEFAULT_DIR[sort];
    return [
      { sort, dir },
      { sort, dir: dir === "asc" ? "desc" : "asc" },
    ];
  });
  return sorts.includes(current.sort) ? options : [current, ...options];
}
