import { closeSync, openSync, readSync } from "node:fs";

import { log } from "./config";
import {
  addStarved,
  busyReport,
  inFlightList,
  isStarved,
  NO_STARVED,
  parseSchedstat,
  routeKey,
  type Running,
  type SchedSample,
  schedBetween,
  stallReport,
  starvedReport,
} from "./stall-report";

const TICK_MS = 50;
const STALL_MS = 100;
const BUSY_WINDOW_MS = 10_000;
const BUSY_SHARE = 0.7;
// backstop for an end that never fires; aborts and HEAD requests end on their own
const FORGET_AFTER_MS = 60_000;

const running = new Map<number, Running>();
const routes = new Map<string, number>();
let nextId = 0;

/**
 * Marks a request as in flight under its `routeKey`, so no log line carries a handle, an address
 * or an auth token. It ends when the client disconnects, or when the returned function is called.
 */
export function startRequest(request: Request, pathname: string): () => void {
  const id = nextId++;
  const route = routeKey(request.method, pathname);
  running.set(id, { label: route, startedAt: performance.now() });
  routes.set(route, (routes.get(route) ?? 0) + 1);
  const end = () => running.delete(id);
  request.signal.addEventListener("abort", end, { once: true });
  return end;
}

/**
 * Ends the request once its body has been sent. SSR streams, so React renders while the body is
 * read, well after the handler returned its Response. A body of known length is already built,
 * so it ends now and goes out unwrapped: a wrapped stream would lose its Content-Length. A HEAD
 * response's body is never read.
 */
export function endAfterBody(request: Request, response: Response, end: () => void): Response {
  if (!response.body || request.method === "HEAD" || response.headers.has("content-length")) {
    end();
    return response;
  }
  return new Response(response.body.pipeThrough(new TransformStream({ flush: end })), response);
}

/**
 * A reader of the main thread's scheduler counters, or null off Linux. It names the main thread by
 * its id (the process id), so it reads the right thread whichever thread runs the read, and it
 * keeps the file open and rereads from offset 0, a pread per tick. At start it spins until the
 * counter shows the thread running, which proves the JS thread is the one it reads.
 */
function openSchedReader(): (() => SchedSample | null) | null {
  let fd: number;
  try {
    fd = openSync(`/proc/self/task/${String(process.pid)}/schedstat`, "r");
  } catch {
    return null;
  }
  const buffer = Buffer.alloc(128);
  const read = () => {
    try {
      const length = readSync(fd, buffer, 0, buffer.length, 0);
      return parseSchedstat(buffer.toString("latin1", 0, length));
    } catch {
      return null;
    }
  };

  const first = read();
  const deadline = performance.now() + 500;
  let now = first;
  while (first && now && now.runNs - first.runNs < 10e6 && performance.now() < deadline)
    now = read();
  if (first && now && now.runNs - first.runNs >= 10e6) return read;
  closeSync(fd);
  return null;
}

/**
 * Logs a block of `STALL_MS` or more with how long the main thread ran, waited for a CPU and was off
 * the CPU, and the requests in flight. A stall that was mostly waiting for a CPU is only counted, and
 * summed up once per `BUSY_WINDOW_MS`. Without the CPU split every stall logs. Also logs any
 * window in which the process used over `BUSY_SHARE` of a core, with the routes it served. The
 * process figure counts zlib's and the collector's threads too, so it can pass 100%.
 */
export function watchLoopStalls() {
  const readSched = openSchedReader();
  let starved = NO_STARVED;
  let last = performance.now();
  let lastSched = readSched?.() ?? null;
  setInterval(() => {
    const now = performance.now();
    const blocked = now - last - TICK_MS;
    last = now;
    const sched = readSched?.() ?? null;
    const split = sched && lastSched ? schedBetween(lastSched, sched) : undefined;
    lastSched = sched;
    for (const [id, item] of running) {
      if (now - item.startedAt > FORGET_AFTER_MS) running.delete(id);
    }
    if (blocked < STALL_MS) return;
    if (isStarved(split, blocked)) {
      starved = addStarved(starved, blocked, inFlightList(running.values(), now));
    } else log.warning(stallReport(blocked, running.values(), now, split));
  }, TICK_MS);

  let cpu = process.cpuUsage();
  let since = performance.now();
  setInterval(() => {
    const used = process.cpuUsage(cpu);
    const now = performance.now();
    const share = (used.user + used.system) / 1000 / (now - since);
    if (share >= BUSY_SHARE) log.warning(busyReport(share, now - since, routes));
    if (starved.count > 0) log.warning(starvedReport(starved, now - since));
    starved = NO_STARVED;
    cpu = process.cpuUsage();
    since = now;
    routes.clear();
  }, BUSY_WINDOW_MS);
}
