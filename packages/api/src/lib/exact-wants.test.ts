import { describe, expect, test } from "bun:test";

import { exactWantsOf, isCovered, wantKeysOf } from "./exact-wants";

const JIWOO = "binary01-jiwoo-107z";
const LYNN = "atom01-lynn-101z";
const HUNT = 1;
const KEEPERS = 2;

describe("exact wants", () => {
  test("a version chosen by hand leaves out the rule's Any on the same list", () => {
    const byHand = { listId: HUNT, slug: JIWOO, version: "original" as const };
    const byRule = { listId: HUNT, slug: JIWOO, version: null };
    const exact = exactWantsOf([byRule, byHand]);

    expect(wantKeysOf(exact, HUNT, JIWOO)).toEqual([`${JIWOO}#original`]);
    expect(isCovered(exact, byRule)).toBe(true);
    expect(isCovered(exact, byHand)).toBe(false);
  });

  test("another list, and another collection, keep their Any", () => {
    const exact = exactWantsOf([{ listId: HUNT, slug: JIWOO, version: "original" }]);

    expect(wantKeysOf(exact, KEEPERS, JIWOO)).toEqual([JIWOO]);
    expect(wantKeysOf(exact, HUNT, LYNN)).toEqual([LYNN]);
    expect(isCovered(exact, { listId: KEEPERS, slug: JIWOO, version: null })).toBe(false);
  });

  test("both versions on one list, however often each is wanted", () => {
    const exact = exactWantsOf([
      { listId: HUNT, slug: JIWOO, version: "original" },
      { listId: HUNT, slug: JIWOO, version: "reprint" },
      { listId: HUNT, slug: JIWOO, version: "reprint" },
    ]);

    expect(wantKeysOf(exact, HUNT, JIWOO)).toEqual([`${JIWOO}#original`, `${JIWOO}#reprint`]);
  });
});
