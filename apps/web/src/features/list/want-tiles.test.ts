import { describe, expect, test } from "bun:test";

import { ratioTargets } from "./ratio-text";
import {
  countTargets,
  entryTiles,
  firstPerSlug,
  oldestFirst,
  wantCellKey,
  wantTiles,
} from "./want-tiles";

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

describe("two versions of one collection", () => {
  const want = (entryId: number, version?: "original" | "reprint") => ({
    ...entry(entryId, "a"),
    collectionId: "c",
    version,
  });
  const wants = [want(1, "original"), want(2, "reprint"), want(3, "reprint")];

  test("are two tiles, each with its own copies", () => {
    expect(wantTiles(wants).map((tile) => tile.map(({ entryId }) => entryId))).toEqual([
      [1],
      [2, 3],
    ]);
    expect(wantCellKey(wants[0]!)).not.toBe(wantCellKey(wants[1]!));
  });

  test("an action on one tile leaves the other", () => {
    expect(ratioTargets([wants[1]!], wants, true)).toEqual([wants[1]!, wants[2]!]);
  });

  test("Set count names each tile's version", () => {
    expect(countTargets(wantTiles([...wants, { ...want(4), slug: "b" }]))).toEqual({
      collectionSlugs: ["b"],
      original: ["a"],
      reprint: ["a"],
    });
  });

  test("Add to list takes the collection once", () => {
    expect(firstPerSlug(wants)).toEqual([wants[0]!]);
  });
});
