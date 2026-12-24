import { describe, expect, test } from "bun:test";

import { ruleSamples } from "./rule-samples";

const wanted = (...slugs: string[]) => slugs.map((slug, i) => ({ id: i + 1, slug }));
const having =
  (...slugs: string[]) =>
  (slug: string) =>
    slugs.includes(slug);

describe("ruleSamples", () => {
  test("three different members, the last added first", () => {
    const entries = wanted(
      "cream02-lynn-101z",
      "cream02-nien-101z",
      "cream02-kotone-101z",
      "cream02-seoyeon-101z",
      "cream02-seoyeon-102z",
      "cream02-seoyeon-103z",
    );
    expect(ruleSamples(entries)).toEqual([
      "cream02-seoyeon-103z",
      "cream02-kotone-101z",
      "cream02-nien-101z",
    ]);
  });

  test("reads ids, not the order given", () => {
    const entries = wanted("cream02-lynn-101z", "cream02-nien-101z", "cream02-kotone-101z");
    expect(ruleSamples(entries.toReversed())).toEqual(ruleSamples(entries));
  });

  test("two members both show before one shows twice", () => {
    const entries = wanted(
      "atom01-xinyu-101z",
      "atom01-sohyun-101z",
      "atom01-sohyun-102z",
      "atom01-sohyun-103z",
    );
    expect(ruleSamples(entries)).toEqual([
      "atom01-sohyun-103z",
      "atom01-xinyu-101z",
      "atom01-sohyun-102z",
    ]);
  });

  test("one member fills the stack", () => {
    const entries = wanted("a01-lynn-1z", "a01-lynn-2z", "a01-lynn-3z", "a01-lynn-4z");
    expect(ruleSamples(entries)).toEqual(["a01-lynn-4z", "a01-lynn-3z", "a01-lynn-2z"]);
  });

  test("the viewer's own is in front, other members behind it", () => {
    const entries = wanted("a01-lynn-1z", "a01-nien-1z", "a01-kotone-1z", "a01-seoah-1z");
    expect(ruleSamples(entries, having("a01-lynn-1z"))).toEqual([
      "a01-lynn-1z",
      "a01-seoah-1z",
      "a01-kotone-1z",
    ]);
  });

  test("the viewer has one of two members: the other still shows second", () => {
    const entries = wanted("a01-sohyun-1z", "a01-sohyun-2z", "a01-sohyun-3z", "a01-xinyu-1z");
    expect(ruleSamples(entries, having("a01-sohyun-1z", "a01-sohyun-2z"))).toEqual([
      "a01-sohyun-2z",
      "a01-xinyu-1z",
      "a01-sohyun-1z",
    ]);
  });

  test("fewer than three, and none", () => {
    expect(ruleSamples(wanted("a01-lynn-1z"))).toEqual(["a01-lynn-1z"]);
    expect(ruleSamples([])).toEqual([]);
  });

  test("a slug with no member part still fills the stack", () => {
    const entries = wanted("odd", "a01-lynn-1z", "also-odd");
    expect(ruleSamples(entries)).toEqual(["also-odd", "a01-lynn-1z", "odd"]);
  });
});
