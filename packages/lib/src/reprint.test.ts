import { describe, expect, test } from "bun:test";

import { canBeReprint, copyKeys, copyVersion, wantKey } from "./reprint";

describe("canBeReprint", () => {
  const seasons = ["Atom01", "Binary01", "Cream01", "Divine01", "Ever01"];

  test.each(["triples", "artms"] as const)("takes every season sold again for %s", (artist) => {
    for (const season of seasons) {
      expect(canBeReprint({ artist, season, onOffline: "online" })).toBe(true);
    }
  });

  test("refuses idntt, offline objekts and later seasons", () => {
    expect(canBeReprint({ artist: "idntt", season: "Atom01", onOffline: "online" })).toBe(false);
    expect(canBeReprint({ artist: "triples", season: "Atom01", onOffline: "offline" })).toBe(false);
    expect(canBeReprint({ artist: "triples", season: "Atom02", onOffline: "online" })).toBe(false);
    expect(canBeReprint({ artist: "artms", season: "Cream02", onOffline: "online" })).toBe(false);
  });
});

describe("copyVersion", () => {
  const since = 1_000;

  test("a marked copy is a reprint, however new", () => {
    expect(copyVersion({ reprint: true, mintedAt: 1 }, since)).toBe("reprint");
    expect(copyVersion({ reprint: true, mintedAt: 5_000 }, since)).toBe("reprint");
  });

  test("an unmarked copy is an original only once the marking has passed it", () => {
    expect(copyVersion({ reprint: false, mintedAt: 999 }, since)).toBe("original");
    expect(copyVersion({ reprint: false, mintedAt: 1_000 }, since)).toBeNull();
    expect(copyVersion({ reprint: false, mintedAt: 1_001 }, since)).toBeNull();
  });
});

describe("a want against a copy", () => {
  const slug = "binary01-jiwoo-107z";

  test.each([
    [null, "original", true],
    [null, "reprint", true],
    [null, null, true],
    ["original", "original", true],
    ["original", "reprint", false],
    ["original", null, false],
    ["reprint", "original", false],
    ["reprint", "reprint", true],
    ["reprint", null, false],
  ] as const)("a want of %p and a copy of %p: %p", (want, copy, fits) => {
    expect(copyKeys(slug, copy).includes(wantKey(slug, want))).toBe(fits);
  });
});
