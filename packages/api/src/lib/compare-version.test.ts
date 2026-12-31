import { describe, expect, it } from "bun:test";

import {
  compareTargetOf,
  type CompareWord,
  compareWord,
  isMatched,
  namedWords,
} from "./compare-version";

const atom = { artist: "triples", season: "Atom01", onOffline: "online" } as const;
const cream02 = { artist: "triples", season: "Cream02", onOffline: "online" } as const;

const matches = (source: CompareWord, target: CompareWord, targetSlug = "a") =>
  isMatched(compareTargetOf([{ slug: targetSlug, word: target }]), "a", source);

describe("isMatched", () => {
  it.each<[CompareWord, CompareWord, boolean]>([
    ["any", "any", true],
    ["any", "original", true],
    ["any", "reprint", true],
    ["any", "new", true],
    ["original", "any", true],
    ["original", "original", true],
    ["original", "reprint", false],
    ["original", "new", false],
    ["reprint", "any", true],
    ["reprint", "original", false],
    ["reprint", "reprint", true],
    ["reprint", "new", false],
    ["new", "any", true],
    ["new", "original", false],
    ["new", "reprint", false],
    ["new", "new", true],
  ])("%s against %s", (source, target, expected) => {
    expect(matches(source, target)).toBe(expected);
  });

  it.each<CompareWord>(["any", "original", "reprint", "new"])(
    "never matches another collection: %s",
    (word) => {
      expect(matches(word, word, "b")).toBe(false);
    },
  );
});

describe("compareWord", () => {
  it("goes by collection alone where there is no reprint, for a new copy too", () => {
    expect(compareWord(cream02, null, null)).toBe("any");
    expect(compareWord(cream02, null, "original")).toBe("any");
  });

  it("takes the entry's own version, else its copy's", () => {
    expect(compareWord(atom, "reprint")).toBe("reprint");
    expect(compareWord(atom, null, "original")).toBe("original");
    expect(compareWord(atom, null, null)).toBe("new");
    expect(compareWord(atom, null)).toBe("any");
  });
});

describe("namedWords", () => {
  const entries = [
    { slug: "a", version: null },
    { slug: "a", version: "original" as const },
    { slug: "b", version: null },
  ];

  it("leaves out an Any beside an exact want", () => {
    expect(namedWords(entries, true)).toEqual([
      { slug: "a", word: "original" },
      { slug: "b", word: "any" },
    ]);
  });

  it("keeps both on a sale list", () => {
    expect(namedWords(entries, false).map(({ word }) => word)).toEqual(["any", "original", "any"]);
  });
});
