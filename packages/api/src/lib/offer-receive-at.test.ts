import { describe, expect, test } from "bun:test";

import {
  type ReceiveTrade,
  canReceiveAt,
  carriedChoice,
  receiveAtView,
  receiveOptions,
} from "./offer-receive-at";

const RIN = "rin";
const BIN = "bin";
const MAIN = "0xdc2fe06ffa4aa0aaa94402502fd594e8bb92db09";
const ALT = "0xa3e673853647075ada40135f4272865b75f605a7";
const THIRD = "0xae1d4d847aba769b85c2e013ab78824ff4179c4a";
const BIN_MAIN = "0x9ca6000000000000000000000000000000008b0d";
const BIN_B = "0x9ca6000000000000000000000000000000008b0e";

const rinProfiles = {
  address: MAIN,
  nickname: "rin.main",
  also: [{ address: ALT, nickname: "rin.alt" }],
};
const binProfiles = {
  address: BIN_MAIN,
  nickname: "binary.bin",
  also: [{ address: BIN_B, nickname: "binary_b" }],
};

const trade = (overrides: Partial<ReceiveTrade> = {}): ReceiveTrade => ({
  status: "in_progress",
  userA: RIN,
  userB: BIN,
  receiveA: null,
  receiveB: null,
  legs: [
    { toUserId: RIN, toAddresses: [ALT, MAIN].toSorted() },
    { toUserId: RIN, toAddresses: [ALT, MAIN].toSorted() },
    { toUserId: BIN, toAddresses: [BIN_B, BIN_MAIN].toSorted() },
  ],
  ...overrides,
});

describe("receiveAtView", () => {
  test("two profiles: both offered, default first, with no choice yet", () => {
    expect(receiveAtView(trade(), RIN, rinProfiles, binProfiles)).toEqual({
      receiveAt: {
        chosen: null,
        options: [
          { address: MAIN, nickname: "rin.main", isDefault: true },
          { address: ALT, nickname: "rin.alt", isDefault: false },
        ],
      },
      partnerReceiveAt: null,
    });
  });

  test("a choice is the viewer's chosen and, named, the partner's receiving profile", () => {
    const chosen = trade({ receiveA: ALT });
    expect(receiveAtView(chosen, RIN, rinProfiles, binProfiles).receiveAt.chosen).toBe(ALT);
    expect(receiveAtView(chosen, BIN, binProfiles, rinProfiles).partnerReceiveAt).toEqual({
      address: ALT,
      nickname: "rin.alt",
    });
  });

  test("one profile: nothing to choose", () => {
    const single = trade({
      legs: [
        { toUserId: RIN, toAddresses: [MAIN] },
        { toUserId: BIN, toAddresses: [BIN_MAIN] },
      ],
    });
    const view = receiveAtView(single, RIN, { ...rinProfiles, also: [] }, binProfiles);
    expect(view.receiveAt).toEqual({ chosen: null, options: [] });
  });

  test("gets nothing: nothing to choose, and a choice carried from the offer is not shown", () => {
    const givesOnly = trade({
      receiveA: ALT,
      legs: [{ toUserId: BIN, toAddresses: [BIN_B, BIN_MAIN].toSorted() }],
    });
    expect(receiveAtView(givesOnly, RIN, rinProfiles, binProfiles).receiveAt).toEqual({
      chosen: null,
      options: [],
    });
    expect(receiveAtView(givesOnly, BIN, binProfiles, rinProfiles).partnerReceiveAt).toBeNull();
  });

  test("a profile linked after accept is not offered", () => {
    const linkedLater = {
      ...rinProfiles,
      also: [...rinProfiles.also, { address: THIRD, nickname: "rin.third" }],
    };
    const { options } = receiveAtView(trade(), RIN, linkedLater, binProfiles).receiveAt;
    expect(options.map((option) => option.address)).toEqual([MAIN, ALT]);
  });

  test("an ended trade offers nothing and shows no choice on either side", () => {
    for (const status of ["completed", "cancelled", "failed"] as const) {
      const ended = trade({ status, receiveA: ALT, receiveB: BIN_B });
      expect(receiveAtView(ended, RIN, rinProfiles, binProfiles)).toEqual({
        receiveAt: { chosen: null, options: [] },
        partnerReceiveAt: null,
      });
    }
  });

  test("a stored choice outside the snapshot reads as no choice", () => {
    const outside = trade({ receiveA: THIRD });
    expect(receiveAtView(outside, RIN, rinProfiles, binProfiles).receiveAt.chosen).toBeNull();
    expect(receiveAtView(outside, BIN, binProfiles, rinProfiles).partnerReceiveAt).toBeNull();
  });

  test("a snapshot profile no longer linked is still offered, by its address only", () => {
    const { options } = receiveAtView(
      trade(),
      RIN,
      { ...rinProfiles, also: [] },
      binProfiles,
    ).receiveAt;
    expect(options).toEqual([
      { address: MAIN, nickname: "rin.main", isDefault: true },
      { address: ALT, nickname: null, isDefault: false },
    ]);
  });

  test("a default made after accept marks no option as default", () => {
    const { options } = receiveAtView(
      trade(),
      RIN,
      { address: THIRD, nickname: "rin.third", also: rinProfiles.also },
      binProfiles,
    ).receiveAt;
    expect(options.some((option) => option.isDefault)).toBe(false);
  });
});

describe("canReceiveAt", () => {
  test("only the party's own snapshot profiles while the trade is in progress", () => {
    expect(canReceiveAt(trade(), RIN, ALT)).toBe(true);
    expect(canReceiveAt(trade(), RIN, MAIN)).toBe(true);
    expect(canReceiveAt(trade(), RIN, THIRD)).toBe(false);
    expect(canReceiveAt(trade(), RIN, BIN_B)).toBe(false);
    expect(canReceiveAt(trade({ status: "completed" }), RIN, ALT)).toBe(false);
  });

  test("not for a party who gets nothing or has one profile", () => {
    const givesOnly = trade({ legs: [{ toUserId: BIN, toAddresses: [BIN_MAIN] }] });
    expect(canReceiveAt(givesOnly, RIN, ALT)).toBe(false);
    expect(canReceiveAt(givesOnly, BIN, BIN_MAIN)).toBe(false);
  });

  test("each party is offered only their own snapshot", () => {
    expect(receiveOptions(trade(), BIN)).toEqual([BIN_B, BIN_MAIN].toSorted());
  });
});

describe("carriedChoice", () => {
  test("kept while the sender still has the profile linked", () => {
    expect(carriedChoice(ALT, new Set([MAIN, ALT]))).toBe(ALT);
  });

  test("dropped when the sender unlinked it before accept", () => {
    expect(carriedChoice(ALT, new Set([MAIN]))).toBeNull();
  });

  test("no choice stays no choice", () => {
    expect(carriedChoice(null, new Set([MAIN, ALT]))).toBeNull();
  });
});
