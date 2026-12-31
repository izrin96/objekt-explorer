import { describe, expect, test } from "bun:test";

import {
  activeNearOf,
  isTradeRole,
  matchedRules,
  matchesBody,
  offersVersion,
  rulesOnly,
} from "./list-view-rules";

const near = {
  slugs: new Set(["a"]),
  listIdsOf: { a: [3, 4] },
  side: { verb: "sell" as const },
};
const list = { listType: "want", name: "Mine", user: { name: "Ann" }, profileAddress: null };

describe("isTradeRole", () => {
  test("have, want and sale only", () => {
    expect(["have", "want", "sale", "other"].map(isTradeRole)).toEqual([true, true, true, false]);
  });
});

describe("offersVersion", () => {
  const reprintable = { artist: "triples", season: "Atom01", onOffline: "online" } as const;
  const originalOnly = { ...reprintable, season: "Cream02" } as const;
  const unbound = (listType: string) => ({ listType, isProfileBind: false });

  test("a bound list always, its entries still loading too", () => {
    expect(offersVersion({ listType: "have", isProfileBind: true }, [])).toBe(true);
  });

  test("a want list when one of its wants can be a reprint", () => {
    expect(offersVersion(unbound("want"), [originalOnly, reprintable])).toBe(true);
    expect(offersVersion(unbound("want"), [originalOnly])).toBe(false);
  });

  test("an unbound sale list when an entry says its version", () => {
    const says = { ...reprintable, version: "original" } as const;
    expect(offersVersion(unbound("sale"), [reprintable, says])).toBe(true);
    expect(offersVersion(unbound("sale"), [reprintable])).toBe(false);
  });
});

describe("rulesOnly", () => {
  const page = { rules: ["rule"], entries: [], comparing: false, scopeNarrowed: false };

  test("rules and no objekt added by hand", () => {
    expect(rulesOnly(page)).toBe(true);
  });

  test("an objekt added by hand, or no rules", () => {
    expect(rulesOnly({ ...page, entries: ["objekt"] })).toBe(false);
    expect(rulesOnly({ ...page, rules: [] })).toBe(false);
  });

  test("not known while either is still loading", () => {
    expect(rulesOnly({ ...page, rules: undefined })).toBe(false);
    expect(rulesOnly({ ...page, entries: undefined })).toBe(false);
  });

  test("a comparison, or an artist choice that may hide objekts", () => {
    expect(rulesOnly({ ...page, comparing: true })).toBe(false);
    expect(rulesOnly({ ...page, scopeNarrowed: true })).toBe(false);
  });
});

describe("matchedRules", () => {
  test("each match gets its rule, in the matches' order", () => {
    const rules = [
      { id: 1, name: "a" },
      { id: 2, name: "b" },
      { id: 3, name: "c" },
    ];
    expect(matchedRules([{ ruleId: 3 }, { ruleId: 1 }], rules)).toEqual([
      { ruleId: 3, rule: { id: 3, name: "c" } },
      { ruleId: 1, rule: { id: 1, name: "a" } },
    ]);
  });

  test("a match whose rule the page doesn't hold is left out", () => {
    expect(matchedRules([{ ruleId: 9 }], [{ id: 1 }])).toEqual([]);
  });
});

describe("matchesBody", () => {
  const page = {
    matched: new Set<string>(),
    rulesMatched: 0,
    objekts: [{ slug: "b" }],
    shown: 0,
    hasRules: false,
    scopeNarrowed: false,
  };

  test("off, or still loading", () => {
    expect(matchesBody({ ...page, matched: null })).toBeNull();
  });

  test("no objekt and no rule matches", () => {
    expect(matchesBody(page)).toBe("nothing-matches");
    expect(matchesBody({ ...page, hasRules: true })).toBe("nothing-matches");
    expect(matchesBody({ ...page, hasRules: true, objekts: [] })).toBe("nothing-matches");
  });

  const matched = new Set(["a"]);

  test("an objekt matches", () => {
    expect(matchesBody({ ...page, matched, shown: 1 })).toBeNull();
  });

  test("the filters hide every objekt that matches", () => {
    const hidden = { ...page, matched, objekts: [{ slug: "a" }, { slug: "b" }] };
    expect(matchesBody(hidden)).toBe("filters-hide");
    expect(matchesBody({ ...hidden, scopeNarrowed: true })).toBe("filters-hide");
    expect(matchesBody({ ...hidden, hasRules: true, rulesMatched: 1 })).toBe("filters-hide");
  });

  test("the artist choice hides every objekt that matches, or the whole list", () => {
    const narrowed = { ...page, matched, scopeNarrowed: true };
    expect(matchesBody(narrowed)).toBe("artists-hide");
    expect(matchesBody({ ...narrowed, objekts: [] })).toBe("artists-hide");
  });

  test("a match the page's older entries don't hold", () => {
    expect(matchesBody({ ...page, matched })).toBe("list-behind");
    expect(matchesBody({ ...page, matched, hasRules: true, objekts: [] })).toBe("list-behind");
  });

  test("a list with nothing on it keeps its own empty state", () => {
    expect(matchesBody({ ...page, objekts: [] })).toBeNull();
  });

  test("only the rules match", () => {
    expect(matchesBody({ ...page, hasRules: true, rulesMatched: 1 })).toBe("rules-match");
    expect(matchesBody({ ...page, hasRules: true, rulesMatched: 1, objekts: [] })).toBeNull();
  });
});

describe("activeNearOf", () => {
  test("a near card gets the drawer's note", () => {
    expect(activeNearOf({ slug: "a" }, near, list)).toEqual({
      verb: "sell",
      role: "want",
      theirList: "Mine",
      myListIds: [3, 4],
      person: "Ann",
    });
  });

  test("not near, no card, no near section or a list without a trade role gives nothing", () => {
    expect(activeNearOf({ slug: "b" }, near, list)).toBeNull();
    expect(activeNearOf(null, near, list)).toBeNull();
    expect(activeNearOf({ slug: "a" }, null, list)).toBeNull();
    expect(activeNearOf({ slug: "a" }, near, { ...list, listType: "x" })).toBeNull();
  });

  test("a person without a name is the truncated address", () => {
    const address = "0x1234567890abcdef1234567890abcdef12345678";
    const note = activeNearOf({ slug: "a" }, near, {
      ...list,
      user: null,
      profileAddress: address,
    });
    expect(note?.person).toBeTruthy();
    expect(note?.person).not.toBe(address);
  });

  test("no name and no address leaves the person out", () => {
    expect(activeNearOf({ slug: "a" }, near, { ...list, user: null })?.person).toBeUndefined();
  });
});
