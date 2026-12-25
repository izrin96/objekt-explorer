import { describe, expect, test } from "bun:test";

import type { SetRow } from "./list-sets";
import { placeAsks } from "./offer-recipient-rules";
import { checkSets, type SetNeed, shareByList, shareCopies, shareOnList } from "./offer-sets";

const S = 1;
const T = 2;
const LIST = 7;

type Entry = {
  id: number;
  listId: number;
  listSlug: string;
  collectionSlug: string;
  objektId: string;
  setId: number | null;
  hideSerial: boolean;
};

const collectionOfToken = (objektId: string) => objektId.replace(/\d+$/, "");

let entryId = 0;
const on = (objektIds: string, setId: number | null = null, listSlug = "spares"): Entry[] =>
  objektIds.split(" ").map((objektId) => ({
    id: ++entryId,
    listId: LIST,
    listSlug,
    collectionSlug: collectionOfToken(objektId),
    objektId,
    setId,
    hideSerial: false,
  }));
const hidden = (entries: Entry[]) => entries.map((entry) => ({ ...entry, hideSerial: true }));

const row = (id: number, size: number): SetRow => ({
  id,
  listId: LIST,
  size,
  price: null,
  asks: null,
});

type Ask = { collectionSlug: string; objektId?: string; setId?: number };
const byToken = (objektIds: string): Ask[] =>
  objektIds
    .split(" ")
    .map((objektId) => ({ collectionSlug: collectionOfToken(objektId), objektId }));
const anyOf = (slugs: string, setId?: number): Ask[] =>
  slugs.split(" ").map((collectionSlug) => ({ collectionSlug, setId }));

const check = (entries: Entry[], sets: SetRow[], asks: Ask[]) =>
  checkSets({
    asks: asks.map((ask) => Object.assign({ kept: false }, ask)),
    entries,
    sets,
    hideSerial: entries[0]!.hideSerial,
  });

const refused = (objektIds: string, collectionSlugs = "") => ({
  ok: false as const,
  objektIds: objektIds.split(" ").filter(Boolean),
  collectionSlugs: collectionSlugs.split(" ").filter(Boolean),
});
const passed = (...setIdByAsk: (number | null)[]) => ({ ok: true as const, setIdByAsk });

function placeThenCheck(entries: Entry[], sets: SetRow[], asks: Ask[], offered: string) {
  const placed = placeAsks({
    asks,
    entries,
    kept: { objekts: new Map(byToken(offered).map((o) => [o.objektId!, o.collectionSlug])) },
    hasLists: true,
    post: null,
  });
  if (!placed.ok) return placed;
  return checkSets({
    asks: placed.rows.map(({ item, keptFromOffer }) =>
      Object.assign({ kept: keptFromOffer }, item),
    ),
    entries,
    sets,
    hideSerial: entries[0]!.hideSerial,
  });
}

const four = on("a b c d", S);
const s4 = [row(S, 4)];

describe("checkSets", () => {
  const cases: [string, Entry[], SetRow[], Ask[], ReturnType<typeof checkSets>][] = [
    ["1. the whole set by token", four, s4, byToken("a b c d"), passed(S, S, S, S)],
    ["2. three of four", four, s4, byToken("a b c"), refused("a b c")],
    ["3. a loose objekt beside it", [...four, ...on("e")], s4, byToken("e"), passed(null)],
    [
      "4. one whole set, part of another",
      [...four, ...on("e f", T)],
      [...s4, row(T, 2)],
      byToken("a b c d e"),
      refused("e"),
    ],
    [
      "5. a loose copy of a member's collection",
      [...four, ...on("a2")],
      s4,
      byToken("a2"),
      passed(null),
    ],
    ["6. a set missing an objekt", on("a b c", S), s4, byToken("a b c"), refused("a b c")],
    ["10. hidden serials, by name", hidden(four), s4, anyOf("a b c d", S), passed(S, S, S, S)],
    [
      "11. hidden serials, the loose copy",
      hidden([...four, ...on("a2")]),
      s4,
      anyOf("a"),
      passed(null),
    ],
    [
      "12. hidden serials, one more than is loose",
      hidden([...four, ...on("a2")]),
      s4,
      anyOf("a a"),
      refused("", "a"),
    ],
    [
      "13. hidden serials, the set and the loose copy",
      hidden([...four, ...on("a2")]),
      s4,
      [...anyOf("a"), ...anyOf("a b c d", S)],
      passed(null, S, S, S, S),
    ],
    [
      "14. hidden serials, one of the two copies it holds",
      hidden(on("a1 a2 b c", S)),
      s4,
      anyOf("a b c", S),
      refused("", "a b c"),
    ],
    ["15. serials shown, any copy with none loose", four, s4, anyOf("a"), refused("", "a")],
    [
      "16. a set ungrouped since",
      on("a b c d"),
      [],
      [{ ...byToken("a")[0]!, setId: 9 }],
      passed(null),
    ],
    [
      "17. hidden serials, one collection twice",
      hidden(four),
      s4,
      anyOf("a b c d a", S),
      refused("", "a b c d"),
    ],
  ];
  test.each(cases)("%s", (_, entries, sets, asks, is) => {
    expect(check(entries, sets, asks)).toEqual(is);
  });

  test("16. a set ungrouped since, asked for by name", () => {
    expect(check(hidden(on("a b")), [], anyOf("a", 9))).toEqual(passed(null));
  });

  test("a token belongs to its own set, whatever set the ask names", () => {
    const sets = [...s4, row(T, 2)];
    const asks = byToken("a b c d").map((ask) => Object.assign(ask, { setId: T }));
    expect(check([...four, ...on("e f", T)], sets, asks)).toEqual(passed(S, S, S, S));
    expect(check([...four, ...on("e")], s4, [{ ...byToken("e")[0]!, setId: S }])).toEqual(
      passed(null),
    );
  });

  test("a set asked for partly by token and the rest by name is whole", () => {
    expect(check(four, s4, [...byToken("a b"), ...anyOf("c d", S)])).toEqual(passed(S, S, S, S));
  });

  test("a loose copy asked for by token is not loose for any copy too, where serials show", () => {
    const entries = [...four, ...on("a2")];
    expect(check(entries, s4, [...byToken("a2"), ...anyOf("a")])).toEqual(refused("", "a"));
    expect(check([...entries, ...on("a3")], s4, [...byToken("a2"), ...anyOf("a")])).toEqual(
      passed(null, null),
    );
  });

  test("an ask that names the set for a collection it does not hold is refused", () => {
    expect(check([...four, ...on("e")], s4, anyOf("e", S))).toEqual(refused("", "e"));
  });

  test("a set and a loose copy too many are refused together", () => {
    const entries = [...four, ...on("e f", T)];
    expect(check(entries, [...s4, row(T, 2)], [...byToken("a b"), ...anyOf("e")])).toEqual(
      refused("a b", "e"),
    );
  });
});

describe("placeAsks and checkSets on a counter", () => {
  const AB = "a b";
  const quiet = hidden(four);
  const notListed = (objektId: string) => ({
    ok: false as const,
    reason: "not_listed" as const,
    detail: { objektIds: [objektId] },
  });

  test("7. kept objekts alone", () => {
    expect(placeThenCheck(four, s4, byToken("a b"), AB)).toMatchObject({ ok: true });
  });

  test("8. a third objekt", () => {
    expect(placeThenCheck(four, s4, byToken("a b c"), AB)).toEqual(refused("c"));
  });

  test("9. the rest of the set", () => {
    expect(placeThenCheck(four, s4, byToken("a b c d"), AB)).toEqual(passed(S, S, S, S));
  });

  test("18. a loose objekt", () => {
    expect(placeThenCheck([...four, ...on("e")], s4, byToken("a b e"), AB)).toMatchObject({
      ok: true,
    });
  });

  test("19. hidden serials, the whole set by name", () => {
    const asks = [...byToken("a b"), ...anyOf("a b c d", S)];
    expect(placeThenCheck(quiet, s4, asks, AB)).toEqual(passed(null, null, S, S, S, S));
  });

  test("20. hidden serials, a third by name of its collection alone", () => {
    expect(placeThenCheck(quiet, s4, [...byToken("a b"), ...anyOf("c")], AB)).toEqual(
      refused("", "c"),
    );
  });

  test("21 and 22. hidden serials, a token not kept: a member's, a loose copy's and one on no list answer alike", () => {
    const entries = hidden([...four, ...on("a2")]);
    const answerTo = (objektId: string) =>
      placeThenCheck(entries, s4, [...byToken(objektId), ...anyOf("a b c d", S)], "z");
    const member = answerTo("a");
    const loose = answerTo("a2");
    expect(member).toEqual(notListed("a"));
    expect(loose).toEqual(notListed("a2"));
    const sent = (answer: typeof member, objektId: string) =>
      JSON.stringify(answer).replaceAll(`"${objektId}"`, '"sent"');
    expect(sent(member, "a")).toBe(sent(loose, "a2"));
    expect(sent(answerTo("a3"), "a3")).toBe(sent(member, "a"));
  });

  test("hidden serials, a kept member and a kept loose copy answer alike", () => {
    const entries = hidden([...four, ...on("a2")]);
    for (const asks of [anyOf("a"), anyOf("a a"), anyOf("c"), anyOf("a b c d", S)]) {
      const member = placeThenCheck(entries, s4, [...byToken("a"), ...asks], "a a2");
      expect(member).toEqual(placeThenCheck(entries, s4, [...byToken("a2"), ...asks], "a a2"));
      expect(member).not.toMatchObject({ objektIds: [expect.anything()] });
    }
  });
});

const need = (id: number, needs: Record<string, number>): SetNeed => ({
  id,
  needs: new Map(Object.entries(needs)),
});
const share = (left: Record<string, number>, sets: SetNeed[], asked: number[] = []) => {
  const { open, keptBack } = shareCopies(new Map(Object.entries(left)), sets, new Set(asked));
  return { open: [...open], keptBack: Object.fromEntries(keptBack) };
};

describe("shareCopies", () => {
  const abcd = need(S, { a: 1, b: 1, c: 1, d: 1 });

  test("1. the set was accepted for someone else", () => {
    expect(share({ a: 0, b: 0, c: 0, d: 0 }, [abcd])).toEqual({ open: [], keptBack: {} });
  });

  test("2. and a loose copy beside it is free", () => {
    expect(share({ a: 1, b: 0, c: 0, d: 0 }, [abcd])).toEqual({ open: [], keptBack: {} });
  });

  test("3. nothing promised: the set keeps its own, one is free", () => {
    expect(share({ a: 2, b: 1, c: 1, d: 1 }, [abcd])).toEqual({
      open: [S],
      keptBack: { a: 1, b: 1, c: 1, d: 1 },
    });
  });

  test("4. the loose copy was accepted: the set keeps the last one", () => {
    expect(share({ a: 1, b: 1, c: 1, d: 1 }, [abcd])).toEqual({
      open: [S],
      keptBack: { a: 1, b: 1, c: 1, d: 1 },
    });
  });

  test("5. two sets of the same, one accepted: one is kept back, one copy is free", () => {
    const sets = [need(S, { a: 1, b: 1 }), need(T, { a: 1, b: 1 })];
    expect(share({ a: 2, b: 1 }, sets)).toEqual({ open: [S, T], keptBack: { a: 1, b: 1 } });
  });

  test("an asked set takes its share first, and that share is not kept back", () => {
    const sets = [need(S, { a: 1, b: 1 }), need(T, { a: 1, c: 1 })];
    expect(share({ a: 1, b: 1, c: 1 }, sets, [T]).keptBack).toEqual({});
    expect(share({ a: 2, b: 1, c: 1 }, sets, [T]).keptBack).toEqual({ a: 1, b: 1 });
  });

  test("two sets share the last copy: both open, the lower id keeps it", () => {
    const sets = [need(T, { a: 1, c: 1 }), need(S, { a: 1, b: 1 })];
    expect(share({ a: 1, b: 1, c: 1 }, sets)).toEqual({
      open: [T, S],
      keptBack: { a: 1, b: 1 },
    });
  });

  test("a set that takes two copies of a collection", () => {
    const sets = [need(S, { a: 2, b: 1 })];
    expect(share({ a: 1, b: 1 }, sets)).toEqual({ open: [], keptBack: {} });
    expect(share({ a: 3, b: 1 }, sets)).toEqual({ open: [S], keptBack: { a: 2, b: 1 } });
  });
});

describe("shareOnList", () => {
  const holds = (objektIds: string, stuck = "") =>
    new Map(
      objektIds
        .split(" ")
        .map((id) => [
          id,
          { slug: collectionOfToken(id), transferable: !stuck.split(" ").includes(id) },
        ]),
    );
  const base = {
    sets: s4,
    held: holds("a b c d a2"),
    reserved: new Set<string>(),
    promised: () => 0,
  };
  const spares = [...four, ...on("a2")];
  const shared = (over: Partial<Parameters<typeof shareOnList>[0]>) => {
    const { whole, open, keptBack } = shareOnList({ ...base, entries: spares, ...over });
    return { whole: whole.map((set) => set.id), open: [...open], a: keptBack.get("a") ?? 0 };
  };

  test("a free set is open and keeps its copies", () => {
    expect(shared({})).toEqual({ whole: [S], open: [S], a: 1 });
  });

  test("a reserved or named member closes the set, where serials show", () => {
    const closed = { whole: [S], open: [], a: 0 };
    expect(shared({ reserved: new Set(["a"]) })).toEqual(closed);
    expect(shared({ named: new Set(["a"]) })).toEqual(closed);
    expect(shared({ reserved: new Set(["a2"]) })).toEqual({ whole: [S], open: [S], a: 1 });
  });

  test("a set that can't be asked for keeps its free copies only where serials show", () => {
    const states = [
      { reserved: new Set(["b"]) },
      { named: new Set(["b"]) },
      { held: holds("a c d a2") },
      { held: holds("a b c d a2", "b") },
      { promised: (slug: string) => (slug === "b" ? 1 : 0) },
    ];
    for (const state of states) expect(shared(state)).toMatchObject({ open: [], a: 1 });
    for (const state of states.slice(2)) {
      expect(shared({ ...state, entries: hidden(spares) })).toMatchObject({ open: [], a: 0 });
    }
  });

  test("a set asked for by name keeps nothing back from the offer that takes it", () => {
    expect(shared({ asked: new Set([S]) }).a).toBe(0);
    expect(shared({ asked: new Set([S]), entries: hidden(spares) }).a).toBe(0);
  });

  test("where serials are hidden, a taken member and a taken loose copy read the same", () => {
    const entries = hidden(spares);
    for (const taken of ["reserved", "named"]) {
      const member = shared({ entries, [taken]: new Set(["a"]) });
      expect(member).toEqual({ whole: [S], open: [S], a: 1 });
      expect(member).toEqual(shared({ entries, [taken]: new Set(["a2"]) }));
    }
  });

  test("promised copies come off before the sets take theirs", () => {
    const entries = hidden(spares);
    expect(shared({ entries, promised: () => 1 })).toEqual({ whole: [S], open: [], a: 0 });
    expect(shared({ entries, promised: (slug) => (slug === "a" ? 1 : 0) })).toEqual({
      whole: [S],
      open: [S],
      a: 1,
    });
  });

  test("a set missing an objekt is neither whole nor open", () => {
    const gone = { whole: [], open: [], a: 1 };
    expect(shared({ held: holds("a b c a2") })).toEqual(gone);
    expect(shared({ held: holds("a b c d a2", "d") })).toEqual(gone);
    expect(shared({ entries: spares.filter((entry) => entry.objektId !== "d") })).toEqual(gone);
  });

  test("list by list: a set on one list keeps nothing back on another", () => {
    const { whole, open, keptBack } = shareByList({
      ...base,
      entries: [...spares, ...on("a a2", null, "doubles")],
    });
    expect(whole.map((set) => set.id)).toEqual([S]);
    expect([...open]).toEqual([S]);
    expect([keptBack("spares", "a"), keptBack("doubles", "a")]).toEqual([1, 0]);
  });
});
