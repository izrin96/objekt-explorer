import { describe, expect, test } from "bun:test";

import { compareSetSlugs, setNameParts } from "./set-name";

const numbered = (season: string, member: string, from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => `${season}-${member}-${from + i}z`);
const run = (first: string, last = first) => ({ first, last });

describe("setNameParts", () => {
  test("one member, one run", () => {
    expect(setNameParts(numbered("atom02", "lynn", 101, 104).toReversed())).toEqual({
      members: 1,
      first: "atom02-lynn-101z",
      runs: [run("atom02-lynn-101z", "atom02-lynn-104z")],
      rest: 0,
    });
  });

  test("past two runs, the rest is counted", () => {
    const slugs = [...numbered("ever01", "dahyun", 317, 320), "ever01-dahyun-333z"];
    const more = ["ever01-dahyun-338z", "ever01-dahyun-341z", "ever01-dahyun-345z"];
    expect(setNameParts([...more, ...slugs])).toEqual({
      members: 1,
      first: "ever01-dahyun-317z",
      runs: [run("ever01-dahyun-317z", "ever01-dahyun-320z"), run("ever01-dahyun-333z")],
      rest: 3,
    });
  });

  test("several members with the same numbers", () => {
    const slugs = ["lynn", "mayu", "nien", "kaede"].flatMap((m) =>
      numbered("divine01", m, 324, 326),
    );
    expect(setNameParts(slugs)).toEqual({
      members: 4,
      first: "divine01-kaede-324z",
      runs: [run("divine01-kaede-324z", "divine01-kaede-326z")],
      rest: 0,
    });
  });

  test("any other mix is its first objekt and a count", () => {
    expect(
      setNameParts(["binary02-mayu-344z", "binary02-lynn-361z", "binary02-mayu-343z"]),
    ).toEqual({ members: 2, first: "binary02-lynn-361z", runs: [], rest: 2 });
  });

  test("members with the same numbers in three runs are a mix", () => {
    const slugs = ["lynn", "mayu"].flatMap((m) => [
      `atom02-${m}-101z`,
      `atom02-${m}-103z`,
      `atom02-${m}-105z`,
    ]);
    expect(setNameParts(slugs)).toMatchObject({ members: 2, runs: [], rest: 5 });
  });

  test("the sets of two members at one price are told apart", () => {
    const lynn = setNameParts(numbered("atom02", "lynn", 101, 104));
    const mayu = setNameParts(numbered("atom02", "mayu", 101, 104));
    expect(lynn.first).toBe("atom02-lynn-101z");
    expect(mayu.first).toBe("atom02-mayu-101z");
  });

  test("an objekt that left the set shortens the run", () => {
    expect(setNameParts(numbered("atom02", "lynn", 101, 103))).toMatchObject({
      runs: [run("atom02-lynn-101z", "atom02-lynn-103z")],
      rest: 0,
    });
  });

  test("a second copy is never in a run", () => {
    expect(
      setNameParts([...numbered("atom02", "lynn", 101, 103), "atom02-lynn-102z"]),
    ).toMatchObject({ runs: [run("atom02-lynn-101z", "atom02-lynn-103z")], rest: 1 });
    const both = ["lynn", "mayu"].flatMap((m) => numbered("atom02", m, 101, 102));
    expect(setNameParts([...both, "atom02-mayu-101z"])).toMatchObject({
      members: 2,
      runs: [run("atom02-lynn-101z", "atom02-lynn-102z")],
      rest: 1,
    });
  });

  test("online and offline numbers are runs of their own", () => {
    expect(setNameParts(["atom02-lynn-101z", "atom02-lynn-101a"])).toMatchObject({
      runs: [run("atom02-lynn-101a"), run("atom02-lynn-101z")],
      rest: 0,
    });
    const both = [101, 102, 103].flatMap((no) => [`atom02-lynn-${no}z`, `atom02-lynn-${no}a`]);
    expect(setNameParts(both)).toMatchObject({
      runs: [
        run("atom02-lynn-101a", "atom02-lynn-103a"),
        run("atom02-lynn-101z", "atom02-lynn-103z"),
      ],
      rest: 0,
    });
  });

  test("a run ends with its season", () => {
    expect(
      setNameParts([
        ...numbered("atom02", "lynn", 103, 104),
        ...numbered("atom01", "lynn", 101, 102),
      ]),
    ).toMatchObject({
      members: 1,
      runs: [
        run("atom01-lynn-101z", "atom01-lynn-102z"),
        run("atom02-lynn-103z", "atom02-lynn-104z"),
      ],
      rest: 0,
    });
  });

  test("a member whose slug holds hyphens is one member", () => {
    expect(setNameParts(numbered("spring25", "kim-do-hun", 101, 102))).toEqual({
      members: 1,
      first: "spring25-kim-do-hun-101z",
      runs: [run("spring25-kim-do-hun-101z", "spring25-kim-do-hun-102z")],
      rest: 0,
    });
  });

  test("slugs of another shape are a mix", () => {
    expect(setNameParts(["odd-b", "odd-a"])).toEqual({
      members: 2,
      first: "odd-a",
      runs: [],
      rest: 1,
    });
  });
});

describe("compareSetSlugs", () => {
  const inOrder = (slugs: string[]) =>
    expect(slugs.toReversed().toSorted(compareSetSlugs)).toEqual(slugs);

  test("member before season, season before number, number before letter", () => {
    inOrder([
      "atom02-lynn-101a",
      "atom02-lynn-101z",
      "atom02-lynn-102a",
      "binary02-lynn-101z",
      "atom01-mayu-101z",
    ]);
  });

  test("a round before the next round, whatever its letter", () => {
    inOrder(["atom01-lynn-101z", "binary01-lynn-101z", "atom02-lynn-101z"]);
  });

  test("the seasons of a year in the order they come", () => {
    inOrder([
      "spring25-ian-101z",
      "summer25-ian-101z",
      "autumn25-ian-101z",
      "winter26-ian-101z",
      "spring26-ian-101z",
      "autumn26-ian-101z",
      "cool27-ian-101z",
      "spring27-ian-101z",
    ]);
  });
});
