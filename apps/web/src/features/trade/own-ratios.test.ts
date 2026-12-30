import { describe, expect, test } from "bun:test";

import type { ValidObjekt } from "@repo/lib/types/objekt";

import { check } from "@/test/check";

import { ownRatiosText } from "./own-ratios";

const rule = {
  kind: "collection",
  artist: "tripleS",
  season: "Cream01",
  collectionNo: "366",
  class: null,
  editions: [],
  members: [],
  prio: [],
  skipOwned: false,
} as const;

const SIDES = [
  { role: "have", list: { id: 1 }, rules: [] },
  { role: "want", list: { id: 2 }, rules: [{ ruleId: 7, rule: { ...rule } }] },
] as unknown as Parameters<typeof ownRatiosText>[1];

const lynn = { member: "Lynn", artist: "tripleS", season: "Atom01", collectionNo: "312Z" };
const COLLECTIONS = { lynn: lynn as unknown as ValidObjekt };

const text = (ownRatios: Parameters<typeof ownRatiosText>[0]) =>
  ownRatiosText(ownRatios, SIDES, COLLECTIONS, () => "Any CC366");

describe("ownRatiosText", () => {
  test("nothing with an own ratio says nothing", () => {
    expect(text({ count: 0 })).toBeNull();
  });

  test("exactly one is named, with its serial when it is sent", () => {
    check(text({ count: 1, only: { listId: 1, slug: "lynn", ratio: 10, serial: 1 } })!).toBe(
      "Lynn A312Z #1 for 10 of yours",
    );
    check(text({ count: 1, only: { listId: 1, slug: "lynn", ratio: 10 } })!).toBe(
      "Lynn A312Z for 10 of yours",
    );
    check(text({ count: 1, only: { listId: 2, slug: "lynn", ratio: 3 } })!).toBe(
      "3 of mine for your Lynn A312Z",
    );
  });

  test("a rule alone, and several", () => {
    check(text({ count: 1, only: { listId: 2, ruleId: 7, ratio: 2 } })!).toBe(
      "2 of mine for one of yours: Any CC366",
    );
    check(text({ count: 2 })!).toBe("Marked objekts have their own ratio");
  });
});
