import { describe, expect, test } from "bun:test";

import { toIndexedArtist, validArtists, validOnlineTypes } from "@repo/cosmo/types/common";
import { canBeReprint, REPRINT_2026 } from "@repo/lib/reprint";

import { REPRINT_FACETS, reprintChoice, type ReprintSide } from "./trade-reprint";

test("the facets pick what canBeReprint takes", () => {
  const seasons = [...REPRINT_2026.seasons, "Atom02", "Ever02", "Spring25", "Summer25"];
  for (const artist of validArtists) {
    for (const season of seasons) {
      for (const onOffline of validOnlineTypes) {
        const picked =
          REPRINT_FACETS.artist.includes(artist) &&
          REPRINT_FACETS.season.includes(season) &&
          REPRINT_FACETS.on_offline.includes(onOffline);
        const can = canBeReprint({ artist: toIndexedArtist(artist), season, onOffline });
        expect([artist, season, onOffline, picked]).toEqual([artist, season, onOffline, can]);
      }
    }
  }
  const { member, class: classes, collection } = REPRINT_FACETS;
  expect([...member, ...classes, ...collection]).toEqual([]);
});

describe("reprintChoice", () => {
  const reprintable = ["a", "b", "c"];
  const sides: ReprintSide[] = [
    [1, "a"],
    [1, "b"],
    [2, "b"],
    [3, "c"],
    [4, "gone"],
  ];

  test("with no filter, every collection that can be a reprint", () => {
    expect(reprintChoice(null, null, reprintable, sides)).toEqual({
      slugs: ["a", "b", "c"],
      reprintLists: [1, 2, 3],
    });
  });

  test("a member filter keeps its collections that can be a reprint, and their lists", () => {
    expect(reprintChoice(["b", "cannot"], null, reprintable, sides)).toEqual({
      slugs: ["b"],
      reprintLists: [1, 2],
    });
  });

  test("a slug keeps that collection alone, within the filters", () => {
    expect(reprintChoice(null, "c", reprintable, sides)).toEqual({
      slugs: ["c"],
      reprintLists: [3],
    });
    expect(reprintChoice(["b"], "c", reprintable, sides).slugs).toEqual([]);
  });

  test("nothing left", () => {
    const none = { slugs: [], reprintLists: [] };
    expect(reprintChoice(["cannot"], null, reprintable, sides)).toEqual(none);
    expect(reprintChoice(null, "cannot", reprintable, sides)).toEqual(none);
  });
});
