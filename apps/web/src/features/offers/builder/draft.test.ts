import { describe, expect, test } from "bun:test";

import {
  type CandidateItem,
  createOfferInputSchema,
  OFFER_NOTE_MAX_LENGTH,
  OFFER_SIDE_LIMIT,
  type PartnerSet,
  type PerList,
  TOPUP_MAX,
} from "@repo/api/schemas/offer";
import { fromPartial } from "@total-typescript/shoehorn";

import { type OfferPick, reprintAskKey } from "@/features/offers/pick";
import { takeOut, takeOutAll } from "@/features/offers/quantity";
import { partnerSet } from "@/features/offers/set-fixture";
import { picksOfSet } from "@/features/offers/set-picks";
import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

import {
  anyAvailable,
  asksOf,
  heldToRatio,
  holdsDraft,
  initialTopup,
  offerInput,
  pickEstimated,
  pickFlags,
  pickProblem,
  pickReprint,
  refusalOutdated,
  resolveAsks,
  resolveGetAsks,
  sellerNamesNoPrice,
  sendGate,
  settleAsks,
  toggleTopup,
  topupForNear,
  topupRestored,
  topupWithoutNear,
  touchTopup,
  type TopupState,
} from "./draft";
import { askPrice, editAmount, type MoneyContext, moneyView } from "./money";
import { postProblem } from "./post-choice";
import { pickOnPost } from "./post-items";
import type { OfferPrefill } from "./types";

type Draft = Parameters<typeof holdsDraft>[0];
const to = { conversationId: 7 };
const OFF = { on: false, amount: null, currency: "USD", payer: "from" } as const;

const pick = (over: Partial<OfferPick> & Pick<OfferPick, "key">): OfferPick => ({
  collectionSlug: "atom01-heejin-101z",
  objektId: null,
  serial: null,
  listSlug: null,
  flags: null,
  ...over,
});

const build = (d: Partial<Parameters<typeof offerInput>[1]> = {}) => {
  const input = offerInput(to, { give: [], get: [], topup: OFF, note: "", ...d });
  expect(createOfferInputSchema.safeParse(input).success).toBe(true);
  return input;
};

describe("offerInput", () => {
  test("give sends only copies named by serial, without replaces", () => {
    const input = build({
      give: [
        pick({ key: "any:atom01-heejin-101z", count: 2 }),
        pick({ key: "o1", objektId: "o1", serial: 5, replaces: "any:atom01-heejin-101z" }),
      ],
    });
    expect(input.give).toEqual([{ collectionSlug: "atom01-heejin-101z", objektId: "o1" }]);
  });

  test("an any-copy get pick of 3 becomes 3 items", () => {
    const input = build({ get: [pick({ key: "any:atom01-heejin-101z", count: 3 })] });
    expect(input.get).toHaveLength(3);
  });

  test("a null objektId or listSlug becomes undefined", () => {
    const [item] = build({ get: [pick({ key: "any:atom01-heejin-101z" })] }).get;
    expect(item).toEqual({
      collectionSlug: "atom01-heejin-101z",
      objektId: undefined,
      listSlug: undefined,
    });
    const [named] = build({
      get: [pick({ key: "o2", objektId: "o2", listSlug: "abc" })],
    }).get;
    expect(named).toMatchObject({ objektId: "o2", listSlug: "abc" });
  });

  test("topup is sent only when on with an amount", () => {
    const on = { on: true, amount: 12, currency: "EUR", payer: "to" } as const;
    expect(build({ topup: on }).topup).toEqual({ amount: 12, currency: "EUR", payer: "to" });
    expect(build({ topup: { ...on, on: false } }).topup).toBeUndefined();
    expect(build({ topup: { ...on, amount: null } }).topup).toBeUndefined();
  });

  test("a blank note becomes undefined", () => {
    expect(build({ note: "" }).note).toBeUndefined();
    expect(build({ note: " \n\t " }).note).toBeUndefined();
  });

  test("a note is sent untrimmed, as the server trims it", () => {
    expect(build({ note: "  hi  " }).note).toBe("  hi  ");
  });

  test("the address is spread into the payload", () => {
    const target = { target: { kind: "user", userId: "u1" } } as const;
    const input = offerInput(target, { give: [], get: [], topup: OFF, note: "" });
    expect(input).toMatchObject(target);
    expect(createOfferInputSchema.safeParse(input).success).toBe(true);
  });
});

describe("holdsDraft", () => {
  const A = pick({ key: "a", objektId: "a" });
  const B = pick({ key: "b", objektId: "b" });
  const any = (count: number) => pick({ key: "any:atom01-heejin-101z", count });
  const topup = { amount: 10, currency: "USD", payer: "from" } as const;
  const prefill: OfferPrefill = { give: [A], get: [any(2)], topup, note: "hi" };
  const same: Draft = { give: [A], get: [any(2)], topup: { on: true, ...topup }, note: "hi" };
  const holds = (d: Partial<Draft> = {}, from: OfferPrefill | undefined = prefill) =>
    holdsDraft({ ...same, ...d }, from);

  test("an untouched prefill holds nothing", () => {
    expect(holds()).toBe(false);
  });

  test("an emptied builder holds nothing, even when matches had filled it", () => {
    expect(holds({ give: [], get: [], topup: OFF, note: "" })).toBe(false);
    expect(holds({ give: [], get: [], topup: OFF, note: " " })).toBe(false);
  });

  test("an open top-up with no amount holds nothing", () => {
    const open = { ...OFF, on: true };
    expect(holds({ give: [], get: [], topup: open, note: "" })).toBe(false);
  });

  test("a changed any-copy count is a change", () => {
    expect(holds({ get: [any(3)] })).toBe(true);
  });

  test("a currency or payer change counts only when there is an amount", () => {
    expect(holds({ topup: { ...same.topup, currency: "EUR" } })).toBe(true);
    expect(holds({ topup: { ...same.topup, payer: "to" } })).toBe(true);
    expect(holds({ topup: { ...same.topup, amount: null, currency: "EUR" } })).toBe(false);
    expect(holds({ topup: { ...same.topup, on: false, payer: "to" } })).toBe(false);
  });

  test("reordering picks is a change, as the keys are compared in order", () => {
    const two = { ...prefill, give: [A, B] };
    expect(holds({ give: [A, B] }, two)).toBe(false);
    expect(holds({ give: [B, A] }, two)).toBe(true);
  });

  test("a note that differs only in whitespace holds nothing", () => {
    expect(holds({ note: "  hi \n" })).toBe(false);
    expect(holds({ note: "hello" })).toBe(true);
  });

  test("removing a prefilled top-up is not a change, as it is current behaviour", () => {
    expect(holds({ topup: OFF })).toBe(false);
  });

  describe("with the money a purchase shows", () => {
    const bought: OfferPrefill = { get: [A] };
    const start = { currency: "KRW", status: "ready" } as const;
    const fill = { amount: 6000, code: "KRW" };
    const context = { buying: true, fill, start, payerStart: "from" } as const;
    const shown = (t: TopupState, c: MoneyContext = context) => {
      const view = moneyView(t, c);
      return view.following ? { ...view, on: false } : view;
    };
    const held = (t: TopupState) =>
      holds({ give: [], get: [A], topup: shown(t), note: "" }, bought);
    const untouched = initialTopup(undefined, undefined);

    test("an amount the site filled over an untouched prefill holds nothing", () => {
      expect(moneyView(untouched, context).amount).toBe(6000);
      expect(held(untouched)).toBe(false);
    });

    test("an amount the sender typed is a change", () => {
      expect(held(editAmount(untouched, moneyView(untouched, context), 5000))).toBe(true);
    });

    test("asking for their price holds nothing", () => {
      expect(held(askPrice(untouched))).toBe(false);
    });

    test("a counter's untouched top-up holds nothing", () => {
      const counter = shown(initialTopup(topup, undefined), { ...context, buying: false });
      expect(counter).toMatchObject({ on: true, amount: 10 });
      expect(holds({ topup: counter })).toBe(false);
    });
  });

  test("with no prefill, anything picked is a change", () => {
    expect(holds({ give: [A], get: [], topup: OFF, note: "" }, undefined)).toBe(true);
    expect(holds({ give: [], get: [], topup: OFF, note: "" }, undefined)).toBe(false);
  });
});

const SLUG = "atom01-heejin-101z";
const ask = (count?: number, slug = SLUG) =>
  pick({ key: `any:${slug}`, collectionSlug: slug, count });
const copy = (id: string | null, over: Partial<CandidateItem> = {}): CandidateItem => ({
  collectionSlug: SLUG,
  objektId: id,
  serial: 1,
  serialEstimated: false,
  transferable: true,
  reserved: false,
  inOpenOffer: [],
  listSlug: null,
  copies: null,
  bySerial: false,
  ...over,
});
const keysOf = (picks: OfferPick[]) => picks.map((p) => p.key);

describe("asksOf", () => {
  test("keeps the any-copy picks in order", () => {
    const a = ask(1, "a");
    const b = ask(1, "b");
    expect(asksOf([a, pick({ key: "o1", objektId: "o1" }), b])).toEqual([a, b]);
  });
});

describe("resolveAsks", () => {
  test("a pick named by serial passes through unchanged", () => {
    const named = pick({ key: "o1", objektId: "o1", serial: 5 });
    expect(resolveAsks([named], [])).toEqual([named]);
  });

  test("an ask with no page yet stays as is", () => {
    const a = ask(2);
    expect(resolveAsks([a], [undefined])).toEqual([a]);
  });

  test("suggested is read before items", () => {
    const shown = resolveAsks([ask()], [{ suggested: [copy("s")], items: [copy("i")] }]);
    expect(keysOf(shown)).toEqual(["s"]);
    expect(shown[0]).toMatchObject({ replaces: `any:${SLUG}`, objektId: "s" });
  });

  test("skips other collections, null objektId and blocked copies", () => {
    const shown = resolveAsks(
      [ask(3)],
      [
        {
          items: [
            copy("x", { collectionSlug: "other" }),
            copy(null),
            copy("nt", { transferable: false }),
            copy("rs", { reserved: true }),
            copy("ok"),
          ],
        },
      ],
    );
    expect(keysOf(shown)).toEqual(["ok", `any:${SLUG}`]);
  });

  test("a copy the side names by serial is never taken", () => {
    const named = pick({ key: "o1", objektId: "o1", serial: 1 });
    const shown = resolveAsks([named, ask()], [{ items: [copy("o1"), copy("o2")] }]);
    expect(keysOf(shown)).toEqual(["o1", "o2"]);
  });

  test("two asks of the same collection never share a copy", () => {
    const first = ask();
    const second = pick({ key: "any2", collectionSlug: SLUG });
    const page = { items: [copy("c1"), copy("c2")] };
    const shown = resolveAsks([first, second], [page, page]);
    expect(shown.map((p) => [p.key, p.replaces])).toEqual([
      ["c1", first.key],
      ["c2", "any2"],
    ]);
  });

  test("asks of different collections share one page and each takes only its own copies", () => {
    const first = ask(2);
    const second = ask(1, "b");
    const page = {
      items: [
        copy("a1"),
        copy("b1", { collectionSlug: "b" }),
        copy("a2"),
        copy("c1", { collectionSlug: "c" }),
        copy("a3"),
        copy("b2", { collectionSlug: "b" }),
        copy("c2", { collectionSlug: "c" }),
      ],
    };
    const shown = resolveAsks([first, second], [page, page]);
    expect(shown.map((p) => [p.key, p.replaces])).toEqual([
      ["a1", first.key],
      ["a2", first.key],
      ["b1", second.key],
    ]);
  });

  test("a copy in both suggested and items is taken once", () => {
    const shown = resolveAsks([ask(2)], [{ suggested: [copy("c1")], items: [copy("c1")] }]);
    expect(keysOf(shown)).toEqual(["c1", `any:${SLUG}`]);
  });

  test("an ask for 2 with 3 copies takes 2", () => {
    const shown = resolveAsks([ask(2)], [{ items: [copy("c1"), copy("c2"), copy("c3")] }]);
    expect(keysOf(shown)).toEqual(["c1", "c2"]);
  });

  test("a copy taken off the ask is passed over, so X removes the copy pressed", () => {
    const page = { items: [copy("c1"), copy("c2")] };
    const [first] = resolveAsks([ask(2)], [page]);
    const left = takeOut([ask(2)], first!);
    expect(keysOf(resolveAsks(left, [page]))).toEqual(["c2"]);
  });

  test("an ask for 3 with 2 found shows them, then the ask for the rest, in its place", () => {
    const a = ask(3);
    const before = pick({ key: "o0", objektId: "o0" });
    const after = pick({ key: "o9", objektId: "o9" });
    const shown = resolveAsks([before, a, after], [{ items: [copy("c1"), copy("c2")] }]);
    expect(keysOf(shown)).toEqual(["o0", "c1", "c2", a.key, "o9"]);
    expect(shown[1]!.replaces).toBe(a.key);
    expect(shown[2]!.replaces).toBe(a.key);
    expect(shown[3]).toEqual({ ...a, count: 1 });
  });
});

describe("resolveGetAsks", () => {
  const LIST = "doubles";
  const getAsk = (over: Partial<OfferPick> = {}) =>
    pick({ key: `any:${SLUG}`, collectionSlug: SLUG, listSlug: LIST, ...over });
  const theirs = (id: string | null, over: Partial<CandidateItem> = {}) =>
    copy(id, { listSlug: LIST, ...over });

  test("an any-copy item on the list keeps the ask", () => {
    const a = getAsk();
    expect(resolveGetAsks([a], [theirs("c1"), theirs(null)])).toEqual([a]);
  });

  test("Any serial picked in the picker stays, beside copies the list names", () => {
    const flags = { transferable: true, reserved: false, inOpenOffer: [], copies: 2 };
    const picked = getAsk({ flags });
    const items = [
      theirs(null, { hidden: 0, bySerial: false, copies: 2 }),
      theirs("c1"),
      theirs("c2"),
    ];
    expect(resolveGetAsks([picked], items)).toEqual([picked]);
  });

  describe("entries that name copies", () => {
    test("an any item standing only beside named copies does not keep the ask", () => {
      const shown = resolveGetAsks(
        [getAsk()],
        [
          theirs(null, { hidden: 0, bySerial: false, copies: 2 }),
          theirs("c12", { reserved: true }),
          theirs("c40"),
        ],
      );
      expect(keysOf(shown)).toEqual(["c40"]);
    });

    test("a whole entry on a list that shows serials keeps the ask", () => {
      const a = getAsk();
      expect(
        resolveGetAsks([a], [theirs(null, { hidden: 0, bySerial: true }), theirs("c40")]),
      ).toEqual([a]);
    });

    test("the mixed collection: an ask on the list naming copies resolves, one on the hidden list keeps", () => {
      const items = [
        theirs(null, { listSlug: "quiet haves", hidden: 2, copies: 4 }),
        theirs("c615", { listSlug: "spares" }),
        theirs("c1077", { listSlug: "spares" }),
      ];
      const onSpares = resolveGetAsks([getAsk({ listSlug: "spares" })], items);
      expect(keysOf(onSpares)).toEqual(["c615"]);
      const onQuiet = getAsk({ listSlug: "quiet haves" });
      expect(resolveGetAsks([onQuiet], items)).toEqual([onQuiet]);
    });
  });

  describe("copies on two lists", () => {
    const on = (listSlug: string) => [getAsk({ listSlug })];
    const items = [theirs(null, { copies: 2, hidden: 0 }), theirs("c40"), theirs("c12")];
    const any = { copies: 2, hidden: 0, bySerial: false };
    const both = [{ objektId: "c12", ratio: 3 }, { objektId: "c40" }];
    const perList = {
      doubles: { [SLUG]: { shown: both.toReversed(), any } },
      spares: { [SLUG]: { shown: both, any } },
    };

    test("Copy also on another list: the ask becomes the copy from the list it names", () => {
      const one = { ...any, copies: 1 };
      const shown = resolveGetAsks(on("spares"), [theirs("c12")], {
        doubles: { [SLUG]: { shown: [{ objektId: "c12" }], any: one } },
        spares: { [SLUG]: { shown: [{ objektId: "c12" }], any: one } },
      });
      expect(shown).toHaveLength(1);
      expect(shown[0]).toMatchObject({ objektId: "c12", listSlug: "spares" });
    });

    test("One of two copies also on another list: the first that list offers", () => {
      const shown = resolveGetAsks(on("spares"), items, perList);
      expect(shown).toHaveLength(1);
      expect(shown[0]).toMatchObject({ objektId: "c12", listSlug: "spares", ratio: 3 });
      expect(keysOf(resolveGetAsks(on("doubles"), items, perList))).toEqual(["c40"]);
    });
  });

  test("the first copy that can be sent stands in for the ask", () => {
    const shown = resolveGetAsks([getAsk()], [theirs("c1"), theirs("c2")]);
    expect(keysOf(shown)).toEqual(["c1"]);
    expect(shown[0]).toMatchObject({ objektId: "c1", listSlug: LIST, replaces: `any:${SLUG}` });
  });

  test("reserved and untransferable copies are passed over", () => {
    const shown = resolveGetAsks(
      [getAsk()],
      [theirs("rs", { reserved: true }), theirs("nt", { transferable: false }), theirs("ok")],
    );
    expect(keysOf(shown)).toEqual(["ok"]);
  });

  describe("an original and a reprint on one list", () => {
    const original = theirs("o12");
    const reprint = theirs("r1270", { reprint: true });
    const fromRs = getAsk({ key: reprintAskKey(SLUG), askedReprint: true });

    test("an RS tile asks for the reprint, listed first or not", () => {
      expect(keysOf(resolveGetAsks([fromRs], [original, reprint]))).toEqual(["r1270"]);
      expect(keysOf(resolveGetAsks([fromRs], [reprint, original]))).toEqual(["r1270"]);
    });

    test("a tile with no RS asks for the original first, else the reprint", () => {
      expect(keysOf(resolveGetAsks([getAsk()], [reprint, original]))).toEqual(["o12"]);
      const taken = theirs("o12", { reserved: true });
      expect(keysOf(resolveGetAsks([getAsk()], [reprint, taken]))).toEqual(["r1270"]);
    });

    test("with its reprint in a trade, the RS tile shows that copy blocked, not the original", () => {
      const taken = theirs("r1270", { reprint: true, reserved: true });
      const [shown] = resolveGetAsks([fromRs], [original, taken]);
      expect(shown).toMatchObject({ key: "r1270", reprint: true, replaces: fromRs.key });
      expect(shown!.flags?.reserved).toBe(true);
    });

    test("with its reprint in a trade, the RS tile takes no set that holds only an original", () => {
      const taken = theirs("r1270", { reprint: true, reserved: true });
      const originals = partnerSet(7, [`${SLUG}:o12`, "other:x1"], { listSlug: LIST });
      expect(keysOf(resolveGetAsks([fromRs], [taken], undefined, [originals]))).toEqual(["r1270"]);
      const sets = new Map([[7, originals]]);
      const ctx = { get: [fromRs], live: liveOf(original), nameOf: () => "", their: { items: [] } };
      expect(pickProblem("get", fromRs, { ...ctx, sets })).toBe(m.offer_flag_not_listed());
    });

    test("with no reprint left, the ask stays and can't be sent as any serial", () => {
      const any = theirs(null, { hidden: 0, bySerial: false, copies: 1 });
      const [shown] = resolveGetAsks([fromRs], [any, original]);
      expect(shown).toEqual(fromRs);
      const ctx = {
        get: [fromRs],
        live: liveOf(any, original),
        nameOf: () => "",
        their: { items: [any, original] },
      };
      expect(pickProblem("get", shown!, ctx)).toBe(m.offer_flag_not_listed());
      expect(pickReprint(shown!, ctx.live)).toBe(true);
    });

    test("a list that hides serials keeps the ask as any copy", () => {
      const hidden = theirs(null, { hidden: 2, copies: 2, reprint: true });
      const shown = resolveGetAsks([fromRs], [hidden]);
      expect(shown).toEqual([getAsk({ replaces: fromRs.key })]);
      expect(takeOut([fromRs], shown[0]!)).toEqual([]);
    });
  });

  test("a copy on another of their lists is ignored", () => {
    const a = getAsk();
    expect(resolveGetAsks([a], [theirs("c1", { listSlug: "spares" })])).toEqual([a]);
  });

  test("another collection on the list is ignored", () => {
    const a = getAsk();
    expect(resolveGetAsks([a], [theirs("c1", { collectionSlug: "other" })])).toEqual([a]);
  });

  test("with no copy to ask for, the ask stays", () => {
    const a = getAsk();
    expect(resolveGetAsks([a], [theirs("rs", { reserved: true })])).toEqual([a]);
    expect(resolveGetAsks([a], [])).toEqual([a]);
  });

  test("a pick naming a copy is untouched", () => {
    const named = pick({ key: "o1", objektId: "o1", serial: 3, listSlug: LIST });
    expect(resolveGetAsks([named], [theirs("c1")])).toEqual([named]);
  });

  test("a copy the side already names is not taken again", () => {
    const named = pick({ key: "c1", objektId: "c1", serial: 1, listSlug: LIST });
    const shown = resolveGetAsks([named, getAsk()], [theirs("c1"), theirs("c2")]);
    expect(keysOf(shown)).toEqual(["c1", "c2"]);
  });

  test("taking the stand-in out removes the ask", () => {
    const a = getAsk();
    const [shown] = resolveGetAsks([a], [theirs("c1")]);
    expect(takeOut([a], shown!)).toEqual([]);
  });
});

const liveOf = (...items: CandidateItem[]) =>
  new Map(items.map((item) => [item.objektId ?? `any:${item.collectionSlug}`, item]));
const FLAGS = { transferable: true, reserved: false, inOpenOffer: [], copies: null };

describe("pickProblem", () => {
  const ctx = (over: Partial<Parameters<typeof pickProblem>[2]> = {}) => ({
    get: [],
    live: liveOf(),
    their: { items: [] },
    nameOf: (p: OfferPick) => `name of ${p.key}`,
    ...over,
  });

  test("an unresolved ask on give asks for a copy, by the injected name", () => {
    expect(pickProblem("give", ask(), ctx())).toBe(
      m.offer_flag_pick_copy({ name: `name of any:${SLUG}` }),
    );
  });

  test("a get pick missing from their lists is not listed", () => {
    expect(pickProblem("get", ask(), ctx())).toBe(m.offer_flag_not_listed());
  });

  test("a get pick is not checked against lists when kept, or before load", () => {
    expect(pickProblem("get", { ...ask(), kept: true }, ctx())).toBeNull();
    expect(pickProblem("get", ask(), ctx({ their: undefined }))).toBeNull();
  });

  test("a give pick named by serial is never not listed", () => {
    expect(pickProblem("give", pick({ key: "o1", objektId: "o1" }), ctx())).toBeNull();
  });

  test("an any-copy get pick is too many against the copies left", () => {
    const live = liveOf(copy(null, { copies: 2 }));
    expect(pickProblem("get", ask(3), ctx({ live }))).toBe(m.offer_flag_too_many({ count: 2 }));
    expect(pickProblem("get", ask(2), ctx({ live }))).toBeNull();
  });

  test("live copies win over the pick's own", () => {
    const own = ask(2);
    own.flags = { ...FLAGS, copies: 5 };
    const live = liveOf(copy(null, { copies: 1 }));
    expect(pickProblem("get", own, ctx({ live }))).toBe(m.offer_flag_too_many({ count: 1 }));
  });

  test("the pick's own copies are the fallback, and no count means no check", () => {
    const own = ask(3);
    own.flags = { ...FLAGS, copies: 2 };
    expect(pickProblem("get", { ...own, kept: true }, ctx())).toBe(
      m.offer_flag_too_many({ count: 2 }),
    );
    expect(pickProblem("get", { ...ask(9), kept: true }, ctx())).toBeNull();
  });

  test("copies the get side also names by serial count against the spare, for an any over shown copies", () => {
    const live = liveOf(copy(null, { copies: 2, bySerial: true, hidden: 0 }));
    const named = pick({ key: "o1", objektId: "o1", serial: 1 });
    expect(pickProblem("get", ask(2), ctx({ live, get: [named] }))).toBe(
      m.offer_flag_too_many({ count: 1 }),
    );
  });

  test("SooMin: both serials and any x 2 beside hidden copies is not blocked", () => {
    const live = liveOf(copy(null, { copies: 4, hidden: 2 }));
    const serials = [1, 2].map((n) => pick({ key: `s${n}`, objektId: `s${n}`, serial: n }));
    expect(pickProblem("get", ask(2), ctx({ live, get: [...serials, ask(2)] }))).toBeNull();
    expect(pickProblem("get", ask(3), ctx({ live, get: [...serials, ask(3)] }))).toBe(
      m.offer_flag_too_many({ count: 2 }),
    );
  });

  test("a held any x 3 over a shown-only collection the server accepts is not blocked", () => {
    const live = liveOf(copy(null, { copies: 3, bySerial: true, hidden: 0 }));
    expect(pickProblem("get", ask(3), ctx({ live, get: [ask(3)] }))).toBeNull();
  });

  test("a serial of that collection also picked leaves two available", () => {
    const live = liveOf(copy(null, { copies: 3, bySerial: true, hidden: 0 }));
    const named = pick({ key: "o1", objektId: "o1", serial: 1 });
    expect(pickProblem("get", ask(3), ctx({ live, get: [named, ask(3)] }))).toBe(
      m.offer_flag_too_many({ count: 2 }),
    );
  });

  test("a shown-only any beside every serial is blocked", () => {
    const live = liveOf(copy(null, { copies: 2, hidden: 0 }));
    const serials = [1, 2].map((n) => pick({ key: `s${n}`, objektId: `s${n}`, serial: n }));
    expect(pickProblem("get", ask(1), ctx({ live, get: [...serials, ask(1)] }))).toBe(
      m.offer_flag_too_many({ count: 0 }),
    );
    expect(pickProblem("get", ask(1), ctx({ live, get: [ask(1)] }))).toBeNull();
  });

  test("own flags win over live ones, and live ones are the fallback", () => {
    const live = liveOf(copy("o1", { transferable: false }));
    const named = pick({ key: "o1", objektId: "o1" });
    expect(pickProblem("get", named, ctx({ live }))).toBe(m.offer_flag_not_transferable());
    expect(pickProblem("get", { ...named, flags: FLAGS }, ctx({ live }))).toBeNull();
    expect(pickFlags(named, live)).toEqual({
      transferable: false,
      reserved: false,
      inOpenOffer: [],
      copies: null,
    });
    expect(pickFlags({ ...named, flags: FLAGS }, live)).toBe(FLAGS);
    expect(pickFlags(named, liveOf())).toBeNull();
  });

  test("a reserved copy is refused", () => {
    const named = pick({ key: "o1", objektId: "o1", flags: { ...FLAGS, reserved: true } });
    expect(pickProblem("give", named, ctx())).toBe(m.offer_flag_reserved());
  });

  test("a clean pick gives null", () => {
    const live = liveOf(copy("o1"));
    expect(pickProblem("get", pick({ key: "o1", objektId: "o1" }), ctx({ live }))).toBeNull();
  });

  test("an estimated serial is the pick's own, else the live one", () => {
    const live = liveOf(copy("o1", { serialEstimated: true }));
    const named = pick({ key: "o1", objektId: "o1" });
    expect(pickEstimated(named, live)).toBe(true);
    expect(pickEstimated({ ...named, serialEstimated: false }, live)).toBe(false);
    expect(pickEstimated(named, liveOf())).toBe(false);
  });
});

describe("sellerNamesNoPrice", () => {
  const one = pick({ key: "o1", objektId: "o1" });
  const selling = (over: Partial<Parameters<typeof sellerNamesNoPrice>[0]> = {}) =>
    sellerNamesNoPrice({ give: [one], get: [], topup: OFF, note: "", tags: ["wtb"], ...over });

  test("objekts for nothing on a post tagged WTB", () => {
    expect(selling()).toBe(true);
    expect(selling({ tags: ["wtt", "wtb"] })).toBe(true);
  });

  test("not on a post that doesn't pay, on no post, or before its tags are read", () => {
    expect(selling({ tags: ["wtt"] })).toBe(false);
    expect(selling({ tags: ["wts"] })).toBe(false);
    expect(selling({ tags: undefined })).toBe(false);
  });

  test("not once the top-up is open or a note is written; spaces are no note", () => {
    expect(selling({ topup: { ...OFF, on: true } })).toBe(false);
    expect(selling({ note: "6,000 KRW" })).toBe(false);
    expect(selling({ note: "  " })).toBe(true);
  });

  test("not with an ask, or with nothing given", () => {
    expect(selling({ get: [one] })).toBe(false);
    expect(selling({ give: [] })).toBe(false);
  });
});

describe("refusalOutdated", () => {
  const sent = { give: [], get: [], topup: {}, post: "doubles" };

  test("a below_ratio refusal, once the picks, the top-up or the post change", () => {
    expect(refusalOutdated("below_ratio", sent, { ...sent })).toBe(false);
    for (const change of [{ give: [] }, { get: [] }, { topup: {} }, { post: "spares" }]) {
      expect(refusalOutdated("below_ratio", sent, { ...sent, ...change })).toBe(true);
    }
  });

  test("no other refusal", () => {
    expect(refusalOutdated("reserved", sent, { ...sent, give: [] })).toBe(false);
    expect(refusalOutdated(null, sent, { ...sent, give: [] })).toBe(false);
  });
});

describe("heldToRatio", () => {
  const theirs = { mine: false };

  test("a new offer and a replacement are held", () => {
    expect(heldToRatio({ openOffer: null })).toBe(true);
    expect(heldToRatio({ openOffer: { mine: true } })).toBe(true);
  });

  test("a counter and Make offer over the partner's open offer are not", () => {
    expect(heldToRatio({ counter: 3, openOffer: null })).toBe(false);
    expect(heldToRatio({ openOffer: theirs })).toBe(false);
  });

  test("a fix is held only when meetsRatio says so", () => {
    expect(heldToRatio({ openOffer: null, fix: { meetsRatio: true } })).toBe(true);
    expect(heldToRatio({ openOffer: null, fix: { meetsRatio: false } })).toBe(false);
    expect(heldToRatio({ openOffer: null, fix: {} })).toBe(false);
  });
});

describe("sendGate", () => {
  const one = pick({ key: "o1", objektId: "o1" });
  const TOPUP = { on: false, amount: null, currency: "USD" };
  const gate = (over: Partial<Parameters<typeof sendGate>[0]> = {}) =>
    sendGate({ give: [one], get: [], blocked: false, topup: TOPUP, note: "", ...over });
  const many = (n: number) =>
    Array.from({ length: n }, (_, i) => pick({ key: `o${i}`, objektId: `o${i}` }));

  test("a plain draft can be sent and shows the expiry line", () => {
    expect(gate()).toMatchObject({
      hint: m.offer_builder_expiry(),
      canSend: true,
      disabled: false,
      ariaDisabled: false,
      topupError: null,
    });
  });

  test("objekts missing turn Send off but keep it focusable, after every other reason", () => {
    expect(gate({ missing: 2 })).toMatchObject({
      hint: m.offer_builder_expiry(),
      canSend: false,
      disabled: false,
      ariaDisabled: true,
    });
    const bad = { on: true, amount: null, currency: "USD" };
    expect(gate({ missing: 2, topup: bad }).hint).toBe(m.offer_topup_amount_required());
    expect(gate({ missing: 0 }).canSend).toBe(true);
  });

  test("empty disables Send and shows the empty hint", () => {
    expect(gate({ give: [] })).toMatchObject({
      hint: m.offer_builder_empty_hint(),
      canSend: false,
      disabled: true,
    });
  });

  test("the hint goes empty, then over limit, then blocked, then note, then top-up error, then expiry", () => {
    const over = many(OFFER_SIDE_LIMIT + 1);
    const bad = { on: true, amount: null, currency: "USD" };
    expect(gate({ give: [], blocked: true, topup: bad }).hint).toBe(m.offer_builder_empty_hint());
    expect(gate({ give: over, blocked: true, topup: bad }).hint).toBe(
      m.offer_refused_too_many({ max: OFFER_SIDE_LIMIT }),
    );
    expect(gate({ blocked: true, topup: bad }).hint).toBe(m.offer_builder_blocked_hint());
    const long = "a".repeat(OFFER_NOTE_MAX_LENGTH + 1);
    expect(gate({ note: long, topup: bad }).hint).toBe(m.offer_builder_note_hint());
    expect(gate({ topup: bad }).hint).toBe(m.offer_topup_amount_required());
    expect(gate().hint).toBe(m.offer_builder_expiry());
  });

  test("an objekt still loading holds Send and says so, unless another one is blocked", () => {
    expect(gate({ checking: true })).toMatchObject({
      hint: m.offer_builder_checking_hint(),
      canSend: false,
      disabled: true,
    });
    expect(gate({ checking: true, blocked: true }).hint).toBe(m.offer_builder_blocked_hint());
  });

  test("a top-up amount of null, 0 or below is required, and above the maximum is max", () => {
    const err = (amount: number | null) =>
      gate({ topup: { on: true, amount, currency: "USD" } }).topupError;
    for (const amount of [null, 0, -5]) expect(err(amount)).toBe(m.offer_topup_amount_required());
    expect(err(TOPUP_MAX + 1)).toBe(
      m.offer_topup_amount_max({ max: TOPUP_MAX.toLocaleString(getLocale()) }),
    );
    expect(err(TOPUP_MAX)).toBeNull();
    expect(err(1)).toBeNull();
  });

  test("an off top-up never errors, whatever its amount", () => {
    expect(gate({ topup: { on: false, amount: -1, currency: "" } })).toMatchObject({
      topupError: null,
      canSend: true,
    });
  });

  test("a blank amount in a purchase hints at both ways on, and the field keeps its error", () => {
    const blank = { on: true, amount: null, currency: "KRW" };
    expect(gate({ buying: true, topup: blank })).toMatchObject({
      hint: m.offer_pay_hint(),
      topupError: m.offer_topup_amount_required(),
      canSend: false,
      ariaDisabled: true,
    });
    expect(gate({ buying: true, topup: { ...blank, amount: 0 } }).hint).toBe(
      m.offer_topup_amount_required(),
    );
    expect(gate({ buying: true, topup: { ...blank, on: false } }).canSend).toBe(true);
  });

  test("a purchase with no picks asks for an objekt first, even while loading", () => {
    const blank = { on: true, amount: null, currency: "KRW" };
    const none = { give: [], get: [], buying: true, topup: blank };
    expect(gate(none)).toMatchObject({ hint: m.offer_builder_empty_hint(), disabled: true });
    expect(gate({ ...none, loading: true }).hint).toBe(m.offer_builder_empty_hint());
  });

  test("a purchase can't be sent while its prices load, whatever else blocks it", () => {
    const blank = { on: true, amount: null, currency: "KRW" };
    for (const topup of [blank, { ...blank, amount: 9000 }]) {
      expect(gate({ buying: true, loading: true, blocked: true, topup })).toMatchObject({
        hint: m.offer_pay_loading(),
        disabled: true,
        canSend: false,
      });
    }
    expect(gate({ buying: true, loading: true, topup: { ...blank, amount: 9000 } }).disabled).toBe(
      true,
    );
  });

  test("loading holds Send in any offer, and only a purchase says its prices load", () => {
    expect(gate({ buying: false, loading: true })).toMatchObject({
      hint: m.offer_builder_expiry(),
      disabled: true,
      canSend: false,
    });
  });

  test("a top-up error leaves Send clickable but aria-disabled", () => {
    expect(gate({ topup: { on: true, amount: null, currency: "USD" } })).toMatchObject({
      disabled: false,
      ariaDisabled: true,
      canSend: false,
    });
  });

  test("an open top-up with an amount and no currency disables Send, with no error", () => {
    expect(gate({ topup: { on: true, amount: 5, currency: "" } })).toMatchObject({
      topupError: null,
      hint: m.offer_builder_expiry(),
      disabled: true,
      ariaDisabled: false,
      canSend: false,
    });
  });

  test("an empty currency with an error is aria-disabled only", () => {
    expect(gate({ topup: { on: true, amount: null, currency: "" } })).toMatchObject({
      disabled: false,
      ariaDisabled: true,
      canSend: false,
    });
  });

  test("a note over the limit shows its hint and disables Send", () => {
    expect(gate({ note: "a".repeat(OFFER_NOTE_MAX_LENGTH + 1) })).toMatchObject({
      hint: m.offer_builder_note_hint(),
      disabled: true,
      canSend: false,
      noteTooLong: true,
    });
  });

  test("blocked disables Send", () => {
    expect(gate({ blocked: true })).toMatchObject({ disabled: true, canSend: false });
  });

  test("noteLength counts code points of the trimmed note", () => {
    expect(gate({ note: "  hi \u{1F600}  " }).noteLength).toBe(4);
    expect(gate({ note: "   " }).noteLength).toBe(0);
  });

  test("a note of 280 code points passes and 281 does not", () => {
    const emoji = (n: number) => "\u{1F600}".repeat(n);
    expect(gate({ note: emoji(OFFER_NOTE_MAX_LENGTH) })).toMatchObject({
      noteTooLong: false,
      canSend: true,
    });
    expect(gate({ note: emoji(OFFER_NOTE_MAX_LENGTH + 1) })).toMatchObject({
      noteTooLong: true,
      disabled: true,
      canSend: false,
    });
  });

  test("a side holds up to the limit, counting an ask's copies", () => {
    expect(gate({ give: many(OFFER_SIDE_LIMIT) }).canSend).toBe(true);
    expect(gate({ give: many(OFFER_SIDE_LIMIT + 1) })).toMatchObject({
      disabled: true,
      canSend: false,
    });
    expect(gate({ get: [ask(OFFER_SIDE_LIMIT)] }).canSend).toBe(true);
    expect(gate({ get: [ask(OFFER_SIDE_LIMIT + 1)] }).canSend).toBe(false);
  });

  test("the limit counts each side alone", () => {
    expect(gate({ give: many(OFFER_SIDE_LIMIT), get: [ask(OFFER_SIDE_LIMIT)] }).canSend).toBe(true);
  });
});

describe("top-up state", () => {
  const pick = (key: string): OfferPick => fromPartial({ key, collectionSlug: key });
  const fresh = [pick("a")];
  const off: TopupState = {
    on: false,
    amount: null,
    chosenCurrency: null,
    payer: null,
    touched: false,
    near: null,
    edited: false,
    asked: false,
  };
  const prefill = { amount: 5, currency: "EUR", payer: "to" } as const;

  test("initialTopup: nothing", () => {
    expect(initialTopup(undefined, undefined)).toEqual(off);
  });

  test("initialTopup: an offer that asked for a price asks again", () => {
    expect(initialTopup(undefined, undefined, true)).toEqual({ ...off, asked: true });
  });

  test("initialTopup: prefill only", () => {
    expect(initialTopup(prefill, undefined)).toEqual({
      on: true,
      amount: 5,
      chosenCurrency: "EUR",
      payer: "to",
      touched: false,
      near: null,
      edited: true,
      asked: false,
    });
  });

  test("initialTopup: near sale pays to, near buy from, both without an amount", () => {
    const sell = initialTopup(undefined, { verb: "sell", picks: fresh });
    expect(sell).toMatchObject({
      on: true,
      amount: null,
      payer: "to",
      chosenCurrency: null,
      edited: false,
    });
    expect(sell.near).toEqual({ verb: "sell", picks: fresh });
    expect(initialTopup(undefined, { verb: "buy", picks: fresh })).toMatchObject({
      on: true,
      amount: null,
      payer: "from",
    });
  });

  test("initialTopup: prefill payer wins over the near one", () => {
    const t = initialTopup({ ...prefill, payer: "from" }, { verb: "sell", picks: fresh });
    expect(t.payer).toBe("from");
    expect(t.near).not.toBeNull();
  });

  test("initialTopup: a swap near sets no payer (unreachable today)", () => {
    expect(initialTopup(undefined, { verb: "swap", picks: fresh }).payer).toBeNull();
  });

  test("topupForNear: a closed top-up opens with the sale's payer", () => {
    const t = { ...off, chosenCurrency: "EUR" };
    const next = topupForNear(t, "sell", fresh, false);
    expect(next).toMatchObject({ on: true, payer: "to", chosenCurrency: "EUR" });
    expect(next.near).toEqual({ verb: "sell", picks: fresh });
  });

  test("topupForNear: leftover amount and touched are reset", () => {
    const t = { ...off, amount: 5, touched: true };
    const next = topupForNear(t, "sell", fresh, false);
    expect(next.amount).toBeNull();
    expect(next.touched).toBe(false);
  });

  test("topupForNear: a buy pays from", () => {
    expect(topupForNear({ ...off, payer: "to" }, "buy", fresh, false).payer).toBe("from");
  });

  test("topupForNear: swap, already on, or nothing fresh change nothing", () => {
    expect(topupForNear(off, "swap", fresh, false)).toBe(off);
    const on = { ...off, on: true };
    expect(topupForNear(on, "sell", fresh, false)).toBe(on);
    expect(topupForNear(off, "sell", [], false)).toBe(off);
  });

  test("topupForNear: opening forgets an emptied amount and an asked price", () => {
    for (const t of [
      { ...off, edited: true },
      { ...off, asked: true },
    ]) {
      const open = { on: true, amount: null, edited: false, asked: false };
      expect(topupForNear(t, "sell", fresh, true)).toMatchObject({ ...open, payer: "to" });
      expect(topupForNear(t, "buy", fresh, false)).toMatchObject({ ...open, payer: "from" });
    }
  });

  test("topupForNear: a buy in a purchase adds its reason and keeps what the sender did", () => {
    const near = { verb: "buy", picks: fresh } as const;
    const opened = { on: true, payer: "from", near } as const;
    const asked = { ...off, asked: true };
    const emptied = { ...off, edited: true, chosenCurrency: "EUR" };
    const typed = { ...emptied, on: true, amount: 5, payer: "from" } as const;
    for (const t of [off, asked, emptied, typed]) {
      expect(topupForNear(t, "buy", fresh, true)).toEqual({ ...t, ...opened });
    }
  });

  test("topupForNear: a second buy in a purchase changes nothing", () => {
    const first = topupForNear(off, "buy", fresh, true);
    expect(topupForNear(first, "buy", [pick("later")], true)).toBe(first);
  });

  test("topupForNear: in a purchase a buy takes over from a sell whose objekt has left", () => {
    const sell = topupForNear(off, "sell", fresh, false);
    expect(topupForNear(sell, "buy", fresh, true)).toMatchObject({
      payer: "from",
      near: { verb: "buy" },
    });
  });

  test("topupForNear: a blank top-up left open by the sender gets the near payer", () => {
    const left = { ...off, on: true, payer: "from" } as const;
    expect(topupForNear(left, "sell", fresh, true)).toMatchObject({
      on: true,
      amount: null,
      payer: "to",
    });
  });

  test("topupWithoutNear: an amountless near top-up goes", () => {
    const near = { verb: "sell", picks: fresh } as const;
    const t = {
      ...off,
      on: true,
      payer: "to",
      chosenCurrency: "EUR",
      touched: true,
      near,
    } as const;
    const { topup, taken } = topupWithoutNear(t);
    expect(topup).toEqual({ ...t, on: false, near: null, payer: null });
    expect(taken).toBe(near);
  });

  test("topupWithoutNear: asking for a price outlives the matches", () => {
    const near = { verb: "buy", picks: fresh } as const;
    expect(topupWithoutNear({ ...off, asked: true, near }).topup).toEqual({ ...off, asked: true });
  });

  test("topupWithoutNear: an amount emptied for the other person to pay leaves nothing behind", () => {
    const near = { verb: "sell", picks: fresh } as const;
    const emptied = { ...off, on: true, edited: true, near } as const;
    expect(topupWithoutNear({ ...emptied, payer: "to" }).topup).toEqual(off);
    expect(topupWithoutNear({ ...emptied, payer: "from" }).topup).toEqual({ ...off, edited: true });
  });

  test("topupWithoutNear: an amount, even 0, stays", () => {
    const near = { verb: "sell", picks: fresh } as const;
    for (const amount of [5, 0]) {
      const t = { ...off, on: true, amount, near } as const;
      const out = topupWithoutNear(t);
      expect(out.topup).toBe(t);
      expect(out.taken).toBeNull();
    }
  });

  test("topupWithoutNear: no near changes nothing", () => {
    const t = { ...off, on: true };
    const out = topupWithoutNear(t);
    expect(out.topup).toBe(t);
    expect(out.taken).toBeNull();
  });

  test("topupRestored: nothing taken, or already on, changes nothing", () => {
    expect(topupRestored(off, null, false)).toBe(off);
    const on = { ...off, on: true };
    expect(topupRestored(on, { verb: "sell", picks: fresh }, false)).toBe(on);
  });

  test("topupRestored: reopens blank, without a number the sender had removed", () => {
    const near = { verb: "sell", picks: fresh } as const;
    const removed = { ...off, amount: 5, chosenCurrency: "EUR", touched: true };
    expect(topupRestored(removed, near, false)).toEqual({
      ...removed,
      on: true,
      amount: null,
      payer: "to",
      touched: false,
      near,
    });
  });

  test("topupRestored: opening forgets an emptied amount and an asked price", () => {
    const sell = { verb: "sell", picks: fresh } as const;
    const buy = { verb: "buy", picks: fresh } as const;
    for (const t of [
      { ...off, edited: true },
      { ...off, asked: true },
    ]) {
      expect(topupRestored(t, sell, true)).toEqual({ ...off, on: true, payer: "to", near: sell });
      expect(topupRestored(t, buy, false)).toEqual({ ...off, on: true, payer: "from", near: buy });
    }
  });

  test("topupRestored: a buy in a purchase brings its reason back to an asked price", () => {
    const near = { verb: "buy", picks: fresh } as const;
    const asked = topupForNear({ ...off, asked: true }, "buy", fresh, true);
    const { topup, taken } = topupWithoutNear(asked);
    expect(topup).toEqual({ ...off, asked: true });
    expect(taken).toEqual(near);
    expect(topupRestored(topup, taken, true)).toEqual(asked);
  });

  test("topupRestored: a swap keeps the payer (unreachable today)", () => {
    const t = { ...off, payer: "to" } as const;
    expect(topupRestored(t, { verb: "swap", picks: fresh }, false).payer).toBe("to");
  });

  test("toggleTopup: on resets touched and keeps the rest", () => {
    const t = { ...off, amount: 4, payer: "to", touched: true } as const;
    expect(toggleTopup(t, true)).toEqual({ ...t, on: true, touched: false, edited: true });
  });

  test("toggleTopup: on is the sender's amount only when one is remembered", () => {
    expect(toggleTopup({ ...off, asked: true }, true)).toEqual({ ...off, on: true });
    expect(toggleTopup({ ...off, edited: true }, true).edited).toBe(false);
    expect(toggleTopup({ ...off, amount: 4 }, true).edited).toBe(true);
  });

  test("toggleTopup: off is no longer an edit, and on again it is", () => {
    const t: TopupState = {
      ...off,
      on: true,
      amount: 4,
      chosenCurrency: "EUR",
      payer: "to",
      edited: true,
    };
    const closed = toggleTopup(t, false);
    expect(closed).toEqual({ ...t, on: false, edited: false });
    expect(toggleTopup(closed, true)).toEqual(t);
  });

  test("toggleTopup: off clears near and keeps the amount", () => {
    const near = { verb: "buy", picks: fresh } as const;
    const t = { ...off, on: true, amount: 4, touched: true, near } as const;
    expect(toggleTopup(t, false)).toEqual({ ...t, on: false, touched: false, near: null });
  });

  test("touchTopup: sets touched once", () => {
    const touched = touchTopup(off);
    expect(touched.touched).toBe(true);
    expect(touchTopup(touched)).toBe(touched);
  });

  test("near is only ever set while on", () => {
    const near = { verb: "sell", picks: fresh } as const;
    const starts: TopupState[] = [
      off,
      { ...off, amount: 5, touched: true },
      initialTopup(undefined, near),
      initialTopup(prefill, near),
      initialTopup(prefill, undefined),
    ];
    for (const s of starts) {
      const outs = [
        topupForNear(s, "sell", fresh, false),
        topupForNear(s, "buy", fresh, false),
        topupWithoutNear(s).topup,
        topupRestored(s, near, false),
        toggleTopup(s, true),
        toggleTopup(s, false),
        touchTopup(s),
        topupRestored(topupWithoutNear(s).topup, topupWithoutNear(s).taken, false),
      ];
      for (const o of outs) expect(o.near === null || o.on).toBe(true);
    }
  });
});

describe("sets under You get", () => {
  const shown = partnerSet(7, ["a:1", "b:2", "c:3", "d:4"]);
  const hidden = partnerSet(8, ["a", "b", "a"]);
  const ctx = (get: readonly OfferPick[], sets = [shown, hidden]) => ({
    get,
    live: new Map<string, CandidateItem>(),
    sets: new Map(sets.map((set) => [set.id, set])),
    their: { items: [] },
    nameOf: () => "x",
  });
  const problems = (get: readonly OfferPick[], sets = [shown, hidden]) =>
    get.map((p) => pickProblem("get", p, ctx(get, sets)));

  test("Send names the set on every copy of it, by token and by collection", () => {
    const { get } = build({ get: [...picksOfSet(shown), ...picksOfSet(hidden)] });
    expect(get.map((item) => [item.collectionSlug, item.objektId, item.setId])).toEqual([
      ["a", "1", 7],
      ["b", "2", 7],
      ["c", "3", 7],
      ["d", "4", 7],
      ["a", undefined, 8],
      ["a", undefined, 8],
      ["b", undefined, 8],
    ]);
  });

  test("a loose pick names none", () => {
    expect(build({ get: [pick({ key: "o1", objektId: "o1" })] }).get[0]).not.toHaveProperty(
      "setId",
    );
  });

  test("a set on their lists has no problem, though no loose item stands for its objekts", () => {
    expect(problems([...picksOfSet(shown), ...picksOfSet(hidden)])).toEqual(
      Array.from({ length: 6 }, () => null),
    );
  });

  describe("a picked set that is no longer there", () => {
    const changed = m.offer_set_changed({ list: "Spares" });
    const gone = m.offer_flag_not_listed();
    const lists = [{ slug: "spares", name: "Spares" }];
    const loose = (...slugs: string[]) =>
      slugs.map((slug) => copy(`9${slug}`, { collectionSlug: slug, listSlug: "spares" }));
    const read = (
      get: readonly OfferPick[],
      over: { sets?: PartnerSet[]; items?: CandidateItem[]; perList?: PerList },
    ) =>
      get.map((p) =>
        pickProblem("get", p, {
          ...ctx(get, over.sets ?? []),
          their: { items: over.items ?? [], perList: over.perList, lists },
        }),
      );
    const all = (get: readonly OfferPick[], reason: string) => get.map(() => reason);

    test("grouped again, it says the set changed", () => {
      for (const set of [shown, hidden]) {
        const get = picksOfSet(set);
        expect(read(get, { sets: [{ ...set, id: 20 }] })).toEqual(all(get, changed));
      }
    });

    test("kept as a smaller set under its own id, every pick says it changed", () => {
      const get = picksOfSet(shown);
      const short = partnerSet(7, ["a:1", "b:2", "c:3"]);
      expect(read(get, { sets: [short] })).toEqual(all(get, changed));
      const fewer = picksOfSet(hidden);
      expect(read(fewer, { sets: [partnerSet(8, ["a", "b"])] })).toEqual(all(fewer, changed));
    });

    test("with one objekt gone, it is not listed, though the others are on the list", () => {
      const beside = { sets: [partnerSet(9, ["x:5", "y:6"])], items: loose("z") };
      for (const set of [shown, hidden]) {
        expect(read(picksOfSet(set), beside)).toEqual(all(picksOfSet(set), gone));
      }
    });

    test("ungrouped with objekts still there, it says the set changed", () => {
      const get = picksOfSet(shown);
      expect(read(get, { items: loose("d") })).toEqual(all(get, changed));
    });

    test("with none of its objekts on that list, they are not listed", () => {
      const get = picksOfSet(shown);
      const elsewhere = [copy("1", { collectionSlug: "a", listSlug: "doubles" })];
      expect(read(get, {})).toEqual(all(get, gone));
      expect(read(get, { items: elsewhere })).toEqual(all(get, gone));
      expect(read(get, { items: loose("z") })).toEqual(all(get, gone));
      expect(read(get, { sets: [partnerSet(9, ["a:1"], { listSlug: "doubles" })] })).toEqual(
        all(get, gone),
      );
    });

    test("a loose copy counts on each list that has one, not only the list the item names", () => {
      const get = picksOfSet(shown);
      const items = [copy("5", { collectionSlug: "a", listSlug: "doubles" })];
      const onBoth = { shown: [{ objektId: "5" }], any: null };
      const perList: PerList = { spares: { a: onBoth }, doubles: { a: onBoth } };
      expect(read(get, { items, perList })).toEqual(all(get, changed));
    });

    test("a link to a set that is gone says the same of its objekt", () => {
      const ask = pick({ key: "any:a", collectionSlug: "a", listSlug: "spares", setId: 5 });
      const dearer = partnerSet(9, ["a:1", "b:2"], { price: 20 });
      const linked = resolveGetAsks([ask], [], undefined, [dearer]);
      expect(keysOf(linked)).toEqual(["any:a"]);
      expect(read(linked, { sets: [dearer] })).toEqual([changed]);
      expect(read(resolveGetAsks([ask], [], undefined, []), {})).toEqual([gone]);
    });

    test("the same link after the picker's Done adds no other set, and a loose copy settles it", () => {
      const ask = pick({ key: "any:a", collectionSlug: "a", listSlug: "spares", setId: 5 });
      const dearer = partnerSet(9, ["a:1", "b:2"], { price: 20 });
      const once = resolveGetAsks([ask], [], undefined, [dearer]);
      expect(resolveGetAsks(once, [], undefined, [dearer])).toEqual(once);
      const any = copy(null, { collectionSlug: "a", listSlug: "spares", copies: 1, hidden: 1 });
      expect(resolveGetAsks(once, [any], undefined, [dearer])[0]).not.toHaveProperty("setGone");
    });

    test("a loose copy on another list does not stand in for the gone set, until Offer on is there", () => {
      const ask = pick({ key: "any:a", collectionSlug: "a", listSlug: "spares", setId: 5 });
      const dearer = partnerSet(9, ["a:1", "b:2"], { price: 20 });
      const [linked] = resolveGetAsks([ask], [], undefined, [dearer]);
      const loose = copy(null, { collectionSlug: "a", listSlug: "doubles", copies: 1 });
      const live = new Map([["any:a", loose]]);
      const problem = (p: OfferPick, post: string) =>
        postProblem(p, true, post, live) ??
        pickProblem("get", p, {
          ...ctx([p], [dearer]),
          live,
          their: { items: [loose], lists },
        });
      expect(problem(linked!, "spares")).toBe(changed);
      expect(problem(pickOnPost(linked!, live, "doubles"), "doubles")).toBeNull();
    });
  });

  describe("a loose pick its owner has grouped since", () => {
    const partOf = m.list_set_part_of();
    const notListed = m.offer_flag_not_listed();
    const loose = (slug: string, objektId: string | null, listSlug = "spares") =>
      pick({
        key: objektId ?? `any:${slug}`,
        collectionSlug: slug,
        objektId,
        listSlug,
        flags: { transferable: true, reserved: false, inOpenOffer: [], copies: null },
      });

    test("the copy itself goes only as part of a set, another copy is not listed", () => {
      expect(problems([loose("a", "1")], [shown])).toEqual([partOf]);
      expect(problems([loose("a", "99")], [shown])).toEqual([notListed]);
    });

    test("any copy goes by its collection", () => {
      expect(problems([loose("a", null)], [shown])).toEqual([partOf]);
      expect(problems([loose("a", null)], [hidden])).toEqual([partOf]);
      expect(problems([loose("z", null)], [shown, hidden])).toEqual([notListed]);
    });

    test("where serials are hidden, every serial gets the same answer", () => {
      for (const id of ["1", "99"]) expect(problems([loose("a", id)], [hidden])).toEqual([partOf]);
    });

    test("a set on another list does not count", () => {
      expect(problems([loose("a", "1", "doubles")], [shown])).toEqual([notListed]);
    });
  });

  test("a set in a trade reads as a reserved objekt does", () => {
    const get = picksOfSet(shown);
    expect(problems(get, [{ ...shown, open: false }])).toEqual(
      get.map(() => m.offer_flag_reserved()),
    );
  });

  test("before their lists load, a set has no problem", () => {
    const get = picksOfSet(shown);
    expect(pickProblem("get", get[0]!, { ...ctx(get, []), their: undefined })).toBeNull();
  });

  test("a set's copies take none of the loose ones", () => {
    const any = pick({ key: "any:a", collectionSlug: "a" });
    const live = new Map([["any:a", copy(null, { collectionSlug: "a", copies: 1, hidden: 1 })]]);
    const get = [any, ...picksOfSet(shown), ...picksOfSet(hidden)];
    expect(anyAvailable(any, get, live)).toBe(1);
    expect(anyAvailable(get.at(-1)!, get, live)).toBeNull();
  });

  test("a member loose on another list keeps the set's list and no ratio", () => {
    const [first] = picksOfSet(shown);
    const live = new Map([["1", copy("1", { listSlug: "doubles", ratio: 3 })]]);
    expect(postProblem(first!, true, "spares", live)).toBeNull();
    expect(postProblem(first!, true, "doubles", live)).toBe("other_post");
    expect(pickOnPost(first!, live, "doubles")).toBe(first!);
  });

  describe("an ask the offer was started with", () => {
    const start = (over: Partial<OfferPick> = {}) =>
      pick({ key: "any:a", collectionSlug: "a", listSlug: "spares", ...over });

    test("one objekt only in a set brings the whole set, and marks that objekt", () => {
      const got = resolveGetAsks([start()], [], undefined, [shown]);
      expect(keysOf(got)).toEqual(["1", "2", "3", "4"]);
      expect(got.map((p) => p.onlyInSet)).toEqual([true, undefined, undefined, undefined]);
      const token = resolveGetAsks([start({ key: "2", objektId: "2" })], [], undefined, [shown]);
      expect(token.map((p) => p.onlyInSet)).toEqual([undefined, true, undefined, undefined]);
    });

    test("a named set comes whole with no objekt marked", () => {
      const got = resolveGetAsks([start({ setId: 7 })], [], undefined, [shown]);
      expect(keysOf(got)).toEqual(["1", "2", "3", "4"]);
      expect(got.some((p) => p.onlyInSet)).toBe(false);
    });

    test("Remove on the set takes the ask out", () => {
      for (const set of [shown, hidden]) {
        const ask = start({ setId: set.id });
        expect(takeOutAll([ask], resolveGetAsks([ask], [], undefined, [set]))).toEqual([]);
      }
    });

    test("a loose copy is asked for alone", () => {
      const items = [copy("20", { collectionSlug: "a", listSlug: "spares" })];
      expect(keysOf(resolveGetAsks([start()], items, undefined, [shown]))).toEqual(["20"]);
    });

    test("a named set that is gone leaves the loose objekt, or an ask not on their lists", () => {
      const items = [copy("20", { collectionSlug: "a", listSlug: "spares" })];
      const ask = start({ setId: 5, key: "20", objektId: "20" });
      const [loose] = resolveGetAsks([ask], items, undefined, []);
      expect(loose).not.toHaveProperty("setId");
      expect(loose?.key).toBe("20");
      const got = resolveGetAsks([start({ setId: 5 })], [], undefined, [shown]);
      expect(keysOf(got)).toEqual(["any:a"]);
      expect(got[0]).not.toHaveProperty("setId");
    });

    test("nothing changes until their lists are read", () => {
      const ask = start({ setId: 5 });
      expect(resolveGetAsks([ask], [])).toEqual([ask]);
    });

    test("an objekt kept from the countered offer never brings its set", () => {
      const kept = start({ key: "1", objektId: "1", kept: true });
      expect(resolveGetAsks([kept], [], undefined, [shown])).toEqual([kept]);
    });

    test("settled after a refusal, an ask stays the copy it stood for once that is in a set", () => {
      const items = [copy("1", { collectionSlug: "a", listSlug: "spares" })];
      const flagsOf = (p: OfferPick) => p.flags;
      const byName = start();
      const byToken = start({ key: "1", objektId: "1" });
      for (const ask of [byName, byToken]) {
        const got = resolveGetAsks([ask], items, undefined, []);
        const settled = settleAsks([ask], got, flagsOf);
        expect(settled[0]).not.toHaveProperty("replaces");
        const after = resolveGetAsks(settled, [], undefined, [shown]);
        expect(keysOf(after)).toEqual(["1"]);
        expect(problems(after)).toEqual([m.list_set_part_of()]);
      }
    });

    test("settling leaves picks of the picker and kept ones alone", () => {
      const kept = start({ key: "1", objektId: "1", kept: true });
      const picks = [kept, ...picksOfSet(shown)];
      expect(settleAsks(picks, picks, () => null)).toEqual(picks);
    });
  });
});
