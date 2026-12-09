import { describe, expect, test } from "bun:test";

import { pickEntries } from "./address-map-pick";

const A = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const B = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
const C = "0xcccccccccccccccccccccccccccccccccccccccc";
const entry = (abstract_address: string) => ({ abstract_address });

describe("pickEntries", () => {
  test("an entry whose insert is in a hot block waits", () => {
    const hot = [JSON.stringify({ kind: "insert", table: "address_map", id: A })];
    const picked = pickEntries([entry(A), entry(B)], hot, 20);
    expect(picked.take).toEqual([entry(B)]);
    expect(picked.waiting).toBe(1);
  });

  test("an entry waits while a hot change holds its address as an objekt's previous owner", () => {
    const hot = [
      JSON.stringify({ kind: "update", table: "objekt", id: "31334546", fields: { owner: B } }),
    ];
    expect(pickEntries([entry(A), entry(B)], hot, 20).take).toEqual([entry(A)]);
  });

  test("an entry the log does not name is taken, sentinel rows and all", () => {
    const hot = [JSON.stringify({ kind: "sentinel" })];
    expect(pickEntries([entry(C)], hot, 20)).toEqual({ take: [entry(C)], waiting: 0 });
  });

  test("compares without case", () => {
    const hot = [JSON.stringify({ kind: "insert", table: "address_map", id: A.toUpperCase() })];
    expect(pickEntries([entry(A)], hot, 20).take).toEqual([]);
  });

  test("entries that keep failing go last, each group oldest first", () => {
    const picked = pickEntries([entry(A), entry(B), entry(C)], [], 3, new Set([A]));
    expect(picked.take).toEqual([entry(B), entry(C), entry(A)]);
  });

  test("a failing entry in a hot block still waits", () => {
    const hot = [JSON.stringify({ kind: "insert", table: "address_map", id: A })];
    expect(pickEntries([entry(A), entry(B)], hot, 3, new Set([A]))).toEqual({
      take: [entry(B)],
      waiting: 1,
    });
  });

  test("takes the oldest entries up to the cap", () => {
    expect(pickEntries([entry(A), entry(B), entry(C)], [], 2).take).toEqual([entry(A), entry(B)]);
  });
});
