import { describe, expect, test } from "bun:test";

import type { Deal, DealState } from "@repo/api/schemas/chat-deal";

import { mineChipText } from "./deal-text";

const deal = (state: DealState, over: Partial<Deal> = {}): Deal => ({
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
const offer = (state: "waitingYou" | "waitingThem") =>
  deal(state, {
    kind: "offer",
    verified: null,
    total: null,
    until: new Date(Date.now() + 3 * 86_400_000).toISOString(),
  });
const trade = deal;

describe("the chip of a My trades row", () => {
  const now = Date.now();

  test.each<[string, Deal, string]>([
    ["offer to you", offer("waitingYou"), "Waiting for you"],
    ["offer from you", offer("waitingThem"), "Waiting for them"],
    ["asked to cancel", trade("theyAskCancel"), "They asked to cancel"],
    ["you asked to cancel", trade("youAskCancel"), "Waiting for them to answer"],
    ["you decide", trade("youDecide"), "Different copy to decide"],
    ["your turn", trade("yourTurn", { count: 3 }), "Your turn · send 3"],
    [
      "they send first",
      trade("yourTurn", { count: 4, theyFirst: true }),
      "They send first · send 4",
    ],
    ["don't send", trade("yourTurn", { count: 4, theyFirst: true, dontSend: true }), "Don't send"],
    ["their turn", trade("theirTurn"), "Waiting for them"],
    ["stuck", trade("stuck"), "Can't be sent"],
    ["they decide", trade("theyDecide"), "Waiting for them to decide"],
    ["completed", trade("completed"), "Completed · rate them"],
    ["failed", trade("failed"), "Failed · rate them"],
  ])("%s, without the verified count", (_, deal, text) => {
    expect(mineChipText(deal, now)).toBe(text);
  });

  test("an offer about to expire says the hours left", () => {
    const until = new Date(now + 140 * 60_000).toISOString();
    expect(mineChipText({ ...offer("waitingYou"), until }, now)).toBe(
      "Waiting for you · 3 hours left",
    );
  });
});
