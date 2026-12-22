import { describe, expect, test } from "bun:test";

import { m } from "@/paraglide/messages";
import { check } from "@/test/check";

import { droppedText, stillWantedLines, stillWantedText } from "./still-wanted-lines";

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

describe("stillWantedText", () => {
  const objekt = "HaSeul 302Z";

  test("a collection wanted once, or from a server before counts, shows no number", () => {
    const once = m.offer_still_wanted({ objekt, list: "keepers" });
    check(stillWantedText(objekt, { ...KEEPERS, count: 1 })).toBe(once);
    check(stillWantedText(objekt, KEEPERS)).toBe(once);
  });

  test("a collection wanted several times shows how many", () => {
    check(stillWantedText(objekt, { ...KEEPERS, count: 3 })).toBe(
      m.offer_still_wanted_count({ objekt, list: "keepers", count: "3" }),
    );
  });
});

describe("droppedText", () => {
  test("nothing left on the list is removed", () => {
    check(droppedText("keepers", { removed: 3, left: 0 })).toBe(
      m.offer_still_wanted_removed({ list: "keepers" }),
    );
  });

  test("copies left on the list are a lower count", () => {
    check(droppedText("keepers", { removed: 1, left: 2 })).toBe(
      m.offer_still_wanted_lowered({ list: "keepers" }),
    );
  });

  test("nothing changed says nothing", () => {
    expect(droppedText("keepers", { removed: 0, left: 2 })).toBeNull();
  });
});
