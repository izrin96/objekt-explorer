import { describe, expect, test } from "bun:test";

import { feedWantHolds, offerRuleOf } from "./offer-rule";

describe("offerRuleOf", () => {
  test("an open post shows the item, with or without a want list", () => {
    expect(offerRuleOf(true, true)).toBe("open");
    expect(offerRuleOf(true, false)).toBe("open");
  });

  test("a server from before the item reads as open", () => {
    expect(offerRuleOf(undefined, false)).toBe("open");
    expect(offerRuleOf(null, true)).toBe("open");
  });

  test("a closed post takes only what's on Want, or only a top-up without a want list", () => {
    expect(offerRuleOf(false, true)).toBe("want_only");
    expect(offerRuleOf(false, false)).toBe("top_up_only");
  });
});

describe("feedWantHolds", () => {
  const side = (role: string, copyCount: number, others = 0, rules: unknown[] = []) => ({
    role,
    copyCount,
    others,
    rules,
  });

  test("a want side holding objekts, narrowed out or not, or rules counts", () => {
    expect(feedWantHolds([side("have", 3), side("want", 2)])).toBe(true);
    expect(feedWantHolds([side("want", 0, 4)])).toBe(true);
    expect(feedWantHolds([side("want", 0, 0, [{}])])).toBe(true);
  });

  test("no want side, or an empty one, is no want list", () => {
    expect(feedWantHolds([side("have", 3)])).toBe(false);
    expect(feedWantHolds([side("have", 3), side("want", 0)])).toBe(false);
  });
});
