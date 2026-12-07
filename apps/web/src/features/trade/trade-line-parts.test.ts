import { describe, expect, test } from "bun:test";

import type { PlanList, TradeLine } from "@repo/api/schemas/trade-post";
import { fromPartial } from "@total-typescript/shoehorn";

import { lineDetail, lineHint } from "./trade-line-parts";

const partner = (listType: PlanList["listType"]) => fromPartial<PlanList>({ listType });
type InPost = Extract<TradeLine, { state: "in_post" }>;
const inPost = (patch: Partial<InPost>): InPost => ({
  state: "in_post",
  kind: "sell",
  tags: [],
  alsoPay: false,
  alsoSwap: false,
  partner: null,
  ...patch,
});

describe("lineDetail", () => {
  test("a sale list names its Open to and Market", () => {
    expect(lineDetail(inPost({}), "sale")).toEqual(["sell_only", "market"]);
    expect(
      lineDetail(inPost({ alsoSwap: true, alsoPay: true, partner: partner("want") }), "sale"),
    ).toEqual(["sell_or_swap", "partner", "also_pay", "market"]);
  });

  test("a want list in a Sell post reads as before, with neither", () => {
    expect(
      lineDetail(inPost({ alsoSwap: true, alsoPay: true, partner: partner("sale") }), "want"),
    ).toEqual(["partner", "also_pay"]);
  });

  test("a Buy post's want list says Buying only", () => {
    expect(lineDetail(inPost({ kind: "buy" }), "want")).toEqual(["buying_only"]);
  });

  test("a Swap post's have list names its pair", () => {
    expect(lineDetail(inPost({ kind: "swap", partner: partner("want") }), "have")).toEqual([
      "partner",
    ]);
  });
});

describe("lineHint", () => {
  test("a list in no post says posting it follows the list, whatever its pair or type", () => {
    const off = (other: PlanList["listType"]) =>
      ({ state: "paired_off", partner: partner(other) }) as const;
    expect(lineHint(off("want"))).toBe("follow");
    expect(lineHint(off("sale"))).toBe("follow");
    expect(lineHint({ state: "off" })).toBe("follow");
  });

  test("a list with no profile keeps its own hint", () => {
    expect(lineHint({ state: "needs_profile" })).toBe("needs_profile");
  });
});
