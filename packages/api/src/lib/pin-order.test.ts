import { describe, expect, test } from "bun:test";

import { renumberPins } from "./pin-order";

const pin = (id: number, tokenId: number, order: number | null = null) => ({ id, tokenId, order });

describe("renumberPins", () => {
  test("requested pins take the top in request order", () => {
    const pins = [pin(1, 11, 1), pin(2, 12, 2), pin(3, 13, 3)];
    const changes = new Map(renumberPins(pins, [11, 12, 13]).map((c) => [c.id, c.order]));
    expect(changes.get(1)).toBe(3);
    expect(changes.get(3)).toBe(1);
    expect(changes.has(2)).toBe(false);
  });

  test("pins outside the request keep their relative order below it", () => {
    const pins = [pin(1, 11, 4000), pin(2, 12, 2), pin(3, 13, 3)];
    const changes = new Map(renumberPins(pins, [12, 13]).map((c) => [c.id, c.order]));
    expect(changes.get(2)).toBe(3);
    expect(changes.get(3)).toBe(2);
    expect(changes.get(1)).toBe(1);
  });

  test("null order falls back to the id, and ties break by newer id", () => {
    const pins = [pin(5, 11, 7), pin(6, 12, 7), pin(7, 13)];
    const changes = new Map(renumberPins(pins, [11]).map((c) => [c.id, c.order]));
    expect(changes.get(5)).toBe(3);
    expect(changes.get(7)).toBe(2);
    expect(changes.get(6)).toBe(1);
  });

  test("unchanged orders are skipped and unknown token ids ignored", () => {
    const pins = [pin(1, 11, 2), pin(2, 12, 1)];
    expect(renumberPins(pins, [11, 99])).toEqual([]);
  });
});
