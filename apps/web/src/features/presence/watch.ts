import { PRESENCE_BATCH_LIMIT } from "@repo/api/schemas/presence";

export const PRESENCE_POLL_MS = 30_000;
export const PRESENCE_DEBOUNCE_MS = 300;

export function watch(watched: Map<string, number>, id: string) {
  const count = watched.get(id) ?? 0;
  watched.set(id, count + 1);
  return count === 0;
}

export function unwatch(watched: Map<string, number>, id: string) {
  const count = watched.get(id);
  if (count === undefined) return false;
  if (count > 1) {
    watched.set(id, count - 1);
    return false;
  }
  watched.delete(id);
  return true;
}

export function dueIds(
  watched: ReadonlyMap<string, number>,
  lastChecked: ReadonlyMap<string, number>,
  now: number,
  interval = PRESENCE_POLL_MS,
) {
  return [...watched.keys()].filter((id) => {
    const at = lastChecked.get(id);
    return at === undefined || now - at >= interval;
  });
}

export function chunk<T>(items: T[], size = PRESENCE_BATCH_LIMIT) {
  const chunks: T[][] = [];
  for (let start = 0; start < items.length; start += size) {
    chunks.push(items.slice(start, start + size));
  }
  return chunks;
}

export type PresenceMaps = { online: Record<string, true>; idle: Record<string, true> };

function applyIds(map: Record<string, true>, asked: string[], ids: ReadonlySet<string>) {
  const next: Record<string, true> = { ...map };
  let changed = false;
  for (const id of asked) {
    if (ids.has(id)) {
      if (next[id] !== true) {
        next[id] = true;
        changed = true;
      }
    } else if (id in next) {
      delete next[id];
      changed = true;
    }
  }
  return changed ? next : map;
}

export function applyPresence(
  state: PresenceMaps,
  asked: string[],
  answer: { online: string[]; idle: string[] },
): PresenceMaps {
  const onlineIds = new Set(answer.online);
  const online = applyIds(state.online, asked, onlineIds);
  const idle = applyIds(state.idle, asked, new Set(answer.idle.filter((id) => onlineIds.has(id))));
  return online === state.online && idle === state.idle ? state : { online, idle };
}
