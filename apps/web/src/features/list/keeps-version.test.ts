import { describe, expect, test } from "bun:test";

import { keepsVersion } from "./keeps-version";

const reprintable = { artist: "triples", season: "Atom01", onOffline: "online" } as const;
const originalOnly = { ...reprintable, season: "Cream02" } as const;

describe("keepsVersion", () => {
  test.each([
    ["says Original", { ...reprintable, version: "original" } as const, true, false],
    ["says RS", { ...reprintable, version: "reprint" } as const, false, true],
    ["can't be a reprint", originalOnly, true, false],
  ])("an entry that %s, on either list", (_, entry, original, reprint) => {
    for (const onWantList of [true, false]) {
      expect(keepsVersion(entry, "original", onWantList)).toBe(original);
      expect(keepsVersion(entry, "reprint", onWantList)).toBe(reprint);
    }
  });

  test("a want for Any stays under both", () => {
    expect(keepsVersion(reprintable, "original", true)).toBe(true);
    expect(keepsVersion(reprintable, "reprint", true)).toBe(true);
  });

  test("a sale entry with no version said stays under neither", () => {
    expect(keepsVersion(reprintable, "original", false)).toBe(false);
    expect(keepsVersion(reprintable, "reprint", false)).toBe(false);
  });
});
