import { describe, expect, test } from "bun:test";

import { offerOnOf } from "./builder/post-choice";
import { markKept, offeredIds } from "./kept";
import type { OfferPick } from "./pick";

const pick = (objektId: string | null, over: Partial<OfferPick> = {}): OfferPick => ({
  key: objektId ?? "any:seoyeon-204z",
  collectionSlug: "seoyeon-204z",
  objektId,
  serial: null,
  listSlug: null,
  flags: null,
  ...over,
});

describe("picking back what they offered", () => {
  const offered = offeredIds([pick("12", { kept: true })]);

  test("Taken out and picked again: it counts as kept, and the counter goes on no post", () => {
    const again = markKept(pick("12", { listSlug: "doubles" }), offered);
    expect(again.kept).toBe(true);
    const offerOn = offerOnOf({
      postKey: "doubles",
      posts: [{ slug: "doubles", want: "hunting" }],
      startWant: undefined,
      newAsk: [again].some((p) => !p.kept),
      counter: true,
    });
    expect(offerOn).toEqual({ gives: "every", input: {} });
  });

  test("another copy, or any serial, of the same collection is a new ask", () => {
    expect(markKept(pick("40"), offered).kept).toBeUndefined();
    expect(markKept(pick(null), offered).kept).toBeUndefined();
  });

  test("a pick of a set is a new ask, even of an objekt they offered", () => {
    expect(markKept(pick("12", { setId: 7 }), offered).kept).toBeUndefined();
  });

  test("only what the countered offer held counts, not picks the site or a start added", () => {
    expect(offeredIds([pick("12")]).size).toBe(0);
    expect(offeredIds(undefined).size).toBe(0);
  });
});
