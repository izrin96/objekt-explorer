export type SetRow = {
  id: number;
  listId: number;
  size: number;
  price: number | null;
  asks: number | null;
};

export type SetState = SetRow & { left: number; missing: number; gone: ReadonlySet<number> };

export function settleSets<E extends { id: number; setId: number | null }>(
  rows: readonly SetRow[],
  entries: readonly E[],
  tradeable: (entry: E) => boolean,
): Map<number, SetState> {
  const members = Map.groupBy(entries, (entry) => entry.setId);
  return new Map(
    rows.map((row) => {
      const here = members.get(row.id) ?? [];
      const gone = new Set(here.filter((entry) => !tradeable(entry)).map((entry) => entry.id));
      const left = here.length - gone.size;
      return [row.id, { ...row, left, missing: row.size - left, gone }];
    }),
  );
}

export const isWhole = (set: SetState) => set.missing === 0;

export const needsFix = (set: SetState) => set.missing > 0 && set.left > 0;
