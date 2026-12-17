import { describe, expect, test } from "bun:test";

import {
  addStarved,
  busyReport,
  inFlightList,
  isStarved,
  offCpuMs,
  NO_STARVED,
  parseSchedstat,
  routeKey,
  schedBetween,
  stallReport,
  starvedReport,
} from "./stall-report";

describe("stallReport", () => {
  test("lists requests newest first with their age", () => {
    const line = stallReport(
      342.6,
      [
        { label: "GET /@abc/trades", startedAt: 100 },
        { label: "POST /rpc/presence/active", startedAt: 900 },
      ],
      1000,
    );
    expect(line).toBe(
      "[loop] blocked 343 ms; in flight, newest first: POST /rpc/presence/active (100 ms), GET /@abc/trades (900 ms)",
    );
  });

  test("with more than five in flight shows the newest four and the oldest, and counts the rest", () => {
    const running = Array.from({ length: 7 }, (_, i) => ({
      label: `GET /${String(i)}`,
      startedAt: i,
    }));
    expect(stallReport(150, running, 10)).toBe(
      "[loop] blocked 150 ms; in flight, newest first: GET /6 (4 ms), GET /5 (5 ms), GET /4 (6 ms), GET /3 (7 ms), and 2 more, oldest: GET /0 (10 ms)",
    );
  });

  test("shows all five when exactly five are in flight, and six leaves one more", () => {
    const make = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ label: `GET /${String(i)}`, startedAt: i }));
    expect(inFlightList(make(5), 10)).toBe(
      "GET /4 (6 ms), GET /3 (7 ms), GET /2 (8 ms), GET /1 (9 ms), GET /0 (10 ms)",
    );
    expect(inFlightList(make(6), 10)).toBe(
      "GET /5 (5 ms), GET /4 (6 ms), GET /3 (7 ms), GET /2 (8 ms), and 1 more, oldest: GET /0 (10 ms)",
    );
  });

  test("says when nothing was in flight", () => {
    expect(stallReport(120, [], 0)).toBe(
      "[loop] blocked 120 ms; in flight, newest first: no request in flight",
    );
  });

  test("names how long the thread ran, waited for a CPU and was off it", () => {
    expect(stallReport(300, [], 0, { runMs: 3, waitMs: 5 })).toBe(
      "[loop] blocked 300 ms (ran 3 ms, waited 5 ms for a CPU, off CPU 292 ms); in flight, newest first: no request in flight",
    );
  });
});

describe("offCpuMs", () => {
  test("is what is left of the stall, never negative", () => {
    expect(offCpuMs(300, { runMs: 3, waitMs: 5 })).toBe(292);
    expect(offCpuMs(100, { runMs: 90, waitMs: 40 })).toBe(0);
  });
});

describe("parseSchedstat", () => {
  test("reads run and wait nanoseconds from a schedstat line", () => {
    expect(parseSchedstat("992584 1500000 17\n")).toEqual({ runNs: 992584, waitNs: 1500000 });
  });

  test("refuses anything else", () => {
    expect(parseSchedstat("")).toBeNull();
    expect(parseSchedstat("12")).toBeNull();
    expect(parseSchedstat("abc def 1")).toBeNull();
  });
});

describe("schedBetween", () => {
  test("turns counter growth into milliseconds", () => {
    expect(
      schedBetween({ runNs: 1_000_000, waitNs: 0 }, { runNs: 61_000_000, waitNs: 25_000_000 }),
    ).toEqual({ runMs: 60, waitMs: 25 });
  });
});

describe("isStarved", () => {
  test("a stall where the thread ran 50 ms or more is work", () => {
    expect(isStarved({ runMs: 50, waitMs: 0 }, 100)).toBe(false);
    expect(isStarved({ runMs: 120, waitMs: 400 }, 520)).toBe(false);
  });

  test("a stall where the thread was asleep logs its own line", () => {
    expect(isStarved({ runMs: 0, waitMs: 0 }, 300)).toBe(false);
    expect(isStarved({ runMs: 3, waitMs: 5 }, 300)).toBe(false);
  });

  test("a stall mostly spent waiting for a CPU is starvation", () => {
    expect(isStarved({ runMs: 21, waitMs: 86 }, 108)).toBe(true);
    expect(isStarved({ runMs: 49.9, waitMs: 300 }, 350)).toBe(true);
  });

  test("half waiting is the boundary", () => {
    expect(isStarved({ runMs: 0, waitMs: 50 }, 100)).toBe(true);
    expect(isStarved({ runMs: 0, waitMs: 49.9 }, 100)).toBe(false);
  });

  test("with no CPU split every stall is logged", () => {
    expect(isStarved(undefined, 300)).toBe(false);
  });
});

describe("starved stalls", () => {
  test("sums count, total and worst, keeps the worst one's requests, and reads as one line", () => {
    let starved = NO_STARVED;
    starved = addStarved(starved, 120, "GET /a (1 ms)");
    starved = addStarved(starved, 540.4, "GET /b (2 ms)");
    starved = addStarved(starved, 210, "GET /c (3 ms)");
    expect(starved).toEqual({
      count: 3,
      totalMs: 870.4,
      worstMs: 540.4,
      worstInFlight: "GET /b (2 ms)",
    });
    expect(starvedReport(starved, 10_003)).toBe(
      "[loop] 3 stalls waiting for a CPU in the last 10 s, 870 ms in total, worst 540 ms; in flight at the worst, newest first: GET /b (2 ms)",
    );
  });

  test("starts from an empty window and says stall for one", () => {
    expect(NO_STARVED.count).toBe(0);
    expect(starvedReport(addStarved(NO_STARVED, 130, "no request in flight"), 10_000)).toBe(
      "[loop] 1 stall waiting for a CPU in the last 10 s, 130 ms in total, worst 130 ms; in flight at the worst, newest first: no request in flight",
    );
  });
});

describe("routeKey", () => {
  test("collapses addresses and profile handles", () => {
    expect(
      routeKey("GET", "/api/v1/objekts/owned-copies/0xd221E6Adf884B8f50f02e175AFEc5cFE175699f7"),
    ).toBe("GET /api/v1/objekts/owned-copies/:address");
    expect(routeKey("GET", "/@izrin96/trades")).toBe("GET /@:handle/trades");
    expect(routeKey("POST", "/rpc/presence/active")).toBe("POST /rpc/presence/active");
  });

  test("keeps only an auth path's endpoint, never what follows it", () => {
    expect(routeKey("GET", "/api/auth/reset-password/a1b2c3secret")).toBe(
      "GET /api/auth/reset-password/…",
    );
    expect(routeKey("POST", "/api/auth/sign-in/email")).toBe("POST /api/auth/sign-in/…");
    expect(routeKey("GET", "/api/auth/get-session")).toBe("GET /api/auth/get-session");
  });
});

describe("busyReport", () => {
  test("lists the most frequent routes first", () => {
    const routes = new Map([
      ["GET /@:handle", 3],
      ["GET /api/v1/collections", 9],
      ["POST /rpc/status/get", 1],
    ]);
    expect(busyReport(0.854, 10_000, routes)).toBe(
      "[loop] CPU 85% over the last 10 s; requests: 9× GET /api/v1/collections, 3× GET /@:handle, 1× POST /rpc/status/get",
    );
  });

  test("says when no request came in", () => {
    expect(busyReport(0.9, 10_000, new Map())).toBe(
      "[loop] CPU 90% over the last 10 s; requests: none",
    );
  });
});
