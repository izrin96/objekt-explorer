import { describe, expect, test } from "bun:test";

import { toIndexedArtist, validArtists, validOnlineTypes } from "@repo/cosmo/types/common";
import { canBeReprint, REPRINT_2026 } from "@repo/lib/reprint";

import { listsHolding, REPRINT_FACETS, reprintChoice, type ReprintSide } from "./trade-reprint";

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
      reprints: sides.slice(0, 4),
    });
  });

  test("a member filter keeps its collections that can be a reprint, and their lists", () => {
    expect(reprintChoice(["b", "cannot"], null, reprintable, sides)).toEqual({
      slugs: ["b"],
      reprints: [
        [1, "b"],
        [2, "b"],
      ],
    });
  });

  test("a slug keeps that collection alone, within the filters", () => {
    expect(reprintChoice(null, "c", reprintable, sides)).toEqual({
      slugs: ["c"],
      reprints: [[3, "c"]],
    });
    expect(reprintChoice(["b"], "c", reprintable, sides).slugs).toEqual([]);
  });

  test("nothing left", () => {
    const none = { slugs: [], reprints: [] };
    expect(reprintChoice(["cannot"], null, reprintable, sides)).toEqual(none);
    expect(reprintChoice(null, "cannot", reprintable, sides)).toEqual(none);
  });
});

test("listsHolding names a list once, and only for a reprint of an asked collection", () => {
  const reprints: ReprintSide[] = [
    [1, "a"],
    [1, "b"],
    [2, "b"],
    [3, "c"],
  ];
  expect(listsHolding(reprints, ["a", "b", "other"])).toEqual([1, 2]);
  expect(listsHolding(reprints, [])).toEqual([]);
});
