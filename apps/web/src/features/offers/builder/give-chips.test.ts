import { describe, expect, test } from "bun:test";

import type { WantRatios } from "@repo/api/schemas/offer-ask";

import { giveChips, namedGive } from "./give-chips";
import { askedKeys } from "./post-choice";

const XINYU = "xinyu-318z";
const NIEN = "nien-205z";
const give = (objektId: string, collectionSlug = XINYU) => ({
  key: objektId,
  objektId,
  collectionSlug,
});
type Give = ReturnType<typeof give>;

const NONE: ReadonlySet<string> = new Set();
const at = (ratio: number | "mixed", wantCount?: number): WantRatios => ({
  [XINYU]: { ratio, ...(wantCount !== undefined && { wantCount }) },
});

function shown(
  gives: readonly Give[],
  wants: WantRatios | null,
  { asked = NONE, blocked = [] }: { asked?: ReadonlySet<string>; blocked?: string[] } = {},
) {
  const chips = giveChips(gives, wants, asked);
  const sendable = gives.filter(({ key }) => !blocked.includes(key));
  return { chips: [...chips], named: namedGive(sendable, chips)?.pick.key ?? null };
}

describe("giveChips and namedGive", () => {
  test("one at its own ratio, beside one that follows the post", () => {
    expect(shown([give("a"), give("b", NIEN)], at(3, 1))).toEqual({
      chips: [["a", 3]],
      named: "a",
    });
  });

  test("two collections at their own ratios: chips, and no name", () => {
    const wants = { ...at(3, 1), [NIEN]: { ratio: 4, wantCount: 1 } };
    expect(shown([give("a"), give("b", NIEN)], wants)).toEqual({
      chips: [
        ["a", 3],
        ["b", 4],
      ],
      named: null,
    });
  });

  test("two copies wanted once: the first alone", () => {
    expect(shown([give("a"), give("b")], at(3, 1))).toEqual({ chips: [["a", 3]], named: "a" });
  });

  test("two copies wanted twice, or by a rule: both, and no name", () => {
    for (const wants of [at(3, 2), at(3)]) {
      expect(shown([give("a"), give("b")], wants)).toEqual({
        chips: [
          ["a", 3],
          ["b", 3],
        ],
        named: null,
      });
    }
  });

  test("one that can't be sent keeps its chip and is not named", () => {
    expect(shown([give("a")], at(3, 1), { blocked: ["a"] })).toEqual({
      chips: [["a", 3]],
      named: null,
    });
    const wants = { ...at(3, 1), [NIEN]: { ratio: 4, wantCount: 1 } };
    expect(shown([give("a"), give("b", NIEN)], wants, { blocked: ["a"] }).named).toBe("b");
  });

  test("an own 1 is told", () => {
    expect(shown([give("a")], at(1, 1))).toEqual({ chips: [["a", 1]], named: "a" });
  });

  test("rules that differ, one that follows, and a Want not read or not asked: nothing", () => {
    const nothing = { chips: [], named: null };
    expect(shown([give("a")], at("mixed"))).toEqual(nothing);
    expect(shown([give("b", NIEN)], at(3, 1))).toEqual(nothing);
    expect(shown([give("a")], null)).toEqual(nothing);
  });

  test("one the partner asked for has none, and takes their count", () => {
    const gives = [give("a"), give("b")];
    const byName = askedKeys(gives, { ids: new Set(["b"]), anyCopy: new Map() });
    expect(shown(gives, at(3, 1), { asked: byName })).toEqual({ chips: [], named: null });
    expect(shown(gives, at(3, 2), { asked: byName })).toEqual({ chips: [["a", 3]], named: "a" });
    const anyCopy = askedKeys(gives, { ids: new Set(), anyCopy: new Map([[XINYU, 1]]) });
    expect(shown(gives, at(3, 2), { asked: anyCopy }).chips).toEqual([["b", 3]]);
  });
});
