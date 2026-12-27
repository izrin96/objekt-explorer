import { describe, expect, test } from "bun:test";

import { refreshOpened, everyCopyOf } from "./opened-entries";

const entry = (entryId: number, slug: string, price = 5) => ({ entryId, slug, price });
const opened = [entry(1, "a")];

describe("refreshOpened", () => {
  test("takes new values, and no copy added since", () => {
    expect(refreshOpened(opened, [entry(1, "a", 9), entry(2, "a")])).toEqual([entry(1, "a", 9)]);
  });

  test("keeps an entry that left the page", () => {
    expect(refreshOpened(opened, [entry(2, "a")])).toEqual(opened);
  });
});

describe("everyCopyOf", () => {
  test("holds a copy added while the drawer is open, so Remove takes it too", () => {
    const onPage = [entry(1, "a"), entry(2, "a"), entry(3, "b")];
    expect(everyCopyOf(opened, onPage)).toEqual([entry(1, "a"), entry(2, "a")]);
  });

  test("starts with the opened ones, in the card's order", () => {
    const card = [entry(2, "a"), entry(1, "a")];
    const onPage = [entry(1, "a"), entry(2, "a", 9), entry(3, "a")];
    expect(everyCopyOf(card, onPage)).toEqual([entry(2, "a", 9), entry(1, "a"), entry(3, "a")]);
  });

  test("drops an opened copy that left the page", () => {
    expect(everyCopyOf([entry(1, "a"), entry(2, "a")], [entry(2, "a")])).toEqual([entry(2, "a")]);
  });

  test("keeps what was opened once none is on the page", () => {
    expect(everyCopyOf(opened, [entry(3, "b")])).toEqual(opened);
  });
});
