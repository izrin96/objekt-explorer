/** Refuses a build when enough others already wait for a place. */
export class ImageCacheBusyError extends Error {
  override name = "ImageCacheBusyError";
}

type Limits = { ttlMs: number; maxEntries: number };

function createStore<V>({ ttlMs, maxEntries }: Limits, now: () => number) {
  const entries = new Map<string, { value: V; expiresAt: number }>();
  return {
    read(key: string): { value: V } | undefined {
      const entry = entries.get(key);
      if (!entry) return undefined;
      entries.delete(key);
      if (entry.expiresAt <= now()) return undefined;
      entries.set(key, entry);
      return entry;
    },
    keep(key: string, value: V) {
      entries.set(key, { value, expiresAt: now() + ttlMs });
      const oldest = entries.keys().next();
      if (entries.size > maxEntries && !oldest.done) entries.delete(oldest.value);
    },
  };
}

function within<V>(ms: number, work: Promise<V>): Promise<V> {
  const { promise: late, reject } = Promise.withResolvers<never>();
  const timer = setTimeout(() => reject(new Error(`image not built in ${ms} ms`)), ms);
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/**
 * An in-process cache of built images. Requests for one key share one build, and at most
 * `concurrency` builds run at once with `maxWaiting` behind them. A null answer, for a key with no
 * image, is kept apart under `missing`, so made-up keys push out no image. Failures are not kept.
 *
 * A request fails after `deadlineMs`, the wait for a place included. Its build keeps its place, since
 * the work goes on; one that never ends gives the place back after `abandonMs`.
 */
export function createImageCache<T>({
  concurrency,
  maxWaiting,
  deadlineMs,
  abandonMs,
  missing,
  now = Date.now,
  ...limits
}: Limits & {
  concurrency: number;
  maxWaiting: number;
  deadlineMs: number;
  abandonMs: number;
  missing: Limits;
  now?: () => number;
}) {
  const images = createStore<T>(limits, now);
  const misses = createStore<null>(missing, now);
  const building = new Map<string, Promise<T | null>>();
  const waiting: (() => void)[] = [];
  let running = 0;

  async function run(key: string, build: () => Promise<T | null>) {
    if (running < concurrency) running += 1;
    else await new Promise<void>((resolve) => waiting.push(resolve));

    const work = build().then((value) => {
      if (value === null) misses.keep(key, null);
      else images.keep(key, value);
      return value;
    });
    const leave = () => {
      building.delete(key);
      const next = waiting.shift();
      if (next) next();
      else running -= 1;
    };
    within(abandonMs, work).then(leave, leave);
    return work;
  }

  return async function read(key: string, build: () => Promise<T | null>): Promise<T | null> {
    const hit = images.read(key) ?? misses.read(key);
    if (hit) return hit.value;
    const shared = building.get(key);
    if (shared) return shared;

    if (running >= concurrency && waiting.length >= maxWaiting)
      throw new ImageCacheBusyError("too many waiting");
    const built = within(deadlineMs, run(key, build));
    building.set(key, built);
    return built;
  };
}
