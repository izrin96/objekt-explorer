import { afterEach, describe, test } from "bun:test";

import type { OfferItemView, OfferPayload, OfferView, TradePayload } from "@repo/api/schemas/offer";
import { fromPartial } from "@total-typescript/shoehorn";

import { overwriteGetLocale } from "@/paraglide/runtime";
import { check } from "@/test/check";

import {
  cancelledLines,
  canFixCard,
  expiresLabel,
  goneMark,
  itemLabel,
  offerNotificationText,
  offerSides,
  sideCount,
  tradeNotificationText,
} from "./format";
import type { Collections } from "./pick";

afterEach(() => overwriteGetLocale(() => "en"));

describe("sideCount", () => {
  test("the number alone, and of 200 from 180", () => {
    check([0, 179, 180, 200].map(sideCount)).toEqual(["0", "179", "180 of 200", "200 of 200"]);
  });
});

describe("expiresLabel", () => {
  const now = Date.parse("2027-01-02T00:00:00Z");
  const inMinutes = (minutes: number) =>
    expiresLabel(new Date(now + minutes * 60_000).toISOString(), now);

  test("hours round up, as the row and the strip do; under an hour it keeps its minutes", () => {
    check([45, 60, 61, 140, 180, 23.5 * 60, 35.5 * 60].map(inMinutes)).toEqual([
      "Expires in 45 minutes",
      "Expires in 1 hour",
      "Expires in 2 hours",
      "Expires in 3 hours",
      "Expires in 3 hours",
      "Expires in 24 hours",
      "Expires tomorrow",
    ]);
  });
});

describe("canFixCard", () => {
  const shown = (cancelReason: OfferView["cancelReason"], latest = true) =>
    canFixCard({ cancelReason, latest });

  test("only for the newest offer, cancelled over an objekt", () => {
    check([shown("reserved"), shown("token_moved"), shown("not_transferable")]).toEqual([
      true,
      true,
      true,
    ]);
    check(shown("reserved", false)).toBe(false);
  });

  test("not for another reason, nor for one that is unsaid", () => {
    check([shown("sanction"), shown("blocked"), shown(null)]).toEqual([false, false, false]);
  });
});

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

describe("offerSides", () => {
  const collections = fromPartial<Collections>({
    jiwoo: { artist: "triples", member: "JiWoo", season: "Atom01", collectionNo: "107Z" },
    seoyeon: { artist: "triples", member: "SeoYeon", season: "Atom01", collectionNo: "204Z" },
  });
  const item = (collectionSlug: string, extra: Partial<OfferItemView> = {}) =>
    fromPartial<OfferItemView>({ collectionSlug, objektId: "1", serial: 12, ...extra });
  const reprint = item("jiwoo", { objektId: "2", serial: 1270, reprint: true });
  const sides = (give: OfferItemView[], get: OfferItemView[], topup: OfferView["topup"] = null) =>
    offerSides({ give, get, topup }, collections);
  const summary = (give: OfferItemView[], get = [item("seoyeon", { serial: 537 })]) => {
    const { get: gets, give: gives } = sides(give, get);
    return { get: gets.whole + gets.names, give: gives.whole + gives.names };
  };
  const money = (payer: "you" | "them", amount = "120.00", currency = "USD") =>
    fromPartial<OfferView["topup"]>({ payer, amount, currency });

  test("marks a reprint and not an original", () => {
    check(summary([reprint])).toEqual({ get: "SeoYeon A204Z", give: "JiWoo A107Z (Reprint)" });
    check(summary([item("jiwoo")])).toEqual({ get: "SeoYeon A204Z", give: "JiWoo A107Z" });
  });

  test("an ask for any copy has no mark", () => {
    const any = item("jiwoo", { objektId: null, serial: null });
    check(summary([item("seoyeon")], [any])).toEqual({ get: "JiWoo A107Z", give: "SeoYeon A204Z" });
  });

  test("a reprint past the two names shown is only counted", () => {
    const give = [item("jiwoo"), item("seoyeon"), item("jiwoo"), reprint];
    check(summary(give)).toEqual({ get: "SeoYeon A204Z", give: "JiWoo A107Z, SeoYeon A204Z, +2" });
  });

  test("the amount stands before the names, apart from what may be cut", () => {
    check(sides([item("jiwoo"), item("seoyeon")], [item("seoyeon")], money("you"))).toEqual({
      get: { whole: "", names: "SeoYeon A204Z" },
      give: { whole: "$120.00", names: ", JiWoo A107Z, SeoYeon A204Z" },
    });
    check(sides([], [item("seoyeon")], money("them", "1500000", "IDR")).get.names).toBe(
      ", SeoYeon A204Z",
    );
  });

  test("in Korean the names keep the space of the word that joins them", () => {
    overwriteGetLocale(() => "ko");
    check(sides([item("jiwoo")], [], money("you", "1500000", "KRW")).give).toEqual({
      whole: "₩1,500,000",
      names: " 및 JiWoo A107Z",
    });
  });

  test("money alone, or nothing, is never cut", () => {
    check(sides([], [item("seoyeon")], money("you")).give).toEqual({ whole: "$120.00", names: "" });
    check(sides([], [item("seoyeon")]).give).toEqual({ whole: "Nothing", names: "" });
  });
});

describe("what ended a cancelled offer", () => {
  const collections = fromPartial<Collections>({
    lynn: { artist: "triples", member: "Lynn", season: "Cream01", collectionNo: "312Z" },
    heejin: { artist: "artms", member: "HeeJin", season: "Atom01", collectionNo: "101Z" },
  });
  const item = (collectionSlug: string, serial: number, extra: Partial<OfferItemView> = {}) =>
    fromPartial<OfferItemView>({ collectionSlug, objektId: String(serial), serial, ...extra });
  const lynn = (serial: number) => item("lynn", serial, { gone: true });
  const heejin = (serial: number) => item("heejin", serial, { gone: true });
  const card = (
    cancelReason: OfferView["cancelReason"],
    give: OfferItemView[],
    get: OfferItemView[],
    status: OfferView["status"] = "cancelled",
  ) =>
    cancelledLines({ status, cancelReason, give, get }, "jinsoul.blue", (it) =>
      itemLabel(it, collections),
    );
  const kept = item("lynn", 9);

  test("names each person for each reason", () => {
    check(card("reserved", [heejin(80)], [kept])).toEqual(["You traded HeeJin A101Z #80"]);
    check(card("reserved", [], [lynn(301)])).toEqual(["jinsoul.blue traded Lynn C312Z #301"]);
    check(card("token_moved", [heejin(80)], [])).toEqual(["HeeJin A101Z #80 left your wallet"]);
    check(card("token_moved", [], [lynn(301)])).toEqual([
      "Lynn C312Z #301 left jinsoul.blue's wallet",
    ]);
    check(card("not_transferable", [heejin(80)], [])).toEqual([
      "Your HeeJin A101Z #80 can no longer be transferred",
    ]);
    check(card("not_transferable", [], [lynn(301)])).toEqual([
      "jinsoul.blue's Lynn C312Z #301 can no longer be transferred",
    ]);
  });

  test("names the first of several and counts the rest", () => {
    check(card("reserved", [kept, lynn(301), lynn(302), heejin(80)], [])).toEqual([
      "You traded Lynn C312Z #301 and 2 more",
    ]);
  });

  test("a line for each person, the reader's own first", () => {
    check(card("token_moved", [heejin(80)], [lynn(301), lynn(302)])).toEqual([
      "HeeJin A101Z #80 left your wallet",
      "Lynn C312Z #301 and 1 more left jinsoul.blue's wallet",
    ]);
  });

  test("keeps the general reason with nothing marked", () => {
    check(card("reserved", [kept], [])).toEqual(["an objekt in it was traded"]);
    check(card("token_moved", [kept], [])).toEqual(["an objekt in it left its wallet"]);
    check(card("sanction", [kept], [])).toEqual(["an account in it can't trade right now"]);
  });

  test("says nothing without a reason, or while not cancelled", () => {
    check(card(null, [lynn(301)], [])).toEqual([]);
    check(card("reserved", [lynn(301)], [], "declined")).toEqual([]);
  });

  test("marks by reason, and not without one", () => {
    check(goneMark("reserved")).toBe("Traded");
    check(goneMark("token_moved")).toBe("Left the wallet");
    check(goneMark("not_transferable")).toBe("Not transferable");
    check(goneMark(null)).toBe(null);
  });

  const note = (payload: Partial<OfferPayload>) =>
    offerNotificationText(
      fromPartial<OfferPayload>({ event: "cancelled", ...payload }),
      "jinsoul.blue",
      collections,
    );
  const gone = (collectionSlug: string, serial: number, byYou: boolean, more = 0) => ({
    byYou,
    collectionSlug,
    serial,
    serialEstimated: false,
    more,
  });

  test("the notification says it in the card's words", () => {
    check(note({ reason: "reserved", gone: [gone("lynn", 301, false)] })).toBe(
      "Your offer with jinsoul.blue was cancelled: jinsoul.blue traded Lynn C312Z #301",
    );
    check(note({ reason: "reserved", gone: [gone("heejin", 80, true, 2)] })).toBe(
      "Your offer with jinsoul.blue was cancelled: You traded HeeJin A101Z #80 and 2 more",
    );
    const both = [gone("heejin", 80, true), gone("lynn", 301, false)];
    check(note({ reason: "token_moved", gone: both })).toBe(
      "Your offer with jinsoul.blue was cancelled: HeeJin A101Z #80 left your wallet · Lynn C312Z #301 left jinsoul.blue's wallet",
    );
  });

  test("a notification without it, or without a reason, reads as before", () => {
    check(note({ reason: "reserved" })).toBe(
      "Your offer with jinsoul.blue was cancelled: an objekt in it was traded",
    );
    check(note({ reason: null })).toBe("Your offer with jinsoul.blue was cancelled");
  });
});
