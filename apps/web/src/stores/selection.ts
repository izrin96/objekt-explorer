import { useLocation } from "@tanstack/react-router";
import { useEffect } from "react";
import { create } from "zustand";

export type SelectionOrder = readonly (readonly string[])[];

type SelectionState = {
  ids: ReadonlySet<string>;
  mode: boolean;
  anchor: string | null;
  toggle: (...ids: string[]) => void;
  selectRange: (order: SelectionOrder, id: string) => void;
  selectAll: (ids: string[]) => void;
  enter: () => void;
  drop: (ids: readonly string[]) => void;
  clear: () => void;
};

export function allTicked(ticked: ReadonlySet<string>, ids: readonly string[]): boolean {
  return ids.every((id) => ticked.has(id));
}

export function withTicks(
  ticked: ReadonlySet<string>,
  ids: readonly string[],
  on: boolean,
): Set<string> {
  const next = new Set(ticked);
  for (const id of ids) {
    if (on) next.add(id);
    else next.delete(id);
  }
  return next;
}

export function rangeTicks(
  { ids, anchor }: { ids: ReadonlySet<string>; anchor: string | null },
  order: SelectionOrder,
  id: string,
): Set<string> {
  const to = order.findIndex((card) => card.includes(id));
  const from = anchor === null ? -1 : order.findIndex((card) => card.includes(anchor));
  const card = order[to] ?? [id];
  const range =
    from === -1 || to === -1
      ? card
      : order.slice(Math.min(from, to), Math.max(from, to) + 1).flat();
  return withTicks(ids, range, !allTicked(ids, card));
}

export const useSelection = create<SelectionState>((set) => ({
  ids: new Set(),
  mode: false,
  anchor: null,
  toggle: (...ids) =>
    set((state) => ({
      ids: withTicks(state.ids, ids, !allTicked(state.ids, ids)),
      anchor: ids[0] ?? null,
    })),
  selectRange: (order, id) => set((state) => ({ ids: rangeTicks(state, order, id), anchor: id })),
  selectAll: (ids) => set({ ids: new Set(ids), anchor: null }),
  enter: () => set({ mode: true }),
  drop: (ids) =>
    set((state) => {
      const gone = new Set(ids);
      const anchor = state.anchor !== null && gone.has(state.anchor) ? null : state.anchor;
      return { ids: new Set([...state.ids].filter((id) => !gone.has(id))), anchor };
    }),
  clear: () => set({ ids: new Set(), mode: false, anchor: null }),
}));

export const selectIsSelecting = (state: SelectionState): boolean =>
  state.mode || state.ids.size > 0;

export function useClearSelectionOnNavigate(): void {
  const pathname = useLocation({ select: (state) => state.pathname });

  useEffect(() => {
    const { clear } = useSelection.getState();
    clear();
    return clear;
  }, [pathname]);
}
