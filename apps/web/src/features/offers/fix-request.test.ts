import { describe, expect, test } from "bun:test";

import type { OfferView } from "@repo/api/schemas/offer";
import { fromPartial } from "@total-typescript/shoehorn";

import { initialTopup, offerInput } from "./builder/draft";
import { isPurchase, moneyView } from "./builder/money";
import { type Fix, fixRequest } from "./fix-request";

const item = (
  collectionSlug: string,
  objektId: string | null = null,
  listSlug: string | null = null,
) => ({
  collectionSlug,
  objektId,
  serial: objektId === null ? null : Number(objektId),
  serialEstimated: false,
  listSlug,
  sentAt: null,
  notWanted: false,
});

const fix = (offer: Partial<OfferView> = {}, extra: Partial<Fix> = {}) => {
  const view = fromPartial<OfferView>({
    id: 881,
    conversationId: 4,
    mine: true,
    give: [item("lynn", "301"), item("lynn", "302")],
    get: [item("heejin", "80", "spares")],
    topup: null,
    note: "both, please",
    post: { slug: "spares", name: "spares", id: 12, tags: ["wtt"] },
    ...offer,
  });
  return fromPartial<Fix>({
    offer: view,
    collections: {},
    leftOut: [item("lynn", "301")],
    give: [item("lynn", "302")],
    get: [{ ...item("heejin", "80", "spares"), kept: false, setGone: false }],
    sets: [],
    asked: { objektIds: [], anyCopy: {} },
    answers: offer.mine === false,
    receiveAt: null,
    ...extra,
  });
};

describe("fixRequest", () => {
  test("the sender starts on the offer's post, with their note", () => {
    const request = fixRequest(fix(), "Ann");
    expect(request).toMatchObject({
      to: { conversationId: 4 },
      startPost: 12,
      onSale: false,
      fix: { id: 881, answers: false, had: { give: true, get: true } },
      prefill: { note: "both, please", topup: undefined, asksPrice: false },
    });
    expect(request.counter).toBeUndefined();
    expect(request.prefill?.give?.map((pick) => pick.key)).toEqual(["302"]);
    expect(request.prefill?.get).toMatchObject([{ key: "80", kept: false, listSlug: "spares" }]);
    expect(request.fix?.leftOut.map((left) => left.objektId)).toEqual(["301"]);
  });

  test("meetsRatio comes through, and an old server's answer has none", () => {
    expect(fixRequest(fix({}, { meetsRatio: true }), "Ann").fix?.meetsRatio).toBe(true);
    expect(fixRequest(fix(), "Ann").fix?.meetsRatio).toBeUndefined();
  });

  test("the recipient starts on no post, without the sender's note", () => {
    const request = fixRequest(
      fix({ mine: false }, { get: [{ ...item("lynn", "302"), kept: true, setGone: false }] }),
      "Ann",
    );
    expect(request.startPost).toBeUndefined();
    expect(request.fix?.answers).toBe(true);
    expect(request.prefill?.note).toBeUndefined();
    expect(request.prefill?.get).toMatchObject([{ key: "302", kept: true }]);
  });

  test("a post that is gone starts nowhere", () => {
    const post = { slug: "spares", name: "spares", id: null, tags: [] };
    expect(fixRequest(fix({ post }), "Ann").startPost).toBeUndefined();
    expect(fixRequest(fix({ post: null }), "Ann").startPost).toBeUndefined();
  });

  test("a whole set comes as its picks, an ask from a broken one is marked", () => {
    const flags = { transferable: true, reserved: false, inOpenOffer: [], copies: null };
    const set = fromPartial<Fix["sets"][number]>({
      id: 7,
      listSlug: "spares",
      size: 2,
      open: true,
      items: [
        { ...item("a", "1", "spares"), ...flags, bySerial: false },
        { ...item("b", "2", "spares"), ...flags, bySerial: false },
      ],
    });
    const get = [{ ...item("c", null, "spares"), kept: false, setGone: true }];
    const { prefill } = fixRequest(fix({}, { get, sets: [set] }), "Ann");
    expect(prefill?.get).toMatchObject([
      { key: "any:c", setGone: true },
      { key: "1", setId: 7 },
      { key: "2", setId: 7 },
    ]);
    expect(prefill?.sets).toEqual([set]);
  });

  test("money stays with who paid it, and counts as something on their side", () => {
    const topup = { amount: "3000.00", currency: "KRW", payer: "you" as const };
    const request = fixRequest(fix({ topup, give: [] }), "Ann");
    expect(request.prefill?.topup).toEqual({ amount: 3000, currency: "KRW", payer: "from" });
    expect(request.fix?.had).toEqual({ give: true, get: true });
    expect(request.prefill?.asksPrice).toBe(false);
  });

  test("a counter of the presser's that was on no post starts on none", () => {
    const request = fixRequest(fix({ post: null, parentId: 7 }, { answers: true }), "Ann");
    expect(request.startPost).toBeUndefined();
    expect(request.fix?.answers).toBe(true);
    expect(request.prefill?.note).toBe("both, please");
  });

  test("starts on the profile the presser had chosen", () => {
    const receiveAt = `0x${"a".repeat(40)}`;
    expect(fixRequest(fix({}, { receiveAt }), "Ann").prefill?.receiveAt).toBe(receiveAt);
    expect(fixRequest(fix(), "Ann").prefill?.receiveAt).toBeNull();
  });

  test("an offer that asked for a price asks again", () => {
    const request = fixRequest(fix({ give: [] }), "Ann");
    expect(request.prefill?.asksPrice).toBe(true);
    expect(request.fix).toMatchObject({ buys: true, had: { give: false } });
  });

  test("what they asked for is never off their Want", () => {
    const request = fixRequest(
      fix({}, { asked: { objektIds: ["80"], anyCopy: { heejin: 2 } } }),
      "Ann",
    );
    expect(request.fix?.asked).toEqual({ ids: new Set(["80"]), anyCopy: new Map([["heejin", 2]]) });
  });
});

describe("the money of an unchanged fix", () => {
  const amount = "4000.00";
  const topups = [
    null,
    { amount, currency: "KRW", payer: "you" as const },
    { amount, currency: "KRW", payer: "them" as const },
  ];
  const gives = [[], [item("lynn", "301")], [item("lynn", "301"), item("lynn", "302")]];
  const cases = topups.flatMap((topup) =>
    gives.flatMap((give) =>
      [true, false].flatMap((mine) =>
        [true, false].flatMap((answers) =>
          [true, false].map((onSale) => ({ topup, give, mine, answers: !mine || answers, onSale })),
        ),
      ),
    ),
  );

  test("is the cancelled offer's, whichever post it opens on and whatever went", () => {
    for (const { topup, give, mine, answers, onSale } of cases) {
      const left = give.slice(1);
      const request = fixRequest(fix({ topup, give, mine }, { give: left, answers }), "Ann");
      const { prefill } = request;
      const view = moneyView(initialTopup(prefill?.topup, undefined, prefill?.asksPrice), {
        buying: isPurchase({ onSale, gives: left.length, answering: answers, fix: request.fix }),
        fill: { amount: 6000, code: "USD" },
        start: { currency: "USD", status: "ready" },
        payerStart: "from",
      });
      const sent = offerInput(request.to, { give: [], get: [], topup: view, note: "" }).topup;
      expect(sent).toEqual(prefill?.topup);
      expect(sent?.payer).toBe(topup ? (topup.payer === "you" ? "from" : "to") : undefined);
    }
  });

  test("a new offer on the same sale post fills in the total", () => {
    expect(isPurchase({ onSale: true, gives: 0, answering: false, fix: undefined })).toBe(true);
    expect(isPurchase({ onSale: true, gives: 1, answering: false, fix: undefined })).toBe(false);
    expect(isPurchase({ onSale: true, gives: 0, answering: true, fix: undefined })).toBe(false);
    expect(isPurchase({ onSale: false, gives: 0, answering: false, fix: undefined })).toBe(false);
  });
});
