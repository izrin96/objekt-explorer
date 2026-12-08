import { describe, expect, test } from "bun:test";

import { Addresses } from "@repo/lib";

import { decideRemint } from "./remint";

const SPIN = Addresses.SPIN;
const A = "0x00000000000000000000000000000000000000a1";
const A2 = "0x00000000000000000000000000000000000000a2";
const C2 = "0x00000000000000000000000000000000000000c2";
const D = "0x00000000000000000000000000000000000000d1";
const D2 = "0x00000000000000000000000000000000000000d2";

const unmapped = { baseOf: undefined, isBase: false };

describe("decideRemint", () => {
  test("re-minted to the wallet that owns it changes nothing", () => {
    expect(
      decideRemint({ owner: A2, to: A2, spin: SPIN, baseOf: undefined, isBase: true }),
    ).toEqual({ kind: "skip" });
  });

  test("a spun objekt given back is a transfer from the spin address", () => {
    expect(decideRemint({ owner: SPIN, to: A2, spin: SPIN, ...unmapped })).toEqual({
      kind: "transfer",
      from: SPIN,
    });
  });

  test("an owner still under its mapped Abstract wallet, re-minted to someone else, is a transfer from its new wallet", () => {
    expect(decideRemint({ owner: A, to: C2, spin: SPIN, baseOf: A2, isBase: false })).toEqual({
      kind: "transfer",
      from: A2,
    });
  });

  test("an owner already rewritten to its Base wallet, re-minted to someone else, is a transfer from it", () => {
    expect(
      decideRemint({ owner: A2, to: C2, spin: SPIN, baseOf: undefined, isBase: true }),
    ).toEqual({ kind: "transfer", from: A2 });
  });

  test("an owner the map does not know adds an entry and moves only the objekt", () => {
    expect(decideRemint({ owner: D, to: D2, spin: SPIN, ...unmapped })).toEqual({ kind: "map" });
  });

  test("an owner whose entry already names the receiver moves only the objekt", () => {
    expect(decideRemint({ owner: D, to: D2, spin: SPIN, baseOf: D2, isBase: false })).toEqual({
      kind: "move",
    });
  });

  test("a key is read before a base address", () => {
    expect(decideRemint({ owner: A, to: C2, spin: SPIN, baseOf: A2, isBase: true })).toEqual({
      kind: "transfer",
      from: A2,
    });
  });

  test("an unknown owner re-minted to the spin address adds no entry", () => {
    expect(decideRemint({ owner: D, to: SPIN, spin: SPIN, ...unmapped })).toEqual({
      kind: "transfer",
      from: D,
    });
  });

  test("a burned objekt minted again is a mint", () => {
    expect(decideRemint({ owner: Addresses.NULL, to: A2, spin: SPIN, ...unmapped })).toEqual({
      kind: "transfer",
      from: Addresses.NULL,
    });
  });
});
