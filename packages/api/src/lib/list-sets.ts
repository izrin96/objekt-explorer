export type SetRow = {
  id: number;
  listId: number;
  size: number;
  price: number | null;
  asks: number | null;
};

export type SetState = SetRow & { left: number; missing: number };

export function settleSets<E extends { setId: number | null }>(
  rows: readonly SetRow[],
  entries: readonly E[],
  tradeable: (entry: E) => boolean,
): Map<number, SetState> {
  const left = new Map<number, number>();
  for (const entry of entries) {
    if (entry.setId === null || !tradeable(entry)) continue;
    left.set(entry.setId, (left.get(entry.setId) ?? 0) + 1);
  }
  return new Map(
    rows.map((row) => {
      const here = left.get(row.id) ?? 0;
      return [row.id, { ...row, left: here, missing: row.size - here }];
    }),
  );
}

export const isWhole = (set: SetState) => set.missing === 0;

export const needsFix = (set: SetState) => set.missing > 0 && set.left > 0;
