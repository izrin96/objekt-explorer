import { describe, expect, test } from "bun:test";

import type { Deal, DealState } from "@repo/api/schemas/chat-deal";
import type { OfferStatus } from "@repo/api/schemas/common/offer-status";
import { fromPartial } from "@total-typescript/shoehorn";

import { dealTone, rowText } from "@/features/offers/deal-text";

import { dealNo, offerPreview, rowTone, stripText } from "./deal-text";

const offer = (state: "waitingYou" | "waitingThem"): Deal => ({
  kind: "offer",
  id: 261,
  state,
  count: null,
  theyFirst: false,
  dontSend: false,
  verified: null,
  total: null,
  until: new Date(Date.now() + 3 * 86_400_000 + 3_600_000).toISOString(),
});

const trade = (state: DealState, over: Partial<Deal> = {}): Deal => ({
  kind: "trade",
  id: 89,
  state,
  count: null,
  theyFirst: false,
  dontSend: false,
  verified: 3,
  total: 6,
  until: null,
  ...over,
});

const row = (deal: Deal) => {
  const { words, trailing } = rowText(deal, null);
  return [dealNo(deal), words, trailing].filter(Boolean).join(" · ");
};

describe("row line, as the spec's Wording by state table", () => {
  test.each<[string, Deal, string]>([
    ["offer to you", offer("waitingYou"), "O-261 · Waiting for you"],
    ["offer from you", offer("waitingThem"), "O-261 · Waiting for them"],
    ["asked to cancel", trade("theyAskCancel"), "T-89 · They asked to cancel"],
    ["you asked to cancel", trade("youAskCancel"), "T-89 · Waiting for them to answer"],
    ["you decide", trade("youDecide"), "T-89 · Different copy to decide"],
    ["your turn", trade("yourTurn", { count: 4 }), "T-89 · Your turn · send 4"],
    [
      "they send first",
      trade("yourTurn", { count: 4, theyFirst: true }),
      "T-89 · They send first · send 4",
    ],
    [
      "don't send",
      trade("yourTurn", { count: 4, theyFirst: true, dontSend: true, verified: 0, total: 8 }),
      "T-89 · Don't send · 0 of 8",
    ],
    ["their turn", trade("theirTurn"), "T-89 · Waiting for them · 3 of 6"],
    ["stuck", trade("stuck"), "T-89 · Can't be sent · 3 of 6"],
    ["they decide", trade("theyDecide"), "T-89 · Waiting for them to decide"],
    ["completed", trade("completed"), "T-89 · Completed · rate them"],
    ["failed", trade("failed"), "T-89 · Failed · rate them"],
  ])("%s", (_, deal, line) => {
    expect(row(deal)).toBe(line);
  });
});

test("tones, as the spec's Tone by state table", () => {
  expect(
    Object.fromEntries(
      (
        [
          "waitingYou",
          "waitingThem",
          "theyAskCancel",
          "youAskCancel",
          "youDecide",
          "yourTurn",
          "theirTurn",
          "stuck",
          "theyDecide",
          "completed",
          "failed",
        ] as const
      ).map((state) => [state, dealTone({ state, dontSend: false })]),
    ),
  ).toEqual({
    waitingYou: "warning",
    waitingThem: "neutral",
    theyAskCancel: "warning",
    youAskCancel: "warning",
    youDecide: "warning",
    yourTurn: "progress",
    theirTurn: "progress",
    stuck: "warning",
    theyDecide: "warning",
    completed: "success",
    failed: "warning",
  });
});

test("don't send is a warning, though its state is your turn", () => {
  expect(dealTone({ state: "yourTurn", dontSend: true })).toBe("warning");
});

describe("time left on an open offer", () => {
  const now = Date.parse("2026-10-30T12:00:00.000Z");
  const MINUTE = 60_000;
  const ending = (state: "waitingYou" | "waitingThem", minutes: number): Deal => ({
    ...offer(state),
    until: new Date(now + minutes * MINUTE).toISOString(),
  });
  const format = { now, left: String, date: String };

  test.each(["waitingYou", "waitingThem"] as const)("shows under 24 hours, %s", (state) => {
    for (const [minutes, left] of [
      [24 * 60 + 1, null],
      [24 * 60, null],
      [24 * 60 - 1, "24 hours left"],
      [140, "3 hours left"],
      [20, "1 hour left"],
      [-1, null],
    ] as const) {
      const deal = ending(state, minutes);
      expect(rowText(deal, now).trailing).toBe(left);
      expect(stripText(deal, true, "haneul_07", format).phoneWords).toBe(left);
    }
  });

  test("leaves the status words, for the wider strip", () => {
    const deal = ending("waitingYou", 140);
    expect(rowText(deal, now).words).toBe("Waiting for you");
    expect(stripText(deal, true, "haneul_07", format).words).toBe("Waiting for you");
  });

  test("waits for hydration", () => {
    expect(rowText(ending("waitingYou", 140), null).trailing).toBeNull();
  });

  test("a muted row has the time and stays neutral", () => {
    const deal = ending("waitingYou", 140);
    expect(rowTone(deal, true)).toBe("neutral");
    expect(rowTone(deal, false)).toBe("warning");
    expect(rowText(deal, now).trailing).toBe("3 hours left");
  });
});

describe("preview of an offer with no text", () => {
  const last = (offerStatus: OfferStatus | null, mine = true) => ({
    id: 1,
    mine,
    body: null,
    card: null,
    offerId: 261,
    offerStatus,
    createdAt: "2026-10-30T12:00:00.000Z",
    unsent: false,
  });

  test("open, with the deal line naming it", () => {
    expect(offerPreview(last("open"), offer("waitingThem"))).toBe("You: Sent an offer");
    expect(offerPreview(last("open", false), offer("waitingYou"))).toBe("Sent an offer");
  });

  test("open, with the deal line naming another deal or none", () => {
    expect(offerPreview(last("open"), trade("yourTurn"))).toBe("You: Sent offer O-261");
    expect(offerPreview(last("open"), { ...offer("waitingThem"), id: 262 })).toBe(
      "You: Sent offer O-261",
    );
    expect(offerPreview(last("open", false), { ...trade("yourTurn"), id: 261 })).toBe(
      "Sent offer O-261",
    );
    expect(offerPreview(last("open", false), null)).toBe("Sent offer O-261");
  });

  test("with no status, the number", () => {
    expect(offerPreview(last(null), offer("waitingThem"))).toBe("You: Sent offer O-261");
    const { offerStatus: _, ...older } = last(null);
    expect(offerPreview(fromPartial(older), null)).toBe("You: Sent offer O-261");
  });

  test.each<[OfferStatus, string]>([
    ["accepted", "O-261 · Accepted"],
    ["declined", "O-261 · Declined"],
    ["withdrawn", "O-261 · Withdrawn"],
    ["countered", "O-261 · Countered"],
    ["expired", "O-261 · Expired"],
    ["cancelled", "O-261 · Cancelled"],
  ])("%s reads how it ended, whoever sent it", (status, line) => {
    expect(offerPreview(last(status), null)).toBe(line);
    expect(offerPreview(last(status, false), null)).toBe(line);
  });
});

describe("strip, as the spec's Strip by state table", () => {
  const strip = (deal: Deal | null, hadOffer = true) => {
    const text = stripText(deal, hadOffer, "haneul_07", {
      now: null,
      left: () => "3 days",
      date: () => "Oct 30",
    });
    return {
      line: [text.no, text.words, text.trailing].filter(Boolean).join(" · "),
      second: text.second,
      action: text.action,
    };
  };

  test("offer to you", () => {
    expect(strip(offer("waitingYou"))).toEqual({
      line: "O-261 · Waiting for you",
      second: "haneul_07 sent an offer. It expires in 3 days.",
      action: "review",
    });
  });

  test("offer from you", () => {
    expect(strip(offer("waitingThem"))).toEqual({
      line: "O-261 · Waiting for them",
      second: "It expires in 3 days.",
      action: "view",
    });
  });

  test.each<[DealState, string, string | null]>([
    ["theyAskCancel", "T-89 · In progress · they asked to cancel · 3 of 6", null],
    ["youAskCancel", "T-89 · In progress · you asked to cancel · 3 of 6", null],
    ["youDecide", "T-89 · In progress · you decide · 3 of 6", null],
    [
      "theirTurn",
      "T-89 · In progress · their turn · 3 of 6",
      "Waiting for haneul_07 to send their part",
    ],
    ["stuck", "T-89 · In progress · can't send · 3 of 6", null],
    ["theyDecide", "T-89 · In progress · they decide · 3 of 6", null],
  ])("%s", (state, line, second) => {
    expect(strip(trade(state))).toEqual({ line, second, action: "openTrade" });
  });

  test("your turn, several and one", () => {
    expect(strip(trade("yourTurn", { count: 4, verified: 2, total: 8 }))).toEqual({
      line: "T-89 · In progress · your turn · 2 of 8",
      second: "Send 4 objekts to haneul_07 in Cosmo",
      action: "openTrade",
    });
    expect(strip(trade("yourTurn", { count: 1 })).second).toBe(
      "Send 1 objekt to haneul_07 in Cosmo",
    );
  });

  test("they send first, several and one", () => {
    const first = { count: 4, theyFirst: true, verified: 0, total: 8 };
    expect(strip(trade("yourTurn", first))).toEqual({
      line: "T-89 · In progress · they send first · 0 of 8",
      second: "haneul_07 sends first, then you send 4 objekts",
      action: "openTrade",
    });
    expect(strip(trade("yourTurn", { ...first, count: 1 })).second).toBe(
      "haneul_07 sends first, then you send 1 objekt",
    );
    const format = { now: null, left: String, date: String };
    expect(stripText(trade("yourTurn", first), true, "haneul_07", format).phoneWords).toBe(
      "They send first",
    );
  });

  test("don't send", () => {
    const held = { count: 4, theyFirst: true, dontSend: true, verified: 0, total: 8 };
    expect(strip(trade("yourTurn", held))).toEqual({
      line: "T-89 · In progress · don't send · 0 of 8",
      second: "haneul_07's account can't trade right now",
      action: "openTrade",
    });
    const format = { now: null, left: String, date: String };
    const text = stripText(trade("yourTurn", held), true, "haneul_07", format);
    expect(text.phoneWords).toBe("Don't send");
    expect(text.tone).toBe("warning");
  });

  test("to rate", () => {
    const until = "2026-10-30T12:00:00.000Z";
    const completed = strip(trade("completed", { verified: null, total: null, until }));
    expect(completed.line).toBe("T-89 · Completed");
    expect(completed.second).toBe("Rate haneul_07 by Oct 30");
    expect(completed.action).toBe("rate");
    expect(strip(trade("failed", { verified: null, total: null, until })).line).toBe(
      "T-89 · Failed",
    );
  });

  test.each<[DealState, string | null]>([
    ["waitingYou", null],
    ["waitingThem", null],
    ["theyAskCancel", null],
    ["youAskCancel", null],
    ["youDecide", null],
    ["yourTurn", "Your turn"],
    ["theirTurn", "Waiting for them"],
    ["stuck", "Can't be sent"],
    ["theyDecide", null],
    ["completed", null],
    ["failed", null],
  ])("below md, %s reads %p", (state, words) => {
    const deal = state === "waitingYou" || state === "waitingThem" ? offer(state) : trade(state);
    const text = stripText(deal, true, "haneul_07", {
      now: null,
      left: () => "3 days",
      date: () => "Oct 30",
    });
    expect(text.phoneWords).toBe(words);
  });

  test("no deal", () => {
    expect(strip(null, false)).toEqual({
      line: "No offer between you yet",
      second: null,
      action: "makeOffer",
    });
    expect(strip(null, true).line).toBe("No open offer");
    for (const hadOffer of [false, true]) {
      expect(
        stripText(null, hadOffer, "haneul_07", { now: null, left: String, date: String })
          .phoneWords,
      ).toBeNull();
    }
  });
});
