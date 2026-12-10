import { create } from "zustand";

import { type PresenceMaps, unwatch, watch } from "@/features/presence/watch";

export const usePresence = create<PresenceMaps>(() => ({ online: {}, idle: {} }));

export const watchedIds = new Map<string, number>();
export const lastChecked = new Map<string, number>();

let generation = 0;
export const presenceGeneration = () => generation;

type Poller = { newlyWatched: () => void; checkAll: () => void };
let poller: Poller | null = null;

export function attachPoller(next: Poller) {
  poller = next;
  return () => {
    if (poller === next) poller = null;
  };
}

export function watchPresence(userId: string) {
  if (watch(watchedIds, userId)) poller?.newlyWatched();
}

export function unwatchPresence(userId: string) {
  if (!unwatch(watchedIds, userId)) return;
  lastChecked.delete(userId);
  usePresence.setState((state) => {
    if (!(userId in state.online) && !(userId in state.idle)) return state;
    const { [userId]: _, ...online } = state.online;
    const { [userId]: __, ...idle } = state.idle;
    return { online, idle };
  });
}

export function resetPresence() {
  generation += 1;
  lastChecked.clear();
  usePresence.setState({ online: {}, idle: {} });
}
