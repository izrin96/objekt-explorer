import { create } from "zustand";

export const useFilterResets = create<{ count: number }>(() => ({ count: 0 }));

export const noteFilterReset = () =>
  useFilterResets.setState((state) => ({ count: state.count + 1 }));
