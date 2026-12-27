import { describe, expect, test } from "bun:test";

import {
  type DealRow,
  dealOf,
  dealSchema,
  mayWaitForPartner,
  NEEDS_YOU_STATES,
  needsYou,
} from "./chat-deal";

const ME = "me";
const NOW = new Date("2026-10-28T12:00:00Z");

const offer = (over: Partial<DealRow> = {}): DealRow => ({
  offerId: 261,
  offerStatus: "open",
  offerToId: ME,
  offerExpiresAt: "2026-11-01T12:00:00Z",
  trade: null,
  ...over,
});

const trade = (over: Partial<NonNullable<DealRow["trade"]>> = {}): DealRow =>
  offer({
    offerStatus: "accepted",
    trade: {
      id: 89,
      status: "in_progress",
      verified: 2,
      total: 8,
      owed: 0,
      sendable: 0,
      stuck: 0,
      toDecide: 0,
      theyFirst: false,
      dontSend: false,
      rateable: false,
      rateUntil: null,
      cancelAsk: null,
      ...over,
    },
  });

const stateOf = (row: DealRow) => dealOf([row], ME, NOW)?.state ?? "none";

describe("dealOf", () => {
  test("offer to you", () => {
    expect(dealOf([offer()], ME, NOW)).toEqual({
      kind: "offer",
      id: 261,
      state: "waitingYou",
      count: null,
      theyFirst: false,
      dontSend: false,
      verified: null,
      total: null,
      until: "2026-11-01T12:00:00.000Z",
    });
  });

  test("offer from you", () => {
    expect(stateOf(offer({ offerToId: "them" }))).toBe("waitingThem");
  });

  test("countered, declined, withdrawn and expired offers show nothing", () => {
    for (const offerStatus of ["countered", "declined", "withdrawn", "expired", "cancelled"]) {
      expect(stateOf(offer({ offerStatus }))).toBe("none");
    }
  });

  test("an open offer past its expiry shows nothing", () => {
    expect(stateOf(offer({ offerExpiresAt: "2026-10-28T11:59:59Z" }))).toBe("none");
  });

  test("asked to cancel needs you; waiting for their answer does not", () => {
    expect(needsYou("theyAskCancel")).toBe(true);
    expect(needsYou("youAskCancel")).toBe(false);
  });

  test("your turn counts what can be sent now", () => {
    expect(dealOf([trade({ owed: 5, sendable: 4, stuck: 1 })], ME, NOW)).toMatchObject({
      kind: "trade",
      id: 89,
      state: "yourTurn",
      count: 4,
      verified: 2,
      total: 8,
    });
  });

  test("they send first is still your turn, with the same count and place in Needs you", () => {
    const deal = dealOf([trade({ owed: 4, sendable: 4, theyFirst: true })], ME, NOW);
    expect(deal).toMatchObject({ state: "yourTurn", count: 4, theyFirst: true });
    expect(needsYou(deal!.state)).toBe(true);
  });

  test("a deal from the build before `theyFirst` and `dontSend` still parses", () => {
    const {
      theyFirst: _,
      dontSend: __,
      ...old
    } = dealOf([trade({ owed: 4, sendable: 4 })], ME, NOW)!;
    expect(dealSchema.parse(old)).toEqual({ ...old, theyFirst: false, dontSend: false });
  });

  test("don't send needs them to go first, and keeps the place in Needs you", () => {
    const sendable = { owed: 4, sendable: 4, dontSend: true };
    const deal = dealOf([trade({ ...sendable, theyFirst: true })], ME, NOW);
    expect(deal).toMatchObject({ state: "yourTurn", theyFirst: true, dontSend: true });
    expect(needsYou(deal!.state)).toBe(true);
    expect(dealOf([trade(sendable)], ME, NOW)?.dontSend).toBe(false);
    expect(
      dealOf([trade({ ...sendable, theyFirst: true, cancelAsk: "them" })], ME, NOW)?.dontSend,
    ).toBe(false);
  });

  test("who sends first is left out of every other state", () => {
    for (const over of [{ cancelAsk: "them" }, { owed: 1, stuck: 1 }, { owed: 0 }] as const) {
      expect(dealOf([trade({ theyFirst: true, ...over })], ME, NOW)?.theyFirst).toBe(false);
    }
  });

  test("their turn", () => {
    expect(dealOf([trade()], ME, NOW)).toMatchObject({ state: "theirTurn", count: null });
  });

  test("completed and failed show while rateable", () => {
    const until = "2026-11-10T00:00:00.000Z";
    expect(
      dealOf([trade({ status: "completed", rateable: true, rateUntil: until })], ME, NOW),
    ).toEqual({
      kind: "trade",
      id: 89,
      state: "completed",
      count: null,
      theyFirst: false,
      dontSend: false,
      verified: null,
      total: null,
      until,
    });
    expect(stateOf(trade({ status: "failed", rateable: true, rateUntil: until }))).toBe("failed");
  });

  test("rated, unrateable and cancelled trades show nothing", () => {
    expect(stateOf(trade({ status: "completed" }))).toBe("none");
    expect(stateOf(trade({ status: "failed" }))).toBe("none");
    expect(stateOf(trade({ status: "cancelled", rateable: true }))).toBe("none");
  });

  test("no offer", () => {
    expect(dealOf([], ME, NOW)).toBeNull();
  });

  test("a trade waiting on you wins over a newer offer from you", () => {
    const running = trade({ owed: 2, sendable: 2 });
    const newer = offer({ offerId: 300, offerToId: "them" });
    expect(dealOf([newer, running], ME, NOW)).toMatchObject({ kind: "trade", state: "yourTurn" });
  });

  test("a running trade wins over an expired newer offer and one to rate", () => {
    const expired = offer({ offerId: 300, offerExpiresAt: "2026-10-27T00:00:00Z" });
    const rate = offer({
      offerId: 200,
      offerStatus: "accepted",
      trade: { ...trade().trade!, id: 70, status: "completed", rateable: true },
    });
    expect(dealOf([expired, rate, trade()], ME, NOW)).toMatchObject({ id: 89, state: "theirTurn" });
  });

  test("a trade to rate comes after any live one, even on a newer offer", () => {
    const rate = offer({
      offerId: 300,
      offerStatus: "accepted",
      trade: { ...trade().trade!, id: 95, status: "completed", rateable: true },
    });
    expect(dealOf([rate, trade()], ME, NOW)).toMatchObject({ id: 89, state: "theirTurn" });
  });

  test("the newest offer wins among equally urgent deals", () => {
    const older = offer({
      offerId: 250,
      offerStatus: "accepted",
      trade: { ...trade().trade!, id: 88 },
    });
    expect(dealOf([older, trade()], ME, NOW)?.id).toBe(89);
    expect(dealOf([trade(), older], ME, NOW)?.id).toBe(89);
  });
});

test("Needs you is offer to you, asked to cancel, you decide and your turn, as needsYouSql filters", () => {
  expect([...NEEDS_YOU_STATES]).toEqual(["waitingYou", "theyAskCancel", "youDecide", "yourTurn"]);
  expect(needsYou("stuck")).toBe(false);
  expect(needsYou("yourTurn")).toBe(true);
});

test.each<[string, Partial<Parameters<typeof mayWaitForPartner>[0]>, boolean]>([
  ["both give and the partner sent nothing", {}, true],
  ["only the viewer gives", { bothGive: false }, false],
  ["the partner sent it all", { partnerUnverified: false }, false],
  ["the viewer owes nothing", { owed: 0, sendable: 0 }, false],
  ["nothing the viewer owes can be sent", { sendable: 0, stuck: 2 }, false],
  ["a different copy to decide on", { toDecide: 1 }, false],
  ["a cancel request", { cancelAsk: "them" }, false],
])("mayWaitForPartner: %s", (_, over, expected) => {
  const facts = { owed: 2, sendable: 2, stuck: 0, toDecide: 0, cancelAsk: null } as const;
  expect(mayWaitForPartner({ ...facts, bothGive: true, partnerUnverified: true, ...over })).toBe(
    expected,
  );
});
