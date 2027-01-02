import { describe, expect, test } from "bun:test";

import { check } from "@/test/check";

import { trade } from "./trade-fixture";
import { askCancelState, tradeMenuItems } from "./trade-menu-items";

const keys = (t: ReturnType<typeof trade>) => tradeMenuItems(t, true).map((item) => item.key);

describe("tradeMenuItems", () => {
  test("an in-progress trade with nothing verified offers Report and Cancel", () => {
    const items = tradeMenuItems(trade(), true);
    expect(items.map((item) => item.key)).toEqual(["report", "cancel"]);
    check(items[1]?.reason).toBe(null);
  });

  test("Report is disabled with its date until it opens, and blank before hydration", () => {
    const t = trade({ canReport: false });
    check(tradeMenuItems(t, true)[0]?.reason).toMatch(/^Opens on /);
    check(tradeMenuItems(t, false)[0]?.reason).toBe("");
    check(tradeMenuItems(trade({ canReport: true }), true)[0]?.reason).toBe(null);
  });

  test("a locked cancel gives its reason and offers Ask to cancel", () => {
    const t = trade({ canCancel: false, cancelLocked: true });
    expect(keys(t)).toEqual(["report", "cancel", "askCancel"]);
    check(tradeMenuItems(t, true)[1]?.reason).toBe(
      "Cancelling is locked after the first verified transfer",
    );
    check(tradeMenuItems(t, true)[2]?.reason).toBe(null);
  });

  test("a cancel that can't run for no named reason is disabled with a blank reason", () => {
    const t = trade({ canCancel: false, cancelLocked: false, indexerBehind: false });
    check(tradeMenuItems(t, true)[1]?.reason).toBe("");
  });

  test("an open cancel request leaves Ask to cancel to the status card", () => {
    const t = trade({ canCancel: false, cancelLocked: true });
    const asked = { ...t, cancelRequest: {} as NonNullable<typeof t.cancelRequest> };
    expect(keys(asked)).toEqual(["report", "cancel"]);
  });

  test("an ended trade offers only Report, and only while it can be reported", () => {
    expect(keys(trade({ status: "completed" }))).toEqual([]);
    for (const status of ["failed", "cancelled"] as const) {
      const items = tradeMenuItems(trade({ status, canReport: true }), true);
      expect(items.map((item) => item.key)).toEqual(["report"]);
      check(items[0]?.reason).toBe(null);
      expect(keys(trade({ status, canReport: false }))).toEqual([]);
    }
  });
});

describe("askCancelState", () => {
  const locked = trade({ canCancel: false, cancelLocked: true });

  test("now once cancelling alone is off, later after a decline", () => {
    check(askCancelState(locked)).toBe("now");
    check(askCancelState({ ...locked, cancelAskOpensAt: "2026-10-20T00:00:00.000Z" })).toBe(
      "later",
    );
  });

  test("none while Cancel works, a request is open or the trade has ended", () => {
    check(askCancelState(trade())).toBe(null);
    const request = {} as NonNullable<typeof locked.cancelRequest>;
    check(askCancelState({ ...locked, cancelRequest: request })).toBe(null);
    check(askCancelState({ ...locked, status: "completed" })).toBe(null);
  });
});
