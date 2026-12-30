import { describe, expect, test } from "bun:test";

import { anyRatioOf, entryCovering } from "./offer-entry-ratio";

const LYNN = "lynn-301a";
const entry = (listSlug: string, objektId: string | null, ratio: number | null = null) => ({
  listSlug,
  objektId,
  ratio,
  collectionSlug: LYNN,
  hideSerial: false,
});
const copy = (id: string, slug = LYNN) => ({ id, slug });

describe("entryCovering", () => {
  test("the entry naming a copy beats the whole-collection one, whichever came first", () => {
    const covering = entryCovering([entry("doubles", null, 3), entry("doubles", "12", 2)]);
    expect(covering("doubles", copy("12"))?.ratio).toBe(2);
    expect(covering("doubles", copy("40"))?.ratio).toBe(3);
  });

  test("a copy on two lists has each list's own entry", () => {
    const covering = entryCovering([entry("doubles", "12", 2), entry("grails", "12")]);
    expect(covering("doubles", copy("12"))?.ratio).toBe(2);
    expect(covering("grails", copy("12"))?.ratio).toBeNull();
  });

  test("a copy the list does not cover", () => {
    const covering = entryCovering([entry("doubles", "12", 2)]);
    expect(covering("doubles", copy("40"))).toBeUndefined();
    expect(covering("grails", copy("12"))).toBeUndefined();
    expect(covering("doubles", copy("12", "kaede-105z"))).toBeUndefined();
  });
});

describe("anyRatioOf", () => {
  const ratioOn = (entries: ReturnType<typeof entry>[], ids: string[]) => {
    const covering = entryCovering(entries);
    return anyRatioOf(
      (of) => covering("doubles", of),
      ids.map((id) => copy(id)),
    );
  };

  test("copies that agree", () => {
    expect(ratioOn([entry("doubles", "1", 2), entry("doubles", "2", 2)], ["1", "2"])).toEqual({
      ratio: 2,
    });
    expect(ratioOn([entry("doubles", null, 2)], ["1", "2"])).toEqual({ ratio: 2 });
  });

  test("copies that differ, one with no ratio counting as different", () => {
    const three = [entry("doubles", "1", 2), entry("doubles", "2", 3), entry("doubles", "3")];
    expect(ratioOn(three, ["1", "2", "3"])).toEqual({ ratioVaries: true });
    expect(ratioOn(three, ["1", "3"])).toEqual({ ratioVaries: true });
  });

  test("an own 1 on a post with a ratio is one, and differs from a copy that follows it", () => {
    const two = [entry("doubles", "1", 1), entry("doubles", "2")];
    expect(ratioOn(two, ["1"])).toEqual({ ratio: 1 });
    expect(ratioOn(two, ["1", "2"])).toEqual({ ratioVaries: true });
  });

  test("no ratio, and no copy", () => {
    expect(ratioOn([entry("doubles", null)], ["1", "2"])).toEqual({});
    expect(ratioOn([entry("doubles", null, 2)], [])).toEqual({});
  });

  test("a copy the list does not cover is left out", () => {
    expect(ratioOn([entry("doubles", "1", 2)], ["1", "9"])).toEqual({ ratio: 2 });
  });
});
