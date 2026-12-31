import { describe, expect, test } from "bun:test";

import { type PlanList, planPost, type PostChoice } from "../schemas/trade-post";
import { type PostId, type PostRow, planPostChange } from "./trade-post-rows";
import { postOfRow, savedRatio, saveChange } from "./trade-post-save";

const HAVE = 1;
const WANT = 2;
const COPY = 3;
const SALE = 4;
const NEW_WANT = 5;
const OTHER = 6;
const OTHER_WANT = 7;
const SEVEN = 107 as PostId;
const NINE = 109 as PostId;

const TYPES: Record<number, "have" | "sale" | "want"> = {
  [HAVE]: "have",
  [WANT]: "want",
  [COPY]: "have",
  [SALE]: "sale",
  [NEW_WANT]: "want",
  [OTHER]: "have",
  [OTHER_WANT]: "want",
};

const row = (id: PostId, leadListId: number, wantListId: number | null, on = false): PostRow => ({
  id,
  leadListId,
  wantListId,
  state: {
    leadOnTrade: on,
    leadBumpedAt: null,
    wantOnTrade: on && wantListId !== null,
    wantBumpedAt: null,
    matchHave: true,
    matchSale: true,
    takesSwaps: false,
    openToOffers: false,
  },
});

function save(rows: PostRow[], followed: number[], choice: PostChoice) {
  const lists = Object.entries(TYPES).map(([key, listType]) => {
    const id = Number(key);
    const holder = rows.find((entry) => entry.leadListId === id || entry.wantListId === id);
    return {
      id,
      slug: String(id),
      name: String(id),
      listType,
      isProfileBind: listType !== "want",
      discoverable: holder?.state.leadOnTrade ?? false,
      linkedListId: holder
        ? holder.leadListId === id
          ? holder.wantListId
          : holder.leadListId
        : null,
      matchHave: true,
      matchSale: true,
      takesSwaps: false,
      postOnly: !followed.includes(id),
    };
  });
  const seven = rows.find((entry) => entry.id === SEVEN)!;
  const plan = planPost(lists, choice, postOfRow(lists, seven));
  if (!plan.ok) throw new Error(plan.reason);
  const postOnly = new Set(lists.filter((list) => list.postOnly).map((list) => list.id));
  const change = saveChange(plan, seven, postOnly);
  const { ops } = planPostChange({ lists, rows, bumpAt: "now", defaultOpenToOffers: true }, change);
  const led = ops.updates.find((update) => update.id === SEVEN);
  const state = ops.states.find((entry) => entry.id === SEVEN)?.state ?? seven.state;
  return {
    deletes: ops.deletes as number[],
    inserts: ops.inserts,
    moves: ops.moves,
    others: ops.updates.filter((update) => update.id !== SEVEN),
    seven: [led?.leadListId ?? seven.leadListId, led ? led.wantListId : seven.wantListId],
    onTrade: state.leadOnTrade,
    openToOffers: state.openToOffers,
    removed: change.removed,
    freed: change.freed,
    unlink: plan.unlink,
  };
}

const KEPT = {
  deletes: [],
  inserts: [],
  moves: [],
  others: [],
  onTrade: true,
  openToOffers: false,
};

const swap = [row(SEVEN, HAVE, WANT)];
const toBuy: PostChoice = { kind: "buy", want: String(WANT) };

describe("Post again keeps the post's row", () => {
  test("Swap to Buy, both sides own: Has is deleted", () => {
    expect(save(swap, [], toBuy)).toMatchObject({
      ...KEPT,
      seven: [WANT, null],
      removed: [HAVE],
      freed: [],
    });
  });

  test("Swap to Buy, Has followed: its list is unpaired, kept and given no row", () => {
    expect(save(swap, [HAVE], toBuy)).toMatchObject({
      ...KEPT,
      seven: [WANT, null],
      removed: [],
      freed: [HAVE],
      unlink: [WANT, HAVE],
    });
  });

  test("Swap to Buy, Wants followed: the own Has is deleted", () => {
    expect(save(swap, [WANT], toBuy)).toMatchObject({
      ...KEPT,
      seven: [WANT, null],
      removed: [HAVE],
      freed: [],
    });
  });

  test("Swap to Buy, both sides followed", () => {
    expect(save(swap, [HAVE, WANT], toBuy)).toMatchObject({
      ...KEPT,
      seven: [WANT, null],
      removed: [],
      freed: [HAVE],
    });
  });

  test("a followed Has replaced by a copy: the list leaves unpaired, with no row", () => {
    const choice: PostChoice = { kind: "swap", have: String(COPY), want: String(WANT) };
    expect(save(swap, [HAVE], choice)).toMatchObject({
      ...KEPT,
      seven: [COPY, WANT],
      removed: [],
      freed: [HAVE],
      unlink: [WANT, HAVE],
    });
  });

  test("Swap to Sell, keeping Wants", () => {
    const choice: PostChoice = {
      kind: "sell",
      sale: String(SALE),
      want: String(WANT),
      alsoSwap: true,
    };
    expect(save(swap, [], choice)).toMatchObject({
      ...KEPT,
      seven: [SALE, WANT],
      removed: [HAVE],
    });
  });

  test("Buy to Swap", () => {
    const choice: PostChoice = { kind: "swap", have: String(COPY), want: String(WANT) };
    expect(save([row(SEVEN, WANT, null)], [], choice)).toMatchObject({
      ...KEPT,
      seven: [COPY, WANT],
      removed: [],
    });
  });

  test("both sides replaced", () => {
    const choice: PostChoice = { kind: "swap", have: String(COPY), want: String(NEW_WANT) };
    expect(save(swap, [], choice)).toMatchObject({
      ...KEPT,
      seven: [COPY, NEW_WANT],
      removed: [HAVE, WANT],
    });
  });

  test("with another post on Trade, that post is left as it is", () => {
    const rows = [...swap, row(NINE, OTHER, OTHER_WANT, true)];
    expect(save(rows, [HAVE], toBuy)).toMatchObject({
      ...KEPT,
      seven: [WANT, null],
      freed: [HAVE],
    });
  });

  test("Buy to Swap, its new Has following a list that leads another post off Trade", () => {
    const rows = [row(SEVEN, WANT, null), row(NINE, OTHER, null)];
    const choice: PostChoice = { kind: "swap", have: String(OTHER), want: String(WANT) };
    expect(save(rows, [OTHER], choice)).toMatchObject({
      ...KEPT,
      seven: [OTHER, WANT],
      deletes: [NINE],
      moves: [{ from: NINE, to: SEVEN }],
    });
  });

  test("a post already back on Trade takes the changes", () => {
    expect(save([row(SEVEN, HAVE, WANT, true)], [], toBuy)).toMatchObject({
      ...KEPT,
      seven: [WANT, null],
      removed: [HAVE],
    });
  });
});

test("postOfRow reads each list's Trade state from the row, not from the list", () => {
  const list = (id: number, listType: PlanList["listType"]): PlanList => ({
    id,
    slug: String(id),
    name: String(id),
    listType,
    isProfileBind: listType !== "want",
    discoverable: true,
    linkedListId: null,
    matchHave: true,
    matchSale: true,
    takesSwaps: false,
  });
  const post = postOfRow([list(WANT, "want"), list(HAVE, "have"), list(COPY, "have")], swap[0]!);
  expect(post).toMatchObject({
    anchor: { id: HAVE },
    have: { id: HAVE, discoverable: false },
    want: { id: WANT, discoverable: false },
    sale: null,
  });
});

describe("savedRatio", () => {
  const pair = { give: 2, get: 1 };

  test("absent keeps a Swap post's, Post again included, and a sent one is stored as typed", () => {
    expect(savedRatio("swap", undefined)).toBeUndefined();
    expect(savedRatio("swap", pair)).toEqual({ ratioGive: 2, ratioGet: 1 });
    expect(savedRatio("swap", { ...pair, typed: true })).toEqual({ ratioGive: 2, ratioGet: 1 });
  });

  test("1 and 1 is no ratio, which is all a tab from before can say, unless it was typed", () => {
    const one = { give: 1, get: 1 };
    expect(savedRatio("swap", one)).toEqual({ ratioGive: 1, ratioGet: 1 });
    expect(savedRatio("swap", { ...one, typed: true })).toEqual({ ratioGive: 1, ratioGet: null });
  });

  test("a Sell or Buy post holds none, whatever is sent", () => {
    const none = { ratioGive: null, ratioGet: null };
    for (const kind of ["sell", "buy"] as const) {
      expect(savedRatio(kind, undefined)).toEqual(none);
      expect(savedRatio(kind, pair)).toEqual(none);
      expect(savedRatio(kind, { give: 1, get: 1, typed: true })).toEqual(none);
    }
  });
});
