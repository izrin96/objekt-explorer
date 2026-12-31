import { describe, expect, test } from "bun:test";

import { keepsVersion as tradeKeepsVersion } from "@repo/api/lib/trade-feed";
import { fromPartial } from "@total-typescript/shoehorn";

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

  test("a list and its post on Trade agree", () => {
    for (const entry of [reprintable, originalOnly])
      for (const version of [undefined, "original", "reprint"] as const)
        for (const chosen of ["original", "reprint"] as const)
          for (const role of ["want", "sale"] as const) {
            const onTrade = tradeKeepsVersion(
              role,
              fromPartial({ slug: entry.season, version, objektId: null }),
              { chosen, reprintable: new Set([reprintable.season]) },
            );
            expect(keepsVersion({ ...entry, version }, chosen, role === "want")).toBe(onTrade);
          }
  });
});
