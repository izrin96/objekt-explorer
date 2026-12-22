import { describe, expect, test } from "bun:test";

import { entryTiles, oldestFirst, wantTiles } from "./want-tiles";

const entry = (entryId: number, slug: string) => ({ entryId, slug });

describe("wantTiles", () => {
  test("keeps the order collections first appear in", () => {
    const tiles = wantTiles([entry(1, "b"), entry(2, "a"), entry(3, "c")]);
    expect(tiles.map(([lead]) => lead.slug)).toEqual(["b", "a", "c"]);
  });

  test("a collection wanted several times is one tile, its oldest entry leading", () => {
    const tiles = wantTiles([entry(1, "a"), entry(2, "b"), entry(5, "a"), entry(9, "a")]);
    expect(tiles.map((tile) => tile.map(({ entryId }) => entryId))).toEqual([[1, 5, 9], [2]]);
  });

  test("no entries make no tiles", () => {
    expect(wantTiles([])).toEqual([]);
  });
});

describe("entryTiles", () => {
  test("only a want list folds its copies", () => {
    const copies = [entry(1, "a"), entry(2, "a")];
    expect(entryTiles(copies, true)).toHaveLength(1);
    expect(entryTiles(copies, false)).toEqual([[copies[0]!], [copies[1]!]]);
  });
});

describe("oldestFirst", () => {
  test("a tile sorted newest first is led by the entry wantTiles picks", () => {
    const entries = [entry(1, "a"), entry(5, "a"), entry(9, "a")];
    expect(oldestFirst(entries.toReversed())).toEqual(wantTiles(entries)[0]!);
  });
});
