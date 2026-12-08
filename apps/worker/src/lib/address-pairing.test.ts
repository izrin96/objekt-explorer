import { describe, expect, test } from "bun:test";

import {
  applyNicknamePairs,
  manyToOne,
  nicknamePairs,
  pairByObjekts,
  parseNicknamePairs,
} from "./address-pairing";

const a = (n: number | string) => `0x${String(n).padStart(40, "0")}`;
const SPIN = a("d3d5");
const NULL = a(0);
const RESERVED = new Set([SPIN, NULL]);

describe("pairByObjekts", () => {
  test("both tokens in one Base wallet give an entry", () => {
    const result = pairByObjekts([{ owner: a(1), low: a(101), high: a(101) }], RESERVED);
    expect(result.entries.get(a(1))).toEqual({ base: a(101), source: "objekt" });
    expect(result.agreed).toBe(1);
  });

  test("one token on Base is enough, and is counted apart", () => {
    const result = pairByObjekts([{ owner: a(1), low: null, high: a(101) }], RESERVED);
    expect(result.entries.get(a(1))?.base).toBe(a(101));
    expect(result.onlyOneOnBase).toBe(1);
  });

  test("a split is resolved to the side no other wallet owns", () => {
    // spec: A's 10548788 is in A2, its 9646365 in C2, and C2 is C's new wallet
    const result = pairByObjekts(
      [
        { owner: a(1), low: a(102), high: a(101) },
        { owner: a(2), low: a(102), high: a(102) },
      ],
      RESERVED,
    );
    expect(result.entries.get(a(1))?.base).toBe(a(101));
    expect(result.resolved).toEqual([{ owner: a(1), chosen: a(101), other: a(102) }]);
  });

  test("a split where neither side is taken gives no entry", () => {
    const result = pairByObjekts([{ owner: a(1), low: a(101), high: a(102) }], RESERVED);
    expect(result.entries.has(a(1))).toBe(false);
    expect(result.ambiguous).toEqual([{ owner: a(1), low: a(101), high: a(102) }]);
  });

  test("a split where both sides are taken gives no entry", () => {
    const result = pairByObjekts(
      [
        { owner: a(1), low: a(101), high: a(102) },
        { owner: a(2), low: a(101), high: a(101) },
        { owner: a(3), low: a(102), high: a(102) },
      ],
      RESERVED,
    );
    expect(result.entries.has(a(1))).toBe(false);
    expect(result.ambiguous).toHaveLength(1);
  });

  test("a resolved split never settles another split", () => {
    const result = pairByObjekts(
      [
        { owner: a(1), low: a(101), high: a(102) },
        { owner: a(2), low: a(101), high: a(103) },
        { owner: a(3), low: a(102), high: a(102) },
      ],
      RESERVED,
    );
    expect(result.entries.get(a(1))?.base).toBe(a(101));
    // a(101) is a(1)'s by resolution only, so a(2) stays open
    expect(result.ambiguous.map((x) => x.owner)).toEqual([a(2)]);
  });

  test("nothing on Base gives no entry", () => {
    const result = pairByObjekts([{ owner: a(1), low: null, high: null }], RESERVED);
    expect(result.entries.size).toBe(0);
    expect(result.nothingOnBase).toEqual([a(1)]);
  });

  test("spin, null and the wallet itself are never values", () => {
    const result = pairByObjekts(
      [
        { owner: a(1), low: SPIN, high: SPIN },
        { owner: a(2), low: a(2), high: a(2) },
        { owner: a(3), low: SPIN, high: a(103) },
        { owner: SPIN, low: a(104), high: a(104) },
      ],
      RESERVED,
    );
    expect([...result.entries]).toEqual([[a(3), { base: a(103), source: "objekt" }]]);
    expect(result.rejected.map((r) => r.reason)).toEqual(["reserved", "self", "reserved"]);
  });
});

describe("nicknamePairs", () => {
  test("a nickname that moved pairs its addresses, case-insensitively", () => {
    const result = nicknamePairs(
      [
        [a(1), "Rin"],
        [a(2), "stay"],
      ],
      [
        [a(101), "rin"],
        [a(2), "stay"],
      ],
    );
    expect([...result.pairs]).toEqual([[a(1), a(101)]]);
  });

  test("a nickname at two addresses on either side pairs nothing", () => {
    const result = nicknamePairs(
      [
        [a(1), "x"],
        [a(2), "x"],
        [a(3), "y"],
      ],
      [
        [a(101), "y"],
        [a(102), "y"],
      ],
    );
    expect(result.pairs.size).toBe(0);
    expect(result.ambiguousBefore).toBe(1);
    expect(result.ambiguousNow).toBe(1);
  });

  test("a nickname found nowhere now is counted as gone", () => {
    expect(nicknamePairs([[a(1), "x"]], []).gone).toBe(1);
  });
});

describe("applyNicknamePairs", () => {
  const objektEntry = (base: string) => ({ base, source: "objekt" as const });

  test("fills a wallet with no objekts", () => {
    // spec: `rin` was at E, is at E2 now, and E owned no objekts
    const entries = new Map();
    const check = applyNicknamePairs(entries, new Map([[a(1), a(101)]]), new Set(), RESERVED);
    expect(entries.get(a(1))).toEqual({ base: a(101), source: "nickname" });
    expect(check.filled).toBe(1);
  });

  test("an agreeing pair keeps the objekt entry", () => {
    const entries = new Map([[a(1), objektEntry(a(101))]]);
    const check = applyNicknamePairs(entries, new Map([[a(1), a(101)]]), new Set([a(1)]), RESERVED);
    expect(entries.get(a(1))?.source).toBe("objekt");
    expect(check.agreed).toBe(1);
  });

  test("a disagreement removes the entry and reports both candidates", () => {
    // spec: F's objekts are in F2 but its nickname is now at G2
    const entries = new Map([[a(1), objektEntry(a(101))]]);
    const check = applyNicknamePairs(entries, new Map([[a(1), a(102)]]), new Set([a(1)]), RESERVED);
    expect(entries.has(a(1))).toBe(false);
    expect(check.disagreements).toEqual([{ owner: a(1), objekt: a(101), nickname: a(102) }]);
  });

  test("never fills a holder without an objekt entry", () => {
    const entries = new Map();
    const check = applyNicknamePairs(entries, new Map([[a(1), a(101)]]), new Set([a(1)]), RESERVED);
    expect(entries.size).toBe(0);
    expect(check.holderWithoutEntry).toHaveLength(1);
  });

  test("never pairs onto an Abstract holder or a reserved address", () => {
    const entries = new Map();
    const check = applyNicknamePairs(
      entries,
      new Map([
        [a(1), a(2)],
        [a(3), SPIN],
      ]),
      new Set([a(2)]),
      RESERVED,
    );
    expect(entries.size).toBe(0);
    expect(check.unusableTarget).toHaveLength(2);
  });
});

describe("manyToOne", () => {
  test("lists Base wallets with more than one Abstract wallet", () => {
    const entries = new Map([
      [a(2), { base: a(101), source: "objekt" as const }],
      [a(1), { base: a(101), source: "nickname" as const }],
      [a(3), { base: a(102), source: "objekt" as const }],
    ]);
    expect(manyToOne(entries)).toEqual([{ base: a(101), owners: [a(1), a(2)] }]);
  });
});

describe("parseNicknamePairs", () => {
  test("lowercases addresses and skips comments, blanks and nulls", () => {
    const text = `# header\n${a("AB").toUpperCase().replace("0X", "0x")}\tRin\n\n${a(2)}\t\\N\nbad\tx\n`;
    const { rows, bad } = parseNicknamePairs(text);
    expect(rows).toEqual([[a("ab"), "Rin"]]);
    expect(bad).toEqual([4, 5]);
  });
});
