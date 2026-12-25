import { afterEach, describe, expect, test } from "bun:test";

import type { ValidObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { overwriteGetLocale } from "@/paraglide/runtime";

import { objektNames, setNameOf } from "./set-name";

const objekt = (
  artist: ValidObjekt["artist"],
  season: string,
  member: string,
  collectionNo: string,
) =>
  fromPartial<ValidObjekt>({
    artist,
    season,
    member,
    collectionNo,
    slug: `${season}-${member.replaceAll(" ", "-")}-${collectionNo}`.toLowerCase(),
  });
const numbered = (
  artist: ValidObjekt["artist"],
  season: string,
  member: string,
  numbers: readonly (number | string)[],
) =>
  numbers.map((number) =>
    objekt(artist, season, member, typeof number === "number" ? `${number}Z` : number),
  );
const triples = (season: string, member: string, ...numbers: (number | string)[]) =>
  numbered("triples", season, member, numbers);

afterEach(() => overwriteGetLocale(() => "en"));

describe("setNameOf", () => {
  test("one member, one run", () => {
    expect(setNameOf(triples("Atom02", "Lynn", 104, 101, 103, 102))).toBe("Lynn A2 101Z–104Z");
  });

  test("more than two runs", () => {
    expect(setNameOf(triples("Ever01", "DaHyun", 317, 318, 319, 320, 333, 338, 341, 345))).toBe(
      "DaHyun E317Z–320Z, 333Z +3",
    );
  });

  test("several members, same numbers", () => {
    const members = ["Lynn", "Mayu", "Nien", "Kaede"];
    expect(setNameOf(members.flatMap((name) => triples("Divine01", name, 324, 325, 326)))).toBe(
      "4 members, D324Z–326Z",
    );
  });

  test("any other mix", () => {
    const mix = [...triples("Binary02", "Mayu", 343, 344), ...triples("Binary02", "Lynn", 361)];
    expect(setNameOf(mix)).toBe("Lynn B2 361Z +2");
  });

  test("two sets at the same price", () => {
    expect(setNameOf(triples("Atom02", "Mayu", 101, 102, 103, 104))).toBe("Mayu A2 101Z–104Z");
  });

  test("one objekt left the set", () => {
    expect(setNameOf(triples("Atom02", "Lynn", 101, 102, 103))).toBe("Lynn A2 101Z–103Z");
  });

  test("an idntt season", () => {
    expect(setNameOf(numbered("idntt", "Winter26", "YeJoon", [101, 102, 103, 104]))).toBe(
      "YeJoon W26 101Z–104Z",
    );
    expect(setNameOf(numbered("idntt", "Summer25", "YeJoon", [101, 103]))).toBe(
      "YeJoon Su25 101Z, 103Z",
    );
  });

  test("two seasons are both written", () => {
    const both = [...triples("Atom01", "Lynn", 101, 102), ...triples("Atom02", "Lynn", 103)];
    expect(setNameOf(both)).toBe("Lynn A101Z–102Z, A2 103Z");
  });

  test("a letter other than Z stays", () => {
    expect(setNameOf(triples("Atom01", "Lynn", "101A", "102A", 101))).toBe("Lynn A101A–102A, 101Z");
  });

  test("a combined unit", () => {
    expect(setNameOf(triples("Atom02", "S11 X S14", 101, 102))).toBe("S11 X S14 A2 101Z–102Z");
  });

  test("Korean and Japanese", () => {
    const same = ["Lynn", "Mayu"].flatMap((name) => triples("Divine01", name, 324, 325, 327));
    overwriteGetLocale(() => "ko");
    expect(setNameOf(same)).toBe("멤버 2명, D324Z–325Z, 327Z");
    overwriteGetLocale(() => "ja");
    expect(setNameOf(same)).toBe("メンバー2人、D324Z–325Z, 327Z");
  });
});

describe("objektNames", () => {
  const four = triples("Atom02", "Lynn", 104, 101, 103, 102);

  test("names all of them, in the order a set's name goes", () => {
    expect(objektNames(four)).toBe("Lynn A2 101Z, Lynn A2 102Z, Lynn A2 103Z, Lynn A2 104Z");
  });

  test("counts those past the limit", () => {
    expect(objektNames(four, 2)).toBe("Lynn A2 101Z, Lynn A2 102Z, +2");
    expect(objektNames(four, 4)).toBe(objektNames(four));
  });
});
