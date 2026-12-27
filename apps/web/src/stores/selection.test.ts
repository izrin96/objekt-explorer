import { describe, expect, test } from "bun:test";

import { allTicked, rangeTicks, withTicks } from "./selection";

const ticks = (...ids: string[]) => new Set(ids);

describe("a card that ticks two copies", () => {
  test("is ticked only when both are", () => {
    expect(allTicked(ticks("a1"), ["a1", "a2"])).toBe(false);
    expect(allTicked(ticks("a1", "a2"), ["a1", "a2"])).toBe(true);
  });

  test("ticks and unticks both, and leaves other ticks alone", () => {
    expect(withTicks(ticks("b"), ["a1", "a2"], true)).toEqual(ticks("a1", "a2", "b"));
    expect(withTicks(ticks("a1", "a2", "b"), ["a1", "a2"], false)).toEqual(ticks("b"));
  });
});

describe("rangeTicks", () => {
  const order = [["a1", "a2"], ["b"], ["c1", "c2"], ["d"]];

  test("ticks every copy of every card in the range, in either direction", () => {
    const all = ticks("a1", "a2", "b", "c1", "c2");
    expect(rangeTicks({ ids: ticks("a1", "a2"), anchor: "a1" }, order, "c1")).toEqual(all);
    expect(rangeTicks({ ids: ticks("c1", "c2"), anchor: "c1" }, order, "a1")).toEqual(all);
  });

  test("clears the range when the card it ends on is ticked", () => {
    const ids = ticks("a1", "a2", "b", "d");
    expect(rangeTicks({ ids, anchor: "a1" }, order, "b")).toEqual(ticks("d"));
  });

  test("toggles one card when nothing was ticked before it", () => {
    expect(rangeTicks({ ids: ticks(), anchor: null }, order, "c1")).toEqual(ticks("c1", "c2"));
  });

  test("toggles the id alone when it is on no card of this grid", () => {
    expect(rangeTicks({ ids: ticks(), anchor: "a1" }, order, "x")).toEqual(ticks("x"));
  });
});
