import { describe, expect, test } from "bun:test";

import type { AskingTotal, ListPrices } from "@repo/api/schemas/asking-total";
import { TOPUP_MAX } from "@repo/api/schemas/offer";
import { fromPartial } from "@total-typescript/shoehorn";

import { askingTotal } from "@/features/offers/asking-total";
import type { OfferPick } from "@/features/offers/pick";
import { totalOf } from "@/features/offers/quantity";
import { partnerSet } from "@/features/offers/set-fixture";
import { picksOfSet } from "@/features/offers/set-picks";

import {
  holdsDraft,
  initialTopup,
  offerInput,
  toggleTopup,
  topupForNear,
  topupRestored,
  type TopupState,
  topupWithoutNear,
} from "./draft";
import {
  askPrice,
  canTakeTotal,
  currencyStart,
  editAmount,
  editCurrency,
  type Fill,
  fillOf,
  heldTopup,
  type MoneyContext,
  moneyView,
  namePrice,
  payerStartOf,
  payHint,
  pickPayer,
  postChanged,
  takeTotal,
} from "./money";
import { offerOnOf, postChoicesOf } from "./post-choice";

const codes = ["KRW", "USD"];
const krw = (amount: number): Fill => ({ amount, code: "KRW" });
const start = (currency: string, status: "ready" | "loading" | "failed" = "ready") => ({
  currency,
  status,
});

const buy = (fill: Fill | null, over: Partial<MoneyContext> = {}): MoneyContext => ({
  buying: true,
  fill,
  start: start("KRW"),
  payerStart: "from",
  ...over,
});
const swap = (fill: Fill | null, over: Partial<MoneyContext> = {}) =>
  buy(fill, { buying: false, ...over });

const off = initialTopup(undefined, undefined);
const near = [fromPartial<OfferPick>({ key: "n", collectionSlug: "n" })];
const open: TopupState = { ...off, on: true };
const typed: TopupState = {
  ...off,
  on: true,
  edited: true,
  amount: 8000,
  chosenCurrency: "USD",
  payer: "from",
};
const typedForThem: TopupState = { ...typed, amount: 5000, payer: "to" };
const emptied: TopupState = { ...off, edited: true, chosenCurrency: "USD" };
const asked: TopupState = { ...off, asked: true };

const sent = (t: TopupState, c: MoneyContext) =>
  offerInput({ conversationId: 7 }, { give: [], get: [], topup: moneyView(t, c), note: "" }).topup;

const following = (amount: number | null, currency = "KRW") => ({
  place: "pay",
  on: true,
  amount,
  currency,
  payer: "from",
  following: true,
  asked: false,
});
const closed = { place: "topup", on: false, following: false, asked: false };

describe("states in a purchase", () => {
  test("off follows the fill, or is blank", () => {
    expect(moneyView(off, buy(krw(9000)))).toMatchObject(following(9000));
    expect(moneyView(off, buy(null))).toMatchObject(following(null));
  });

  test("open follows, and shows no currency left in the state", () => {
    const t = { ...open, chosenCurrency: "USD" };
    expect(moneyView(t, buy(krw(9000)))).toMatchObject(following(9000));
    expect(moneyView(t, buy(null))).toMatchObject(following(null));
  });

  test("typed shows the sender's amount and currency", () => {
    expect(moneyView(typed, buy(krw(9000)))).toMatchObject({
      place: "pay",
      on: true,
      amount: 8000,
      currency: "USD",
      payer: "from",
      following: false,
    });
  });

  test("typed for them follows, with the stored amount out of sight", () => {
    expect(moneyView(typedForThem, buy(krw(9000)))).toMatchObject(following(9000));
    expect(moneyView(typedForThem, buy(null))).toMatchObject(following(null));
    expect(sent(typedForThem, buy(null))).toBeUndefined();
  });

  test("emptied is blank in the chosen currency and does not follow", () => {
    for (const t of [emptied, { ...emptied, on: true, payer: "from" as const }]) {
      expect(moneyView(t, buy(krw(9000)))).toMatchObject({
        place: "pay",
        on: true,
        amount: null,
        currency: "USD",
        following: false,
      });
    }
  });

  test("asked sends no money", () => {
    expect(moneyView(asked, buy(krw(9000)))).toMatchObject({
      place: "pay",
      on: false,
      amount: null,
      following: false,
      asked: true,
    });
    expect(sent(asked, buy(krw(9000)))).toBeUndefined();
  });
});

describe("states in a top-up", () => {
  test("off is closed", () => {
    expect(moneyView(off, swap(krw(9000)))).toMatchObject(closed);
  });

  test("open is blank, in the starting currency, paid by who a top-up starts with", () => {
    const view = { place: "topup", on: true, amount: null, currency: "KRW", following: false };
    expect(moneyView(open, swap(krw(9000)))).toMatchObject({ ...view, payer: "from" });
    expect(moneyView(open, swap(null, { payerStart: "to" }))).toMatchObject({
      ...view,
      payer: "to",
    });
  });

  test("typed is open with that amount, paid by the sender", () => {
    expect(moneyView(typed, swap(krw(9000)))).toMatchObject({
      place: "topup",
      on: true,
      amount: 8000,
      currency: "USD",
      payer: "from",
    });
  });

  test("typed for them is open with that amount, paid by them", () => {
    expect(moneyView(typedForThem, swap(krw(9000)))).toMatchObject({
      place: "topup",
      on: true,
      amount: 5000,
      currency: "USD",
      payer: "to",
    });
  });

  test("emptied is open and blank if on, else closed", () => {
    expect(moneyView({ ...emptied, on: true }, swap(krw(9000)))).toMatchObject({
      place: "topup",
      on: true,
      amount: null,
    });
    expect(moneyView(emptied, swap(krw(9000)))).toMatchObject(closed);
  });

  test("asked is closed", () => {
    expect(moneyView(asked, swap(krw(9000)))).toMatchObject(closed);
  });
});

describe("events", () => {
  const near1 = { verb: "sell", picks: near } as const;
  const nearBuy = { verb: "buy", picks: near } as const;
  const openedByBuy = initialTopup(undefined, nearBuy);

  test("a new fill moves a followed amount and no other", () => {
    expect(moneyView(off, buy(krw(9000))).amount).toBe(9000);
    expect(moneyView(off, buy(krw(12_000))).amount).toBe(12_000);
    expect(moneyView(off, buy(null)).amount).toBeNull();
    for (const t of [typed, emptied, asked]) {
      expect(moneyView(t, buy(krw(12_000)))).toEqual(moneyView(t, buy(krw(9000))));
    }
  });

  test("a prefill of objekts follows, a near match opens, a counter's top-up is typed", () => {
    expect(moneyView(initialTopup(undefined, undefined), buy(krw(9000)))).toMatchObject(
      following(9000),
    );
    expect(initialTopup(undefined, near1)).toMatchObject({ on: true, edited: false, payer: "to" });
    for (const payer of ["from", "to"] as const) {
      const t = initialTopup({ amount: 10, currency: "USD", payer }, undefined);
      expect(t.edited).toBe(true);
      expect(moneyView(t, swap(null))).toMatchObject({
        on: true,
        amount: 10,
        currency: "USD",
        payer,
      });
    }
  });

  test("changing the amount keeps the shown currency and payer", () => {
    const own = editAmount(off, moneyView(off, buy(krw(9000))), 8000);
    expect(moneyView(own, buy(krw(9000)))).toMatchObject({
      amount: 8000,
      currency: "KRW",
      payer: "from",
      following: false,
    });
    const theirs = editAmount(open, moneyView(open, swap(null, { payerStart: "to" })), 8000);
    expect(theirs).toMatchObject({ on: true, edited: true, chosenCurrency: "KRW", payer: "to" });
  });

  test("the amount already shown is no edit", () => {
    expect(editAmount(off, moneyView(off, buy(krw(9000))), 9000)).toBe(off);
    expect(editAmount(off, moneyView(off, buy(null)), null)).toBe(off);
    expect(editAmount(typed, moneyView(typed, swap(null)), 8000)).toBe(typed);
  });

  test("emptying the amount in a purchase closes it and does not refill", () => {
    const t = editAmount(off, moneyView(off, buy(krw(9000))), null);
    expect(t).toMatchObject({ on: false, edited: true, amount: null, payer: null });
    expect(moneyView(t, buy(krw(12_000)))).toMatchObject({
      on: true,
      amount: null,
      currency: "KRW",
      following: false,
    });
    expect(moneyView(t, swap(krw(12_000)))).toMatchObject(closed);
  });

  test("emptying the amount in a top-up leaves it open with its payer", () => {
    const t = editAmount(typedForThem, moneyView(typedForThem, swap(null)), null);
    expect(moneyView(t, swap(krw(9000)))).toMatchObject({
      on: true,
      amount: null,
      currency: "USD",
      payer: "to",
    });
  });

  test("changing the currency blanks a followed amount", () => {
    const t = editCurrency(off, moneyView(off, buy(krw(9000))), "USD");
    expect(moneyView(t, buy(krw(9000)))).toMatchObject({
      on: true,
      amount: null,
      currency: "USD",
      following: false,
    });
    expect(moneyView(t, swap(krw(9000)))).toMatchObject(closed);
  });

  test("changing the currency keeps a typed amount", () => {
    for (const c of [buy(krw(9000)), swap(krw(9000))]) {
      const t = editCurrency(typed, moneyView(typed, c), "KRW");
      expect(moneyView(t, c)).toMatchObject({ amount: 8000, currency: "KRW", following: false });
    }
  });

  test("changing the currency of an open top-up keeps it open and blank", () => {
    const t = editCurrency(open, moneyView(open, swap(null)), "USD");
    expect(t).toEqual({ ...open, chosenCurrency: "USD" });
  });

  test("the currency already shown is no edit", () => {
    expect(editCurrency(off, moneyView(off, buy(krw(9000))), "KRW")).toBe(off);
    expect(editCurrency(typed, moneyView(typed, buy(null)), "USD")).toBe(typed);
  });

  test("picking who pays changes only the payer", () => {
    expect(pickPayer(typed, "to")).toEqual({ ...typed, payer: "to" });
    expect(pickPayer(open, "from")).toEqual({ ...open, payer: "from" });
  });

  test("taking the total in a purchase follows again", () => {
    for (const t of [typed, emptied, asked, typedForThem]) {
      const next = takeTotal(t, moneyView(t, buy(krw(9000))), krw(9000));
      expect(next).toEqual(off);
      expect(moneyView(next, buy(krw(12_000)))).toMatchObject(following(12_000));
    }
  });

  test("taking the total in a top-up types it once, paid by the sender", () => {
    for (const t of [off, open, typedForThem, emptied, asked]) {
      const next = takeTotal(t, moneyView(t, swap(krw(9000))), krw(9000));
      expect(next.asked).toBe(false);
      expect(moneyView(next, swap(krw(12_000)))).toMatchObject({
        on: true,
        amount: 9000,
        currency: "KRW",
        payer: "from",
      });
    }
  });

  test("asking for a price clears the money and keeps only a near buy", () => {
    expect(askPrice(emptied)).toEqual(asked);
    expect(askPrice({ ...typed, near: near1 })).toEqual(asked);
    expect(askPrice({ ...typed, near: nearBuy })).toEqual({ ...openedByBuy, asked: true });
  });

  test("naming a price after all follows again", () => {
    expect(namePrice(asked)).toEqual(off);
    expect(namePrice({ ...openedByBuy, asked: true })).toEqual(openedByBuy);
  });

  test("a first objekt to give takes a filled amount and leaves a typed one", () => {
    expect(moneyView(off, swap(krw(9000)))).toMatchObject(closed);
    expect(sent(off, swap(krw(9000)))).toBeUndefined();
    expect(sent(typed, swap(krw(9000)))).toEqual({ amount: 8000, currency: "USD", payer: "from" });
  });

  test("with the last objekt to give gone, only what the sender typed stays", () => {
    expect(moneyView(open, buy(krw(9000)))).toMatchObject(following(9000));
    expect(moneyView(typed, buy(krw(9000)))).toMatchObject({ amount: 8000, following: false });
  });

  test("another post ends asking and an emptied amount, never a typed one", () => {
    const change = (t: TopupState) => postChanged(t, moneyView(t, buy(krw(9000))));
    expect(change(asked)).toEqual(off);
    expect(change(emptied)).toEqual(off);
    expect(change({ ...emptied, on: true })).toEqual(open);
    expect(change(typed)).toBe(typed);
    expect(change(typedForThem)).toBe(typedForThem);
    expect(change(off)).toBe(off);
    expect(change(open)).toBe(open);
  });

  test("another post ends a near match's hold on a purchase, not on a swap", () => {
    for (const t of [openedByBuy, askPrice(openedByBuy), initialTopup(undefined, near1)]) {
      expect(postChanged(t, moneyView(t, buy(krw(9000))))).toEqual(off);
      const left = postChanged(t, moneyView(t, swap(krw(9000))));
      expect(left).toEqual({ ...t, asked: false });
    }
  });

  test("another post leaves a typed amount in the currency it was typed in", () => {
    const loading = swap(null, { start: currencyStart(null, ["USD"], "loading", "KRW") });
    const t = editAmount(open, moneyView(open, loading), 9000);
    const changed = postChanged(t, moneyView(t, swap(null)));
    expect(sent(changed, swap(null, { start: start("USD") }))).toEqual({
      amount: 9000,
      currency: "KRW",
      payer: "from",
    });
    expect(postChanged(t, moneyView(t, loading))).toBe(t);
  });

  test("adding a top-up opens it blank, or typed with a remembered number", () => {
    expect(moneyView(toggleTopup(off, true), swap(null))).toMatchObject({
      on: true,
      amount: null,
    });
    const back = toggleTopup({ ...typed, on: false, edited: false }, true);
    expect(back).toEqual(typed);
  });

  test("removing a top-up closes it and remembers the number", () => {
    const t = toggleTopup(typedForThem, false);
    expect(t).toEqual({ ...typedForThem, on: false, edited: false });
    expect(moneyView(t, swap(null))).toMatchObject(closed);
  });

  test("a near sell opens a blank top-up for them to pay, from any closed state", () => {
    const { on: _on, ...left } = moneyView(open, swap(null, { payerStart: "to" }));
    for (const t of [off, emptied, asked]) {
      const next = topupForNear({ ...t, chosenCurrency: null }, "sell", near, true);
      expect(moneyView(next, swap(krw(9000)))).toMatchObject({ ...left, on: true });
    }
    expect(topupForNear(open, "sell", near, false)).toBe(open);
    expect(topupForNear(typed, "sell", near, true)).toBe(typed);
  });

  test("a near buy leaves the money of a purchase as it was", () => {
    for (const t of [off, open, typed, typedForThem, emptied, asked]) {
      for (const c of [buy(krw(9000)), buy(null)]) {
        expect(moneyView(topupForNear(t, "buy", near, true), c)).toEqual(moneyView(t, c));
      }
    }
  });

  test("a near buy in a swap opens a blank top-up for the sender to pay", () => {
    for (const t of [off, emptied, asked]) {
      const next = topupForNear({ ...t, chosenCurrency: null }, "buy", near, false);
      expect(moneyView(next, swap(krw(9000)))).toMatchObject({
        on: true,
        amount: null,
        payer: "from",
      });
      expect(next.asked).toBe(false);
    }
  });

  test("removing the matches closes their top-up and forgets who pays", () => {
    const { topup, taken } = topupWithoutNear(initialTopup(undefined, near1));
    expect(topup).toEqual(off);
    expect(taken).toEqual(near1);
  });

  test("undo brings back only a top-up a near match had opened", () => {
    const opened = initialTopup(undefined, near1);
    const { topup, taken } = topupWithoutNear(opened);
    expect(topupRestored(topup, taken, false)).toEqual(opened);
    expect(topupRestored(off, null, true)).toBe(off);
  });
});

const spares: ListPrices = {
  currency: "KRW",
  objekts: { "537": 6000, "221": 3000, "1203": "qyop", "0": 0 },
  any: { "chaeyeon-105z": { price: { min: 5000, max: 8000 } } },
};
const serial = (objektId: string): OfferPick => ({
  key: objektId,
  collectionSlug: "seoyeon-204z",
  objektId,
  serial: Number(objektId),
  listSlug: "spares",
  flags: null,
});
const totals = (picks: OfferPick[], prices: ListPrices | undefined = spares) =>
  [askingTotal(picks, prices, () => true), totalOf(picks)] as const;

describe("fillOf", () => {
  const of = (picks: OfferPick[], prices?: ListPrices, known = codes) =>
    fillOf(...totals(picks, prices), known);

  test("every sendable copy priced fills the total, in the code of an alias", () => {
    expect(of([serial("537"), serial("221")])).toEqual(krw(9000));
    expect(of([serial("537")], { ...spares, currency: "won" })).toEqual(krw(6000));
  });

  test("a pick that can't be sent is in neither the total nor the count", () => {
    const sendable = (pick: OfferPick) => pick.objektId !== "1203";
    const total = askingTotal([serial("537"), serial("1203")], spares, sendable);
    expect(fillOf(total, 1, codes)).toEqual(krw(6000));
  });

  test("nothing picked", () => {
    expect(of([])).toBeNull();
  });

  test("one copy with no single price", () => {
    expect(of([serial("537"), serial("1203")])).toBeNull();
    const any = { ...serial("537"), objektId: null, collectionSlug: "chaeyeon-105z" };
    expect(of([any])).toBeNull();
  });

  test("a pick whose price is unknown, though the total does not count it", () => {
    const [total, sendable] = totals([serial("537"), serial("999")]);
    expect(total).toMatchObject({ counted: 1, count: 1 });
    expect(fillOf(total, sendable, codes)).toBeNull();
  });

  test("a code with no rate", () => {
    expect(of([serial("537")], spares, ["USD"])).toBeNull();
  });

  test("a total of 0 or above the limit", () => {
    expect(of([serial("0")])).toBeNull();
    const total: AskingTotal = { amount: TOPUP_MAX, counted: 1, count: 1, currency: "KRW" };
    expect(fillOf(total, 1, codes)).toEqual(krw(TOPUP_MAX));
    expect(fillOf({ ...total, amount: TOPUP_MAX + 1 }, 1, codes)).toBeNull();
  });
});

describe("fillOf with a set", () => {
  const usd: ListPrices = { currency: "USD", objekts: { "9": 6 }, any: {} };
  const fill = (price: number | null, loose: OfferPick[]) => {
    const set = partnerSet(7, ["a:1", "b:2", "c:3", "d:4"], { price });
    const picks = [...picksOfSet(set), ...loose];
    return fillOf(
      askingTotal(picks, usd, () => true, { 7: set }),
      totalOf(picks),
      codes,
    );
  };

  test("a priced set and a loose objekt fill their total", () => {
    expect(fill(9, [serial("9")])).toEqual({ amount: 15, code: "USD" });
  });

  test("a set with no price fills nothing", () => {
    expect(fill(null, [serial("9")])).toBeNull();
  });

  test("a set at 0 alone fills nothing", () => {
    expect(fill(0, [])).toBeNull();
  });
});

describe("currencyStart", () => {
  test("the post's code when it has a rate, in USD even while the rates load or fail", () => {
    expect(currencyStart("won", codes, "ready", "USD")).toEqual(start("KRW"));
    expect(currencyStart("USD", ["USD"], "loading", "USD")).toEqual(start("USD"));
    expect(currencyStart("USD", ["USD"], "failed", "USD")).toEqual(start("USD"));
  });

  test("loading while the rates load, with or without a post's code", () => {
    expect(currencyStart("KRW", ["USD"], "loading", "USD").status).toBe("loading");
    expect(currencyStart(null, ["USD"], "loading", "USD").status).toBe("loading");
  });

  test("the post's code, failed, when the rates failed", () => {
    expect(currencyStart("won", ["USD"], "failed", "USD")).toEqual(start("KRW", "failed"));
  });

  test("the sender's own when the code has no rate or there is no code", () => {
    expect(currencyStart("CHN", codes, "ready", "USD")).toEqual(start("USD"));
    expect(currencyStart(null, codes, "ready", "KRW")).toEqual(start("KRW"));
    expect(currencyStart(null, ["USD"], "failed", "USD")).toEqual(start("USD"));
  });
});

describe("payerStartOf", () => {
  const base = { counter: false, startWant: undefined, newAsk: false };
  const post = { postId: null, slug: "doubles", want: "wants" };
  const givesOn = (over: Partial<Parameters<typeof offerOnOf>[0]>) =>
    offerOnOf({ postKey: null, posts: [], ...base, ...over }).gives;
  const selling = { give: 1, get: 0 };
  const havePost = givesOn({ postKey: "doubles", posts: [post] });

  test("they pay on a Buy post, whatever is picked", () => {
    const gives = givesOn({ postKey: "wants", posts: [{ slug: "wants", buy: true }] });
    expect(payerStartOf({ ...selling, gives })).toBe("to");
    expect(payerStartOf({ gives, give: 0, get: 0 })).toBe("to");
  });

  test("they pay when the partner has only Buy posts", () => {
    expect(payerStartOf({ ...selling, gives: givesOn({ startWant: "wants" }) })).toBe("to");
  });

  test("Selling to a have post: they pay, with or without a want list, and on a sale post", () => {
    expect(payerStartOf({ ...selling, gives: havePost })).toBe("to");
    const unpaired = givesOn({ postKey: "doubles", posts: [{ ...post, want: null }] });
    expect(payerStartOf({ ...selling, gives: unpaired })).toBe("to");
    const [sale] = postChoicesOf(
      { lists: [{ slug: "selling", name: "selling", type: "sale", want: null }] },
      { lists: true, buy: true },
    );
    const onSale = givesOn({ postKey: "selling", posts: [sale!] });
    expect(payerStartOf({ ...selling, gives: onSale })).toBe("to");
  });

  test("Answering a request for a price: they pay in a counter that only gives", () => {
    expect(payerStartOf({ gives: givesOn({ counter: true }), give: 2, get: 0 })).toBe("to");
  });

  test("the sender pays once they ask for something, and while they give nothing", () => {
    for (const gives of [havePost, givesOn({ counter: true })]) {
      expect(payerStartOf({ gives, give: 2, get: 1 })).toBe("from");
      expect(payerStartOf({ gives, give: 0, get: 1 })).toBe("from");
      expect(payerStartOf({ gives, give: 0, get: 0 })).toBe("from");
    }
  });

  describe("after the start", () => {
    const viewOf = (t: TopupState, get: number) =>
      moneyView(t, swap(null, { payerStart: payerStartOf({ gives: havePost, give: 1, get }) }));

    test("Then asking for an objekt: an untouched payer goes back to the sender", () => {
      expect(viewOf(open, 0).payer).toBe("to");
      expect(viewOf(open, 1).payer).toBe("from");
    });

    test("Picked by hand: the picked payer stays when an ask is added", () => {
      const picked = pickPayer(open, "to");
      expect(viewOf(picked, 0).payer).toBe("to");
      expect(viewOf(picked, 1).payer).toBe("to");
      expect(viewOf(pickPayer(open, "from"), 0).payer).toBe("from");
    });

    test("a typed amount keeps the payer it was typed under", () => {
      const typed = editAmount(open, viewOf(open, 0), 8000);
      expect(viewOf(typed, 1)).toMatchObject({ payer: "to", amount: 8000 });
    });
  });
});

describe("payHint", () => {
  const hint = (
    picks: OfferPick[],
    {
      prices = spares as ListPrices | undefined,
      known = codes,
      rates = "ready" as Parameters<typeof currencyStart>[2],
    } = {},
  ) => {
    const [total, sendable] = [askingTotal(picks, prices, () => true), totalOf(picks)];
    const sale = prices?.currency ?? null;
    return payHint(
      total,
      sendable,
      fillOf(total, sendable, known),
      sale,
      currencyStart(sale, known, rates, "USD"),
    );
  };

  test("none with nothing to send", () => {
    expect(hint([])).toBeNull();
    expect(hint([], { known: ["USD"], rates: "failed" })).toBeNull();
  });

  test("the plain one over an amount the sender emptied", () => {
    expect(hint([serial("537")])).toBe("plain");
  });

  test("failed rates before anything about the picks", () => {
    expect(hint([serial("1203")], { known: ["USD"], rates: "failed" })).toBe("rates_failed");
  });

  test("no rate for the post's code", () => {
    expect(hint([serial("537")], { known: ["USD"] })).toBe("no_rate");
  });

  test("never no rate while the rates load or have failed", () => {
    for (const rates of ["loading", "failed"] as const) {
      expect(hint([serial("537")], { known: ["USD"], rates })).not.toBe("no_rate");
    }
  });

  test("no copy priced, or only some", () => {
    expect(hint([serial("1203")])).toBe("unpriced");
    expect(hint([serial("537"), serial("1203")])).toBe("partial");
    expect(hint([serial("537"), serial("999")])).toBe("partial");
  });

  test("a sale list with no currency has no price", () => {
    const total = askingTotal([serial("537")], undefined, () => true);
    expect(payHint(total, 1, null, null, start("USD"))).toBe("unpriced");
  });

  test("a total of 0 is plain", () => {
    expect(hint([serial("0")])).toBe("plain");
  });
});

describe("canTakeTotal", () => {
  test("not without a fill", () => {
    expect(canTakeTotal(null, moneyView(typed, buy(null)))).toBe(false);
  });

  test("not while the sender already pays it", () => {
    expect(canTakeTotal(krw(9000), moneyView(off, buy(krw(9000))))).toBe(false);
    const same = { ...typed, amount: 9000, chosenCurrency: "KRW" };
    expect(canTakeTotal(krw(9000), moneyView(same, swap(krw(9000))))).toBe(false);
  });

  test("with another amount, currency or payer, blank, asked or closed", () => {
    const fill = krw(9000);
    const same = { ...typed, amount: 9000, chosenCurrency: "KRW" };
    const others = [
      typed,
      { ...same, chosenCurrency: "USD" },
      { ...same, payer: "to" as const },
      { ...same, on: false },
      open,
    ];
    for (const t of others) expect(canTakeTotal(fill, moneyView(t, swap(fill)))).toBe(true);
    for (const t of [typed, emptied, asked]) {
      expect(canTakeTotal(fill, moneyView(t, buy(fill)))).toBe(true);
    }
  });
});

describe("heldTopup", () => {
  const isDraft = (t: TopupState, c: MoneyContext) =>
    holdsDraft(
      { give: [], get: near, topup: heldTopup(t, moneyView(t, c)), note: "" },
      { get: near },
    );

  test("an amount the site filled, a blank one and an asked price are no draft", () => {
    for (const t of [off, open, emptied, asked, initialTopup(undefined, undefined)]) {
      expect(isDraft(t, buy(krw(9000)))).toBe(false);
    }
  });

  test("a typed amount is a draft, also while a purchase hides it", () => {
    expect(isDraft(typed, buy(krw(9000)))).toBe(true);
    expect(isDraft(typedForThem, buy(krw(9000)))).toBe(true);
    expect(isDraft(toggleTopup(typedForThem, false), buy(krw(9000)))).toBe(false);
  });
});

describe("sequences", () => {
  test("a swap built get side first starts with no money", () => {
    expect(moneyView(off, buy(krw(9000)))).toMatchObject(following(9000));
    expect(moneyView(off, swap(krw(9000)))).toMatchObject(closed);
    expect(sent(off, swap(krw(9000)))).toBeUndefined();
  });

  test("a swap built after typing over the fill keeps the typed amount", () => {
    const t = editAmount(off, moneyView(off, buy(krw(8000))), 9000);
    expect(sent(t, swap(krw(8000)))).toEqual({ amount: 9000, currency: "KRW", payer: "from" });
  });

  test("undo after removing matches leaves a closed top-up closed", () => {
    expect(moneyView(off, swap(krw(9000)))).toMatchObject(closed);
    const { topup, taken } = topupWithoutNear(off);
    expect(moneyView(topup, buy(krw(6000)))).toMatchObject(following(6000));
    const back = topupRestored(topup, taken, false);
    expect(moneyView(back, swap(krw(9000)))).toMatchObject(closed);
    expect(back.amount).toBeNull();
  });

  test("undo brings a near match's top-up back open and blank", () => {
    const opened = initialTopup(undefined, { verb: "sell", picks: near });
    const { topup, taken } = topupWithoutNear(opened);
    expect(moneyView(topup, buy(krw(6000)))).toMatchObject(following(6000));
    expect(moneyView(topupRestored(topup, taken, false), swap(krw(9000)))).toMatchObject({
      on: true,
      amount: null,
      payer: "to",
    });
  });

  test("replacing the only give brings no money in", () => {
    expect(moneyView(off, swap(krw(9000)))).toMatchObject(closed);
    expect(moneyView(off, buy(krw(9000)))).toMatchObject(following(9000));
    expect(moneyView(off, swap(krw(9000)))).toMatchObject(closed);
    expect(sent(off, swap(krw(9000)))).toBeUndefined();
  });

  test("money they were to pay hides in a purchase and comes back with a give", () => {
    let t = toggleTopup(off, true);
    t = editAmount(t, moneyView(t, swap(krw(9000))), 5000);
    t = pickPayer(t, "to");
    expect(moneyView(t, buy(krw(9000)))).toMatchObject(following(9000));
    expect(sent(t, buy(krw(9000)))).toEqual({ amount: 9000, currency: "KRW", payer: "from" });
    expect(sent(t, swap(krw(9000)))).toEqual({ amount: 5000, currency: "KRW", payer: "to" });

    const own = editAmount(t, moneyView(t, buy(krw(9000))), 7000);
    expect(sent(own, swap(krw(9000)))).toEqual({ amount: 7000, currency: "KRW", payer: "from" });
  });

  test("any other change in the purchase replaces the money they were to pay", () => {
    const c = buy(krw(9000));
    const view = moneyView(typedForThem, c);
    const nexts = [
      editAmount(typedForThem, view, null),
      editCurrency(typedForThem, view, "USD"),
      takeTotal(typedForThem, view, krw(9000)),
      askPrice(typedForThem),
    ];
    for (const t of nexts) {
      expect(moneyView(t, swap(krw(9000)))).toMatchObject({ on: false, amount: null });
    }
    expect(moneyView(nexts[0]!, c)).toMatchObject({ amount: null, currency: "KRW" });
  });

  test("money they were to pay on a Buy post is not the sender's on a sale post", () => {
    const onBuyPost = swap(null, { start: start("USD"), payerStart: "to" });
    let t = toggleTopup(off, true);
    t = editAmount(t, moneyView(t, onBuyPost), 5000);
    expect(t.payer).toBe("to");
    t = postChanged(t, moneyView(t, onBuyPost));
    expect(moneyView(t, buy(krw(6000)))).toMatchObject(following(6000));
  });

  test("a near sell added to a purchase opens a blank top-up for them, unless one is typed", () => {
    const filled = buy(krw(9000));
    const cleared = editAmount(off, moneyView(off, filled), null);
    for (const t of [off, cleared, askPrice(off)]) {
      const next = topupForNear(t, "sell", near, true);
      expect(moneyView(next, swap(krw(9000)))).toMatchObject({
        on: true,
        amount: null,
        payer: "to",
      });
    }
    const own = editAmount(off, moneyView(off, filled), 8000);
    expect(topupForNear(own, "sell", near, true)).toBe(own);
  });

  test("a near buy added to a filled purchase still follows, then a give leaves it open", () => {
    const t = topupForNear(off, "buy", near, true);
    expect(moneyView(t, buy(krw(12_000)))).toMatchObject(following(12_000));
    expect(moneyView(t, swap(krw(12_000)))).toMatchObject({ on: true, amount: null });
  });

  test("whatever the sender does after a near buy, a give leaves it open with its reason", () => {
    const c = buy(krw(9000));
    const start0 = topupForNear(off, "buy", near, true);
    const emptiedNow = editAmount(start0, moneyView(start0, c), null);
    const usd = editCurrency(start0, moneyView(start0, c), "USD");
    const ask = askPrice(start0);
    const own = editAmount(start0, moneyView(start0, c), 8000);
    const taken = takeTotal(own, moneyView(own, c), krw(9000));
    for (const t of [emptiedNow, usd, ask, namePrice(ask), taken]) {
      expect(moneyView(t, swap(krw(9000)))).toMatchObject({
        on: true,
        amount: null,
        payer: "from",
      });
      expect(t.near).toEqual({ verb: "buy", picks: near });
    }
  });

  test("a near buy over an emptied amount never refills it, nor does Undo", () => {
    const c = buy(krw(9000));
    const blank = { on: true, amount: null, following: false };
    const t = topupForNear(editAmount(off, moneyView(off, c), null), "buy", near, true);
    expect(moneyView(t, c)).toMatchObject(blank);
    const { topup, taken } = topupWithoutNear(t);
    expect(moneyView(topup, c)).toMatchObject(blank);
    expect(moneyView(topupRestored(topup, taken, true), c)).toMatchObject(blank);
  });

  test("after a currency change, Use, Ask and Name a price each lead back to the post's", () => {
    const c = buy(krw(9000));
    const usd = editCurrency(off, moneyView(off, c), "USD");
    expect(moneyView(takeTotal(usd, moneyView(usd, c), krw(9000)), c)).toMatchObject(
      following(9000),
    );
    const ask = askPrice(usd);
    expect(moneyView(ask, c)).toMatchObject({ asked: true, on: false });
    expect(moneyView(namePrice(ask), c)).toMatchObject(following(9000));
    expect(moneyView(namePrice(ask), buy(null))).toMatchObject(following(null));
  });

  test("a removed top-up does not hold a purchase, and comes back in a swap", () => {
    const removed = toggleTopup(typed, false);
    expect(moneyView(removed, buy(krw(9000)))).toMatchObject(following(9000));
    expect(moneyView(toggleTopup(removed, true), swap(krw(9000)))).toMatchObject({
      on: true,
      amount: 8000,
      currency: "USD",
      payer: "from",
    });
  });

  test("rates loading: a purchase waits, then fills", () => {
    const loading = currencyStart("KRW", ["USD"], "loading", "USD");
    expect(moneyView(off, buy(null, { start: loading }))).toMatchObject({
      loading: true,
      amount: null,
    });
    const ready = moneyView(off, buy(krw(9000)));
    expect(ready).toMatchObject({ ...following(9000), loading: false });
  });

  test("rates loading: an amount typed in a top-up takes the currency they bring", () => {
    const loading = swap(null, { start: currencyStart(null, ["USD"], "loading", "USD") });
    const t = editAmount(open, moneyView(open, loading), 9000);
    const ready = swap(null, { start: currencyStart(null, codes, "ready", "KRW") });
    expect(sent(t, ready)).toEqual({ amount: 9000, currency: "KRW", payer: "from" });
  });

  test("rates failed: blank in the post's currency, which can still be typed or asked", () => {
    const c = buy(null, { start: currencyStart("KRW", ["USD"], "failed", "USD") });
    const view = moneyView(off, c);
    expect(view).toMatchObject({ ...following(null), loading: false });
    const total: AskingTotal = { amount: 9000, counted: 1, count: 1, currency: "KRW" };
    expect(payHint(total, 1, null, "KRW", c.start)).toBe("rates_failed");
    expect(sent(editAmount(off, view, 9000), c)).toEqual({
      amount: 9000,
      currency: "KRW",
      payer: "from",
    });
    expect(sent(askPrice(off), c)).toBeUndefined();
    expect(moneyView(off, buy(krw(9000)))).toMatchObject(following(9000));
  });

  test("a typed amount keeps its payer when who a top-up starts with changes", () => {
    const t = editAmount(open, moneyView(open, swap(null, { payerStart: "to" })), 5000);
    expect(moneyView(t, swap(null, { payerStart: "from" })).payer).toBe("to");
  });
});
