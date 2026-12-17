export type Running = { label: string; startedAt: number };

const SHOWN = 5;

export type Sched = { runMs: number; waitMs: number };

export type SchedSample = { runNs: number; waitNs: number };

/** The first two fields of a `/proc/.../schedstat` line: ns on a CPU, then ns waiting on a run queue. */
export function parseSchedstat(text: string): SchedSample | null {
  const [run, wait] = text.split(" ");
  const runNs = Number(run);
  const waitNs = Number(wait);
  if (!run || !wait || !Number.isFinite(runNs) || !Number.isFinite(waitNs)) return null;
  return { runNs, waitNs };
}

export function schedBetween(before: SchedSample, after: SchedSample): Sched {
  return {
    runMs: (after.runNs - before.runNs) / 1e6,
    waitMs: (after.waitNs - before.waitNs) / 1e6,
  };
}

export const WORK_MS = 50;

/** Off the CPU for another reason (sync I/O, a lock, a page fault) shows near-zero run and wait, so it is not starved. */
export function isStarved(sched: Sched | undefined, blockedMs: number): boolean {
  return sched !== undefined && sched.runMs < WORK_MS && sched.waitMs >= blockedMs / 2;
}

export function offCpuMs(blockedMs: number, sched: Sched): number {
  return Math.max(0, blockedMs - sched.runMs - sched.waitMs);
}

/** Past `SHOWN` the oldest is kept apart: it is sometimes the render that resumed after an await and did the work. */
export function inFlightList(running: Iterable<Running>, now: number): string {
  const sorted = [...running].toSorted((a, b) => b.startedAt - a.startedAt);
  if (sorted.length === 0) return "no request in flight";
  const show = (item: Running) => `${item.label} (${String(Math.round(now - item.startedAt))} ms)`;
  if (sorted.length <= SHOWN) return sorted.map(show).join(", ");
  const newest = sorted.slice(0, SHOWN - 1).map(show);
  const hidden = sorted.length - SHOWN;
  const oldest = sorted.at(-1);
  return `${newest.join(", ")}, and ${String(hidden)} more, oldest: ${oldest ? show(oldest) : ""}`;
}

/** The request that held the thread may be an older one resuming after an await, which no list of start times can tell apart. */
export function stallReport(
  blockedMs: number,
  running: Iterable<Running>,
  now: number,
  sched?: Sched,
): string {
  const split = sched
    ? ` (ran ${String(Math.round(sched.runMs))} ms, waited ${String(Math.round(sched.waitMs))} ms for a CPU, off CPU ${String(Math.round(offCpuMs(blockedMs, sched)))} ms)`
    : "";
  return `[loop] blocked ${String(Math.round(blockedMs))} ms${split}; in flight, newest first: ${inFlightList(running, now)}`;
}

export type Starved = { count: number; totalMs: number; worstMs: number; worstInFlight: string };

export const NO_STARVED: Starved = { count: 0, totalMs: 0, worstMs: 0, worstInFlight: "" };

export function addStarved(starved: Starved, blockedMs: number, inFlight: string): Starved {
  const worst = blockedMs > starved.worstMs;
  return {
    count: starved.count + 1,
    totalMs: starved.totalMs + blockedMs,
    worstMs: worst ? blockedMs : starved.worstMs,
    worstInFlight: worst ? inFlight : starved.worstInFlight,
  };
}

export function starvedReport(starved: Starved, windowMs: number): string {
  return `[loop] ${String(starved.count)} ${starved.count === 1 ? "stall" : "stalls"} waiting for a CPU in the last ${String(Math.round(windowMs / 1000))} s, ${String(Math.round(starved.totalMs))} ms in total, worst ${String(Math.round(starved.worstMs))} ms; in flight at the worst, newest first: ${starved.worstInFlight}`;
}

const ADDRESS = /^0x[0-9a-f]{40}$/i;

// a Better Auth path can carry a secret (`/api/auth/reset-password/<token>`), so only its endpoint is kept
const AUTH_PREFIX = "/api/auth/";

/**
 * A request's method and path as logs show it: profile and address segments collapsed, so a route
 * counts as one and names no one, and an auth path cut after its endpoint.
 */
export function routeKey(method: string, pathname: string): string {
  if (pathname.startsWith(AUTH_PREFIX)) {
    const [endpoint, ...rest] = pathname.slice(AUTH_PREFIX.length).split("/");
    return `${method} ${AUTH_PREFIX}${endpoint ?? ""}${rest.length > 0 ? "/…" : ""}`;
  }
  const path = pathname
    .split("/")
    .map((segment) => {
      if (ADDRESS.test(segment)) return ":address";
      if (segment.startsWith("@")) return "@:handle";
      return segment;
    })
    .join("/");
  return `${method} ${path}`;
}

/**
 * One log line for a window the process spent mostly on the CPU: many short tasks starve the loop
 * as surely as one long one, but no single block shows it.
 */
export function busyReport(cpuShare: number, windowMs: number, routes: Map<string, number>) {
  const top = [...routes]
    .toSorted((a, b) => b[1] - a[1])
    .slice(0, SHOWN)
    .map(([route, count]) => `${String(count)}× ${route}`);
  const list = top.length > 0 ? top.join(", ") : "none";
  return `[loop] CPU ${String(Math.round(cpuShare * 100))}% over the last ${String(Math.round(windowMs / 1000))} s; requests: ${list}`;
}
