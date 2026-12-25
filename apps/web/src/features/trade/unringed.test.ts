import { describe, expect, test } from "bun:test";

import { fromPartial } from "@total-typescript/shoehorn";

import type { PersonPostData } from "./post-types";
import { feedSetViews } from "./set-tiles";
import { unringed } from "./unringed";

const slugs = ["atom02-lynn-102z", "atom02-lynn-101z"];
const set = {
  id: 1,
  size: 2,
  price: 9,
  name: { members: 1, first: slugs[1]!, runs: [{ first: slugs[1]!, last: slugs[0]! }], rest: 0 },
  slugs,
  matched: 1,
};
const post = fromPartial<PersonPostData>({
  sides: [
    {
      items: [
        { entryId: 1, slug: "a", qty: 1, ringed: true },
        { entryId: 2, slug: "b", qty: 1, near: [3] },
      ],
      sets: [
        { ...set, ringed: true },
        { ...set, id: 2, near: [3] },
      ],
      rules: [{ ruleId: 4, matched: 2, matchedSlugs: ["a", "b"] }],
      near: { verb: "buy", count: 1, listIds: [3] },
    },
    { items: [], rules: [] },
  ],
});

describe("unringed", () => {
  const [side, other] = unringed(post).sides;

  test("nothing on it is marked as a match or a near one", () => {
    expect(side!.items).toEqual([
      { entryId: 1, slug: "a", qty: 1 },
      { entryId: 2, slug: "b", qty: 1 },
    ]);
    expect(side!.rules).toMatchObject([{ ruleId: 4, matched: null, matchedSlugs: [] }]);
    expect(side!.near).toBeUndefined();
  });

  test("nor is an objekt inside a set, matched or near", () => {
    const views = feedSetViews(side!.sets!, { collections: {}, currency: "USD", near: "buy" });
    expect(views.map(({ matched, ringed, near }) => [matched, ringed, near])).toEqual([
      [0, undefined, undefined],
      [0, undefined, undefined],
    ]);
    expect(side!.sets![0]).toEqual({ ...set, matched: 0 });
  });

  test("a side with no set stays without", () => {
    expect(other!.sets).toBeUndefined();
  });
});
