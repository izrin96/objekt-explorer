import { useEffect } from "react";

import { client } from "@/lib/orpc";
import {
  attachPoller,
  lastChecked,
  presenceGeneration,
  resetPresence,
  usePresence,
  watchedIds,
} from "@/stores/presence";

import { applyPresence, chunk, dueIds, PRESENCE_DEBOUNCE_MS, PRESENCE_POLL_MS } from "./watch";

const visible = () => document.visibilityState === "visible";

async function check(userIds: string[]) {
  const generation = presenceGeneration();
  try {
    const { online, idle } = await client.presence.online({ userIds });
    if (generation !== presenceGeneration()) return;
    const now = Date.now();
    for (const id of userIds) lastChecked.set(id, now);
    usePresence.setState((state) => applyPresence(state, userIds, { online, idle: idle ?? [] }));
  } catch {}
}

function checkIds(ids: string[]) {
  for (const userIds of chunk(ids)) void check(userIds);
}

export function usePresencePoller() {
  useEffect(() => {
    let debounce: ReturnType<typeof setTimeout> | undefined;

    const checkAll = () => {
      if (visible()) checkIds([...watchedIds.keys()]);
    };
    const newlyWatched = () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        if (visible()) checkIds(dueIds(watchedIds, lastChecked, Date.now()));
      }, PRESENCE_DEBOUNCE_MS);
    };
    const onVisibility = () => {
      if (visible()) checkAll();
    };

    const detach = attachPoller({ newlyWatched, checkAll });
    const tick = setInterval(checkAll, PRESENCE_POLL_MS);
    document.addEventListener("visibilitychange", onVisibility);
    newlyWatched();

    return () => {
      detach();
      clearTimeout(debounce);
      clearInterval(tick);
      document.removeEventListener("visibilitychange", onVisibility);
      resetPresence();
    };
  }, []);
}
