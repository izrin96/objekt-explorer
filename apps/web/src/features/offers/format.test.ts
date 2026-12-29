import { describe, test } from "bun:test";

import type { OfferItemView, TradePayload } from "@repo/api/schemas/offer";
import { fromPartial } from "@total-typescript/shoehorn";

import { check } from "@/test/check";

import { offerSummary, tradeNotificationText } from "./format";
import type { Collections } from "./pick";

describe("tradeNotificationText, leg_verified", () => {
  const text = (sender?: TradePayload["sender"]) =>
    tradeNotificationText(
      fromPartial<TradePayload>({ event: "leg_verified", ...(sender ? { sender } : {}) }),
      "binary.bin",
    );

  test("names the sender from the reader's side", () => {
    check(text("you")).toBe("Your transfer to binary.bin is verified");
    check(text("partner")).toBe("binary.bin's transfer is verified");
  });

  test("names neither without a sender", () => {
    check(text()).toBe("A transfer in your trade with binary.bin is verified");
  });
});

describe("tradeNotificationText, reminder", () => {
  const text = (payload: Partial<TradePayload> = {}) =>
    tradeNotificationText(
      fromPartial<TradePayload>({ event: "reminder", ...payload }),
      "binary.bin",
    );

  test("says who waits", () => {
    check(text()).toBe("binary.bin is waiting for your transfer");
  });

  test("tells a reader who is paid to agree on payment first", () => {
    check(text({ agreePayment: true })).toBe(
      "Your trade with binary.bin is waiting. Agree on payment before you send",
    );
  });
});

describe("tradeNotificationText, a reprint", () => {
  const original = { serial: 12, estimated: false };
  const reprint = { serial: 1270, estimated: false, reprint: true as const };
  const text = (payload: Partial<TradePayload>) =>
    tradeNotificationText(
      fromPartial<TradePayload>({ copy: { asked: original, sent: reprint }, ...payload }),
      "mia",
    );
  const acceptBy = "2027-01-02T12:00:00.000Z";
  const breaksAt = acceptBy;

  test("a wrong copy sent", () => {
    check(text({ event: "wrong_copy" })).toBe(
      "In your trade with mia, #1270 (Reprint) was sent where the trade asks for #12",
    );
    check(text({ event: "wrong_copy", acceptBy })).toStartWith(
      "In your trade with mia, #1270 (Reprint) was sent where the trade asks for #12. It counts as accepted on Jan",
    );
  });

  test("a wrong copy declined", () => {
    check(text({ event: "wrong_copy_declined" })).toBe(
      "mia declined #1270 (Reprint). They still need #12",
    );
  });

  test("a wrong copy coming up for automatic acceptance", () => {
    check(text({ event: "wrong_copy_due", acceptBy })).toStartWith(
      "In your trade with mia, #1270 (Reprint) counts as accepted in place of #12 on Jan",
    );
    check(text({ event: "wrong_copy_due" })).toBe(
      "In your trade with mia, #1270 (Reprint) counts as accepted in place of #12 soon unless you decline",
    );
  });

  test("a wrong copy accepted automatically", () => {
    check(text({ event: "wrong_copy_auto_accepted" })).toBe(
      "In your trade with mia, #1270 (Reprint) was accepted in place of #12",
    );
  });

  test("an objekt that left the wallet", () => {
    check(text({ event: "away", breaksAt, away: { asked: reprint, byYou: true } })).toStartWith(
      "Your #1270 (Reprint) in your trade with mia left your wallet.",
    );
    check(text({ event: "away", breaksAt, away: { asked: reprint, byYou: false } })).toStartWith(
      "mia's #1270 (Reprint) left their wallet.",
    );
  });

  test("a payload stored without the mark reads as it did", () => {
    const sent = { serial: 1270, estimated: false };
    check(text({ event: "wrong_copy", copy: { asked: original, sent } })).toBe(
      "In your trade with mia, #1270 was sent where the trade asks for #12",
    );
  });
});

describe("offerSummary", () => {
  const collections = fromPartial<Collections>({
    jiwoo: { artist: "triples", member: "JiWoo", season: "Atom01", collectionNo: "107Z" },
    seoyeon: { artist: "triples", member: "SeoYeon", season: "Atom01", collectionNo: "204Z" },
  });
  const item = (collectionSlug: string, extra: Partial<OfferItemView> = {}) =>
    fromPartial<OfferItemView>({ collectionSlug, objektId: "1", serial: 12, ...extra });
  const reprint = item("jiwoo", { objektId: "2", serial: 1270, reprint: true });
  const summary = (give: OfferItemView[], get = [item("seoyeon", { serial: 537 })]) =>
    offerSummary({ give, get, topup: null }, collections);

  test("marks a reprint and not an original", () => {
    check(summary([reprint])).toBe("JiWoo A107Z (Reprint) ⇄ SeoYeon A204Z");
    check(summary([item("jiwoo")])).toBe("JiWoo A107Z ⇄ SeoYeon A204Z");
  });

  test("an ask for any copy has no mark", () => {
    const any = item("jiwoo", { objektId: null, serial: null });
    check(summary([item("seoyeon")], [any])).toBe("SeoYeon A204Z ⇄ JiWoo A107Z");
  });

  test("a reprint past the two names shown is only counted", () => {
    const give = [item("jiwoo"), item("seoyeon"), item("jiwoo"), reprint];
    check(summary(give)).toBe("JiWoo A107Z, SeoYeon A204Z, +2 ⇄ SeoYeon A204Z");
  });
});
