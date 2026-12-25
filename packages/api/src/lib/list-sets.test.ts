import { describe, expect, test } from "bun:test";

import { isWhole, needsFix, type SetRow, settleSets } from "./list-sets";

const row = (id: number, size: number): SetRow => ({ id, listId: 1, size, price: 9, asks: null });
let entryId = 0;
const entry = (setId: number | null, tradeable = true) => ({ id: ++entryId, setId, tradeable });
const settle = (rows: SetRow[], entries: ReturnType<typeof entry>[]) =>
  settleSets(rows, entries, (e) => e.tradeable);

describe("settleSets", () => {
  test("a set with all its objekts is whole", () => {
    const set = settle([row(1, 3)], [entry(1), entry(1), entry(1)]).get(1)!;
    expect(set).toEqual({ ...row(1, 3), left: 3, missing: 0, gone: new Set() });
    expect(isWhole(set)).toBe(true);
    expect(needsFix(set)).toBe(false);
  });

  test("an objekt that left the list is missing", () => {
    const set = settle([row(1, 3)], [entry(1), entry(1)]).get(1)!;
    expect(set).toMatchObject({ left: 2, missing: 1, gone: new Set() });
    expect(isWhole(set)).toBe(false);
    expect(needsFix(set)).toBe(true);
  });

  test("an objekt on the list that can't be traded is missing", () => {
    const stuck = entry(1, false);
    const set = settle([row(1, 3)], [entry(1), entry(1), stuck]).get(1)!;
    expect(set).toMatchObject({ left: 2, missing: 1, gone: new Set([stuck.id]) });
  });

  test("one gone and one that can't be traded are both missing", () => {
    const stuck = entry(1, false);
    const set = settle([row(1, 3)], [entry(1), stuck]).get(1)!;
    expect(set).toMatchObject({ left: 1, missing: 2, gone: new Set([stuck.id]) });
    expect(needsFix(set)).toBe(true);
  });

  test("a set with nothing left needs no fix", () => {
    const set = settle([row(1, 2)], [entry(1, false), entry(1, false)]).get(1)!;
    expect(set).toMatchObject({ left: 0, missing: 2 });
    expect(isWhole(set)).toBe(false);
    expect(needsFix(set)).toBe(false);
  });

  test("a row with no entries has nothing left", () => {
    expect(settle([row(1, 2)], []).get(1)).toMatchObject({ left: 0, missing: 2 });
  });

  test("two sets are counted apart", () => {
    const sets = settle([row(1, 2), row(2, 3)], [entry(1), entry(2), entry(1), entry(2)]);
    expect(sets.get(1)).toMatchObject({ left: 2, missing: 0 });
    expect(sets.get(2)).toMatchObject({ left: 2, missing: 1 });
  });

  test("loose entries count in no set", () => {
    const sets = settle([row(1, 2)], [entry(null), entry(1), entry(null)]);
    expect([...sets.keys()]).toEqual([1]);
    expect(sets.get(1)).toMatchObject({ left: 1, missing: 1 });
  });
});
