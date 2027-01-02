import { describe, expect, test } from "bun:test";

import { m } from "@/paraglide/messages";
import { check } from "@/test/check";

import {
  droppedText,
  removeText,
  stillWantedBoxes,
  stillWantedLines,
  stillWantedText,
} from "./still-wanted-lines";

const KEEPERS = { slug: "keep1", name: "keepers" };
const HUNT = { slug: "hunt1", name: "binary hunt" };

describe("stillWantedLines", () => {
  test("one line per collection and list", () => {
    expect(
      stillWantedLines([{ collectionSlug: "haseul-302z", wantedOn: [KEEPERS, HUNT] }]),
    ).toEqual([
      { collectionSlug: "haseul-302z", list: KEEPERS },
      { collectionSlug: "haseul-302z", list: HUNT },
    ]);
  });

  test("two copies of one collection make one line", () => {
    const leg = { collectionSlug: "haseul-302z", wantedOn: [KEEPERS] };
    expect(stillWantedLines([leg, leg])).toHaveLength(1);
  });

  test("a leg on no list, or from a server before the field, makes none", () => {
    expect(
      stillWantedLines([{ collectionSlug: "a", wantedOn: [] }, { collectionSlug: "b" }]),
    ).toEqual([]);
  });
});

describe("stillWantedBoxes", () => {
  const shape = (legs: Parameters<typeof stillWantedBoxes>[0]) =>
    stillWantedBoxes(legs).map((box) => [box.name, box.lines.map((line) => line.collectionSlug)]);

  test("one list with three objekts is one box", () => {
    const legs = ["a", "b", "c"].map((collectionSlug) => ({
      collectionSlug,
      wantedOn: [KEEPERS],
    }));
    expect(shape(legs)).toEqual([["keepers", ["a", "b", "c"]]]);
  });

  test("one objekt on two lists is in both boxes", () => {
    expect(shape([{ collectionSlug: "a", wantedOn: [KEEPERS, HUNT] }])).toEqual([
      ["binary hunt", ["a"]],
      ["keepers", ["a"]],
    ]);
  });

  test("boxes stand by the name's code units, then the slug, in every locale", () => {
    const wantedOn = [
      { slug: "b", name: "same" },
      { slug: "c", name: "a" },
      { slug: "a", name: "same" },
      { slug: "d", name: "Z" },
    ];
    const boxes = stillWantedBoxes([{ collectionSlug: "x", wantedOn }]);
    expect(boxes.map((box) => box.slug)).toEqual(["d", "c", "a", "b"]);
  });

  test("two versions of one objekt are two lines of one box", () => {
    const wantedOn = [
      { ...KEEPERS, version: "original" as const },
      { ...KEEPERS, version: "reprint" as const },
    ];
    expect(shape([{ collectionSlug: "a", wantedOn }])).toEqual([["keepers", ["a", "a"]]]);
  });
});

describe("stillWantedText", () => {
  const objekt = "HaSeul 302Z";

  test("a collection wanted once, or from a server before counts, is its name alone", () => {
    expect(stillWantedText(objekt, { ...KEEPERS, count: 1 })).toBe(objekt);
    expect(stillWantedText(objekt, KEEPERS)).toBe(objekt);
  });

  test("a collection wanted several times shows how many", () => {
    check(stillWantedText(objekt, { ...KEEPERS, count: 3 })).toBe(
      m.offer_still_wanted_times({ objekt, count: "3" }),
    );
  });

  test("a line for one version names it", () => {
    check(stillWantedText(objekt, { ...KEEPERS, version: "reprint" })).toBe(
      m.offer_picker_tile_name({ name: objekt, line: m.objekt_reprint() }),
    );
  });
});

describe("removeText", () => {
  test("says how many it takes off when more than one is wanted", () => {
    check(removeText({ ...KEEPERS, count: 3 })).toBe(
      m.offer_still_wanted_remove_all({ count: "3" }),
    );
    check(removeText({ ...KEEPERS, count: 1 })).toBe(m.offer_still_wanted_remove());
    check(removeText(KEEPERS)).toBe(m.offer_still_wanted_remove());
  });
});

describe("droppedText", () => {
  const haseul = { collectionSlug: "haseul-302z", list: KEEPERS };
  const removed = m.offer_still_wanted_removed({ list: "keepers" });
  const lowered = m.offer_still_wanted_lowered({ list: "keepers" });

  test("a collection no longer on the list is removed", () => {
    check(droppedText(haseul, { removed: 3, left: [] })).toBe(removed);
  });

  test("a collection still on the list has a lower count", () => {
    check(droppedText(haseul, { removed: 1, left: ["haseul-302z"] })).toBe(lowered);
  });

  test("any line of the box still held reads lowered, whichever was pressed", () => {
    const result = { removed: 2, left: ["heejin-301z"] };
    check(droppedText(haseul, result)).toBe(lowered);
  });

  test("a server before `left` took every copy off", () => {
    check(droppedText(haseul, { removed: 3 })).toBe(removed);
  });

  test("nothing changed says nothing", () => {
    expect(droppedText(haseul, { removed: 0, left: ["haseul-302z"] })).toBeNull();
  });
});
