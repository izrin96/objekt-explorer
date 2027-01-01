import { describe, expect, test } from "bun:test";

import { openLegsView } from "./offer-open-legs";

const RIN = "rin";
const BIN = "bin";
const MAIN = "0xmain";
const ALT = "0xalt";

const OLD = "2026-01-01T00:00:00Z";

const give = (slug: string, objektId: string | null, fromAddresses = [MAIN]) => ({
  slug,
  objektId,
  fromAddresses,
});

const come = (slug: string, objektId: string | null, over = {}) => ({
  slug,
  objektId,
  tradeId: 1,
  userA: RIN,
  userB: BIN,
  receiveA: null as string | null,
  receiveB: null as string | null,
  toAddresses: [MAIN, ALT],
  ...over,
});

const view = (input: Partial<Parameters<typeof openLegsView>[0]>) =>
  openLegsView({
    me: RIN,
    address: MAIN,
    giving: [],
    coming: [],
    copies: new Map(),
    versioned: new Set(),
    ...input,
  });

describe("giving", () => {
  test("named copies by token id, any copies counted per collection", () => {
    const giving = [give("a", "1"), give("b", null), give("b", null)];
    expect(view({ giving }).giving).toEqual({
      tokenIds: ["1"],
      anyCopy: [{ slug: "b", count: 2 }],
    });
  });

  test("another profile's leg: the token id stays, an any copy does not count", () => {
    const giving = [give("a", "1", [ALT]), give("b", null, [ALT])];
    expect(view({ giving }).giving).toEqual({ tokenIds: ["1"], anyCopy: [] });
  });
});

describe("coming", () => {
  const slugs = (coming: ReturnType<typeof come>[], address = MAIN, me = RIN) =>
    view({ coming, address, me }).coming.map((row) => row.slug);

  test("with no profile chosen, every profile it may arrive at has it", () => {
    expect(slugs([come("a", null)], MAIN)).toEqual(["a"]);
    expect(slugs([come("a", null)], ALT)).toEqual(["a"]);
    expect(slugs([come("a", null, { toAddresses: [ALT] })], MAIN)).toEqual([]);
  });

  test("with a profile chosen, only that one has it", () => {
    const coming = [come("a", null, { receiveA: ALT })];
    expect(slugs(coming, ALT)).toEqual(["a"]);
    expect(slugs(coming, MAIN)).toEqual([]);
  });

  test("a choice is per trade", () => {
    const coming = [come("a", null, { receiveA: ALT }), come("b", null, { tradeId: 2 })];
    expect(slugs(coming, MAIN)).toEqual(["b"]);
  });

  test("a caller who is user_b reads receive_b", () => {
    const coming = [come("a", null, { userA: BIN, userB: RIN, receiveA: MAIN, receiveB: ALT })];
    expect(slugs(coming, ALT)).toEqual(["a"]);
    expect(slugs(coming, MAIN)).toEqual([]);
  });

  test("original, RS, too new, unknown to the indexer, any copy, and no reprints", () => {
    const coming = [
      come("a", "original"),
      come("a", "rs"),
      come("a", "new"),
      come("a", "gone"),
      come("a", null),
      come("b", "b-new"),
      come("b", null),
    ];
    const now = new Date().toISOString();
    const copies = new Map([
      ["original", { reprint: false, mintedAt: OLD }],
      ["rs", { reprint: true, mintedAt: OLD }],
      ["new", { reprint: false, mintedAt: now }],
      ["b-new", { reprint: false, mintedAt: now }],
    ]);
    const result = view({ coming, copies, versioned: new Set(["a"]) });
    expect(result.coming.map((row) => row.version)).toEqual([
      "original",
      "reprint",
      null,
      null,
      null,
      "original",
      null,
    ]);
  });
});
