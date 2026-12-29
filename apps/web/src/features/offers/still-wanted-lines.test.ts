import { describe, expect, test } from "bun:test";

import { m } from "@/paraglide/messages";
import { check } from "@/test/check";

import { droppedText, removeText, stillWantedLines, stillWantedText } from "./still-wanted-lines";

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

describe("a line for one version", () => {
  const rs = { ...KEEPERS, version: "reprint" as const };
  const original = { ...KEEPERS, version: "original" as const };

  test("two versions on one list are two lines", () => {
    const leg = { collectionSlug: "haseul-302z", wantedOn: [original, rs] };
    expect(stillWantedLines([leg, leg])).toHaveLength(2);
  });

  test("the line names the version", () => {
    const objekt = m.offer_picker_tile_name({ name: "HaSeul 302Z", line: m.objekt_reprint() });
    check(stillWantedText("HaSeul 302Z", rs)).toBe(
      m.offer_still_wanted({ objekt, list: "keepers" }),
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

  test("Always on two lines speaks of the one pressed", () => {
    const heejin = { collectionSlug: "heejin-301z", list: KEEPERS };
    const result = { removed: 2, left: ["heejin-301z"] };
    check(droppedText(haseul, result)).toBe(removed);
    check(droppedText(heejin, result)).toBe(lowered);
  });

  test("a server before `left` took every copy off", () => {
    check(droppedText(haseul, { removed: 3 })).toBe(removed);
  });

  test("nothing changed says nothing", () => {
    expect(droppedText(haseul, { removed: 0, left: ["haseul-302z"] })).toBeNull();
  });
});
