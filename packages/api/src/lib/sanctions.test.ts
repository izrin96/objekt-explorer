import { describe, expect, test } from "bun:test";

import {
  effectiveSanction,
  type ExcerptOfferSource,
  type ExcerptSource,
  reportRetryAt,
  sanctionEnd,
  shapeExcerpt,
  shapeExcerptOffer,
  staffTopup,
} from "./sanctions";

const NOW = new Date("2026-10-07T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const at = (offsetMs: number) => new Date(NOW.getTime() + offsetMs).toISOString();

describe("ladder", () => {
  test("a 7-day mute ends after 7 days", () => {
    expect(sanctionEnd("chat_mute", 7, NOW)).toEqual(new Date(NOW.getTime() + 7 * DAY));
  });

  test("a ban without days and a trade block never end on their own", () => {
    expect(sanctionEnd("ban", undefined, NOW)).toBeNull();
    expect(sanctionEnd("ban", 30, NOW)).toEqual(new Date(NOW.getTime() + 30 * DAY));
    expect(sanctionEnd("trade_block", undefined, NOW)).toBeNull();
    expect(sanctionEnd("warn", undefined, NOW)).toBeNull();
  });
});

describe("reportRetryAt", () => {
  test("one report per account per 24 hours", () => {
    expect(reportRetryAt(null, NOW)).toBeNull();
    expect(reportRetryAt(at(-2 * 60 * 60 * 1000), NOW)).toEqual(
      new Date(NOW.getTime() + 22 * 60 * 60 * 1000),
    );
    expect(reportRetryAt(at(-DAY - 1), NOW)).toBeNull();
  });
});

describe("shapeExcerpt", () => {
  const messages: ExcerptSource[] = Array.from({ length: 450 }, (_, i) => ({
    id: i + 1,
    senderId: i % 2 === 0 ? "spam" : "kaede",
    body: `m${i + 1}`,
    card: null,
    offer: null,
    createdAt: at(i * 1000),
    unsent: i === 449,
  }));

  test("every message, oldest first, marked by side", () => {
    const excerpt = shapeExcerpt(messages.toReversed(), "spam");
    expect(excerpt).toHaveLength(450);
    expect(excerpt[0]!.body).toBe("m1");
    expect(excerpt[0]!.fromTarget).toBe(true);
    expect(excerpt.at(-1)!.fromTarget).toBe(false);
  });

  test("an unsent message keeps its content, marked unsent", () => {
    const last = shapeExcerpt(messages, "spam").at(-1)!;
    expect(last).toMatchObject({ body: "m450", unsent: true });
  });

  test("keeps no ids or sender ids", () => {
    expect(Object.keys(shapeExcerpt(messages, "spam")[0]!).toSorted()).toEqual([
      "at",
      "body",
      "card",
      "fromTarget",
      "offer",
      "unsent",
    ]);
  });
});

describe("staffTopup", () => {
  const paidBy = (topupPayer: "from" | "to") => ({
    topupAmount: "40.00",
    topupCurrency: "USD",
    topupPayer,
  });
  const money = { amount: "40.00", currency: "USD" };

  test("the target pays, whichever side of the offer they are", () => {
    expect(staffTopup(paidBy("from"), true)).toEqual({ ...money, payer: "target" });
    expect(staffTopup(paidBy("to"), false)).toEqual({ ...money, payer: "target" });
  });

  test("the reporter pays, whichever side of the offer they are", () => {
    expect(staffTopup(paidBy("to"), true)).toEqual({ ...money, payer: "reporter" });
    expect(staffTopup(paidBy("from"), false)).toEqual({ ...money, payer: "reporter" });
  });

  test("no top-up", () => {
    const none = { topupAmount: null, topupCurrency: null, topupPayer: null };
    expect(staffTopup(none, true)).toBeNull();
  });
});

describe("shapeExcerptOffer", () => {
  const sent: ExcerptOfferSource = {
    id: 7,
    fromUserId: "spam",
    toUserId: "kaede",
    status: "open",
    expiresAt: at(DAY),
    topupAmount: "5.00",
    topupCurrency: "USD",
    topupPayer: "to",
    note: "quick",
    items: [
      { side: "give", collectionSlug: "a", objektId: "1" },
      { side: "get", collectionSlug: "b", objektId: null },
    ],
  };
  const copyOf = (id: string) =>
    id === "1" ? { serial: 42, reprint: true as const } : { serial: null };

  test("the same terms read alike whichever side sent them", () => {
    const fromTarget = shapeExcerptOffer(sent, "spam", NOW, copyOf);
    const mirrored: ExcerptOfferSource = {
      ...sent,
      fromUserId: "kaede",
      toUserId: "spam",
      topupPayer: "from",
      items: sent.items.map((i) => ({
        side: i.side === "give" ? "get" : "give",
        collectionSlug: i.collectionSlug,
        objektId: i.objektId,
      })),
    };
    const toTarget = shapeExcerptOffer(mirrored, "spam", NOW, copyOf);
    expect(fromTarget).toEqual(toTarget);
    expect(fromTarget).toEqual({
      offerId: 7,
      status: "open",
      give: [{ collectionSlug: "a", objektId: "1", serial: 42, reprint: true }],
      get: [{ collectionSlug: "b", objektId: null, serial: null }],
      topup: { amount: "5.00", currency: "USD", payer: "reporter" },
      note: "quick",
    });
  });

  test("an offer the reporter sent puts its gives on the target's get side", () => {
    const view = shapeExcerptOffer(sent, "kaede", NOW, copyOf);
    expect(view.give).toEqual([{ collectionSlug: "b", objektId: null, serial: null }]);
    expect(view.topup?.payer).toBe("target");
  });

  test("an open offer past its end reads as expired", () => {
    expect(shapeExcerptOffer({ ...sent, expiresAt: at(-1) }, "spam", NOW, copyOf).status).toBe(
      "expired",
    );
  });
});

describe("effectiveSanction", () => {
  const ban = (reason: string, expiresAt: string | null) => ({ reason, expiresAt });

  test("none active lifts it", () => {
    expect(effectiveSanction([])).toBeNull();
  });

  test("a permanent ban outlasts a later 7-day one", () => {
    expect(effectiveSanction([ban("forever", null), ban("week", at(7 * DAY))])).toEqual({
      reason: "forever",
      until: null,
    });
  });

  test("revoking one of two bans leaves the other in force", () => {
    const both = [ban("a", at(DAY)), ban("b", at(30 * DAY))];
    expect(effectiveSanction(both)).toEqual({ reason: "b", until: at(30 * DAY) });
    expect(effectiveSanction(both.slice(0, 1))).toEqual({ reason: "a", until: at(DAY) });
  });

  test("the mute that ends last is the one shown", () => {
    expect(effectiveSanction([ban("a", at(DAY)), ban("b", at(7 * DAY))])).toEqual({
      reason: "b",
      until: at(7 * DAY),
    });
  });
});
