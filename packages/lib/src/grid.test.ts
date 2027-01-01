import { describe, expect, test } from "bun:test";

import { GRID_NUMBERS, gridReward, gridSlot } from "./grid";

const objekt = (
  artist: "triples" | "artms" | "idntt",
  cls: string,
  collectionNo: string,
  season = "Cream01",
) => ({
  artist,
  class: cls,
  collectionNo,
  season,
  onOffline: collectionNo.endsWith("Z") ? ("online" as const) : ("offline" as const),
});

describe("gridSlot", () => {
  test.each(["triples", "artms"] as const)("%s has three editions of First", (artist) => {
    const editions = [101, 108, 109, 116, 117, 120].map(
      (n) => gridSlot(objekt(artist, "First", `${n}Z`))?.edition,
    );
    expect(editions).toEqual([1, 1, 2, 2, 3, 3]);
  });

  test("gives online and physical the same slot", () => {
    expect(gridSlot(objekt("triples", "First", "104Z"))).toEqual({ edition: 1, number: 104 });
    expect(gridSlot(objekt("triples", "First", "104A"))).toEqual({ edition: 1, number: 104 });
  });

  test("takes idntt's Basic 101 to 108", () => {
    for (const number of GRID_NUMBERS[1]) {
      expect(gridSlot(objekt("idntt", "Basic", `${number}Z`, "Summer26"))).toEqual({
        edition: 1,
        number,
      });
    }
    expect(gridSlot(objekt("idntt", "Basic", "109Z"))).toBeNull();
    expect(gridSlot(objekt("idntt", "First", "101Z"))).toBeNull();
  });

  test("has none for a Special, a Double or a Unit", () => {
    expect(gridSlot(objekt("triples", "Double", "301Z"))).toBeNull();
    expect(gridSlot(objekt("triples", "Unit", "601Z"))).toBeNull();
    expect(gridSlot(objekt("idntt", "Unit", "401Z"))).toBeNull();
    expect(gridSlot(objekt("triples", "Special", "201Z"))).toBeNull();
  });
});

describe("gridReward", () => {
  const rewards = (artist: "triples" | "artms" | "idntt", season: string, numbers: number[]) =>
    numbers.map((n) => gridReward(objekt(artist, "Special", `${n}Z`, season)));

  test("pairs the Specials by edition", () => {
    expect(rewards("triples", "Cream01", [201, 202, 203, 204, 205, 206])).toEqual([
      1, 1, 2, 2, 3, 3,
    ]);
  });

  test("gives tripleS Atom01's later editions 216 to 219", () => {
    expect(rewards("triples", "Atom01", [201, 202, 216, 217, 218, 219, 203])).toEqual([
      1,
      1,
      2,
      2,
      3,
      3,
      null,
    ]);
  });

  test("keeps ARTMS Atom01 on 203 to 206", () => {
    expect(rewards("artms", "Atom01", [203, 204, 205, 206])).toEqual([2, 2, 3, 3]);
  });

  test("gives idntt's 301Z and 302Z, and not its Event 201Z", () => {
    expect(rewards("idntt", "Summer26", [301, 302, 201])).toEqual([1, 1, null]);
  });

  test("leaves out an offline Special", () => {
    expect(gridReward(objekt("triples", "Special", "201A"))).toBeNull();
    expect(gridReward(objekt("idntt", "Special", "301A"))).toBeNull();
  });
});
