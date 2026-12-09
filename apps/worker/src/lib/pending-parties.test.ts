import { describe, expect, test } from "bun:test";

import { heldOffers, heldTrades, pendingAddresses } from "./pending-parties";

const A = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";
const A2 = "0xa2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2";
const B = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";
const C = "0xcccccccccccccccccccccccccccccccccccccccc";

const pending = pendingAddresses([{ abstractAddress: A, baseAddress: A2 }]);

const leg = (trade_id: number, from: string[], to: string[], current: string[][] = [from, to]) => ({
  trade_id,
  from_addresses: from,
  to_addresses: to,
  from_current: current[0]!,
  to_current: current[1]!,
});

describe("pendingAddresses", () => {
  test("holds both sides of each entry, lowercased", () => {
    const set = pendingAddresses([{ abstractAddress: A.toUpperCase(), baseAddress: A2 }]);
    expect([...set].sort()).toEqual([A2, A].sort());
  });
});

describe("heldTrades", () => {
  test("a leg from or to either side of an entry holds its trade", () => {
    const legs = [leg(1, [A], [B]), leg(2, [B], [A2]), leg(3, [B], [C])];
    expect([...heldTrades(pending, legs)]).toEqual([1, 2]);
  });

  test("one pending leg holds the whole trade", () => {
    const legs = [leg(7, [B], [C]), leg(7, [C], [A])];
    expect([...heldTrades(pending, legs)]).toEqual([7]);
  });

  test("an address the account holds now counts, though the leg's snapshot lacks it", () => {
    const legs = [leg(4, [B], [C], [[B, A2], [C]])];
    expect([...heldTrades(pending, legs)]).toEqual([4]);
  });

  test("compares addresses without case", () => {
    expect([...heldTrades(pending, [leg(5, [A.toUpperCase()], [B])])]).toEqual([5]);
  });

  test("no unapplied entry holds nothing", () => {
    expect(heldTrades(new Set(), [leg(1, [A], [B])]).size).toBe(0);
  });
});

describe("heldOffers", () => {
  test("one pending item among several holds the offer, on the giving or the receiving side", () => {
    const items = [
      { offerId: 10, holders: [B], receivers: [C] },
      { offerId: 10, holders: [C], receivers: [A2] },
      { offerId: 11, holders: [A], receivers: [B] },
      { offerId: 12, holders: [B], receivers: [C] },
    ];
    expect([...heldOffers(pending, items)]).toEqual([10, 11]);
  });

  test("no unapplied entry holds nothing", () => {
    expect(heldOffers(new Set(), [{ offerId: 1, holders: [A], receivers: [B] }]).size).toBe(0);
  });
});
