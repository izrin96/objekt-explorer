import { describe, expect, test } from "bun:test";

import { canBeReprint } from "./reprint";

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
