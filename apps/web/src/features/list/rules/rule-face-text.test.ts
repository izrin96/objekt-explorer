import { describe, test } from "bun:test";

import type { ListRuleDef } from "@repo/api/schemas/list-rule";

import { check } from "@/test/check";

import { ruleFaceText, shortNo } from "./rule-face-text";

const rule = (over: Partial<ListRuleDef>): ListRuleDef => ({
  kind: "set",
  artist: "triples",
  season: null,
  collectionNo: null,
  class: null,
  editions: [],
  members: [],
  prio: [],
  skipOwned: true,
  version: null,
  ...over,
});
const cc366 = rule({ kind: "collection", season: "Cream02", collectionNo: "366Z" });

function lines(
  def: ListRuleDef,
  counts: { total: number; matched?: number; artistTitle?: string },
) {
  const { name, about, count, prio } = ruleFaceText(def, counts);
  return [name, [about, count, prio].filter(Boolean).join(" · ")];
}

describe("ruleFaceText", () => {
  test("members lead the name", () => {
    check(lines(rule({ members: ["SoHyun", "Xinyu"] }), { total: 963 })).toEqual([
      "Any SoHyun or Xinyu",
      "tripleS · 963 objekts",
    ]);
  });

  test("members of one set, and the viewer's count in place of the rule's", () => {
    const def = rule({ members: ["SeoYeon"], season: "Cream02", class: "First" });
    check(lines(def, { total: 20, matched: 3 })).toEqual([
      "Any SeoYeon",
      "tripleS · Cream02 FCO · 3 you have",
    ]);
    check(ruleFaceText(def, { total: 20, matched: 3 }).viewerHasSome).toBe(true);
    check(ruleFaceText(def, { total: 20, matched: 0 }).viewerHasSome).toBe(false);
  });

  test("any member of a set", () => {
    const def = rule({ season: "Cream02", class: "First", editions: [3] });
    check(lines(def, { total: 96 })).toEqual(["Any Cream02 FCO 3rd", "tripleS · 96 objekts"]);
    check(lines(rule({ class: "Double" }), { total: 200 })).toEqual([
      "Any DCO",
      "tripleS · 200 objekts",
    ]);
  });

  test("a collection with prio", () => {
    check(lines({ ...cc366, prio: ["Lynn"] }, { total: 12 })).toEqual([
      "Any CC366",
      "tripleS · 12 objekts · Prio Lynn",
    ]);
    const spring = rule({
      kind: "collection",
      artist: "idntt",
      season: "Spring25",
      collectionNo: "101Z",
    });
    check(lines(spring, { total: 24 })[0]).toBe("Any Spring25 101");
  });

  test("a whole artist is named once, by the site's title", () => {
    const def = rule({ artist: "artms" });
    check(lines(def, { total: 1204, artistTitle: "ARTMS" })).toEqual([
      "Any ARTMS",
      "1,204 objekts",
    ]);
  });

  test("one objekt, and none", () => {
    check(lines(cc366, { total: 1 })[1]).toBe("tripleS · 1 objekt");
    check(lines(cc366, { total: 0 })[1]).toBe("tripleS · 0 objekts");
  });

  test("one rule takes every match of the strip, so the count shows once", () => {
    const text = ruleFaceText(rule({}), { total: 2711, matched: 9, sideMatched: 9 });
    check(text.count).toBe("2,711 objekts");
    check(text.viewerHasSome).toBe(true);
    check(text.countIsViewers).toBe(false);
  });

  test("two rules share the strip's matches", () => {
    const counts = [7, 2].map((matched) => {
      const text = ruleFaceText(rule({}), { total: 2711, matched, sideMatched: 9 });
      return [text.count, text.countIsViewers];
    });
    check(counts).toEqual([
      ["7 you have", true],
      ["2 you have", true],
    ]);
  });

  test("no side count, as in the sheet", () => {
    const text = ruleFaceText(rule({}), { total: 2711, matched: 9 });
    check([text.count, text.countIsViewers]).toEqual(["9 you have", true]);
    check(ruleFaceText(rule({}), { total: 2711 }).countIsViewers).toBe(false);
  });

  test("carries the version beside the name, which stays as it is", () => {
    const text = ruleFaceText(rule({ season: "Binary01", version: "reprint" }), { total: 4 });
    check(text.version).toBe("reprint");
    check(text.name).toBe(ruleFaceText(rule({ season: "Binary01" }), { total: 4 }).name);
  });
});

describe("shortNo", () => {
  test("repeats the season letter by its number", () => {
    check(shortNo("triples", "Cream02", "117Z")).toBe("cc117");
    check(shortNo("artms", "Ever01", "101Z")).toBe("e101");
  });

  test("names an idntt season, whose number is a year", () => {
    check(shortNo("idntt", "Cool27", "100Z")).toBe("Cool27 100");
  });

  test("is the number alone without a season", () => {
    check(shortNo("triples", null, "117Z")).toBe("117");
    check(shortNo("idntt", null, "101Z")).toBe("101");
  });
});
