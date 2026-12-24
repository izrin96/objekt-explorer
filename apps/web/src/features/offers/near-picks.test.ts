import { describe, expect, test } from "bun:test";

import {
  type NearGroup,
  nearBesideSets,
  nearPayer,
  nearPicksOf,
  takeNear,
  withNear,
} from "./near-picks";
import type { OfferPick } from "./pick";
import { partnerSet } from "./set-fixture";
import { picksOfSet } from "./set-picks";

const pick = (key: string, collectionSlug = key): OfferPick => ({
  key,
  collectionSlug,
  objektId: key,
  serial: null,
  listSlug: null,
  flags: null,
});

describe("nearPayer", () => {
  test("they pay for what the viewer sells, the viewer for what they sell, nobody for a swap", () => {
    expect(nearPayer("sell")).toBe("to");
    expect(nearPayer("buy")).toBe("from");
    expect(nearPayer("swap")).toBeNull();
  });
});

describe("withNear", () => {
  const group: NearGroup = { side: "give", verb: "sell", picks: [pick("1"), pick("2")] };

  test("adds the group's picks after the side's, skipping one already held", () => {
    const { picks, added } = withNear([pick("2"), pick("3")], group, 50);
    expect(picks.map((p) => p.key)).toEqual(["2", "3", "1"]);
    expect(added.map((p) => p.key)).toEqual(["1"]);
  });

  test("stops at the side's limit", () => {
    const { picks, added } = withNear([pick("3"), pick("4")], group, 3);
    expect(picks.map((p) => p.key)).toEqual(["3", "4", "1"]);
    expect(added.map((p) => p.key)).toEqual(["1"]);
    expect(withNear([pick("3"), pick("4")], group, 2).added).toEqual([]);
  });
});

describe("takeNear", () => {
  const sell: NearGroup = { side: "give", verb: "sell", picks: [pick("1", "a"), pick("2", "b")] };
  const buy: NearGroup = { side: "get", verb: "buy", picks: [pick("3", "c")] };

  test("takes the one pick on that collection and leaves the rest of its group waiting", () => {
    const { taken, left } = takeNear([sell, buy], "b");
    expect(taken).toEqual({ side: "give", verb: "sell", pick: pick("2", "b") });
    expect(left).toEqual([{ ...sell, picks: [pick("1", "a")] }, buy]);
  });

  test("takes from a later group, which goes once emptied", () => {
    const { taken, left } = takeNear([sell, buy], "c");
    expect(taken).toEqual({ side: "get", verb: "buy", pick: pick("3", "c") });
    expect(left).toEqual([sell]);
  });

  test("no slug, or none near, takes nothing", () => {
    expect(takeNear([sell], undefined)).toEqual({ taken: null, left: [sell] });
    expect(takeNear([sell], "z").taken).toBeNull();
  });
});

describe("near matches in sets", () => {
  const set = partnerSet(7, ["a:1", "b:2"]);
  const other = partnerSet(8, ["c:3", "d:4"]);
  const group: NearGroup = { side: "get", verb: "buy", picks: [pick("9", "e")], sets: [set] };
  const keys = (picks: readonly OfferPick[]) => picks.map((p) => p.key);

  test("a set goes in whole after the loose picks, or not at all", () => {
    expect(keys(withNear([], group, 50).added)).toEqual(["9", "1", "2"]);
    expect(keys(withNear([], group, 2).picks)).toEqual(["9"]);
    expect(keys(withNear(picksOfSet(set), group, 50).added)).toEqual(["9"]);
  });

  test("a loose copy of a collection a set brings is not added", () => {
    const loose: NearGroup = { side: "get", verb: "buy", picks: [pick("20", "a")] };
    expect(withNear(picksOfSet(set), loose, 50).added).toEqual([]);
  });

  test("takes a loose copy first, else the set that holds the collection", () => {
    const both: NearGroup = { ...group, picks: [pick("20", "b")] };
    expect(takeNear([group, both], "b").taken?.pick?.key).toBe("20");
    const { taken, left } = takeNear([group, { ...group, picks: [], sets: [other] }], "d");
    expect(taken).toEqual({ side: "get", verb: "buy", set: other });
    expect(left).toEqual([group]);
  });

  test("nearPicksOf counts a set's objekts", () => {
    expect(keys(nearPicksOf(group))).toEqual(["9", "1", "2"]);
  });

  test("what a set under You get brings is no longer offered", () => {
    const groups: NearGroup[] = [
      { side: "give", verb: "sell", picks: [pick("30", "a")] },
      { side: "get", verb: "buy", picks: [pick("20", "a")], sets: [set] },
      { side: "get", verb: "swap", picks: [pick("21", "b")], sets: [other] },
    ];
    expect(nearBesideSets(groups, picksOfSet(set))).toEqual([
      groups[0]!,
      { side: "get", verb: "swap", picks: [], sets: [other] },
    ]);
    expect(nearBesideSets(groups, [pick("20", "a")])).toEqual(groups);
  });
});
