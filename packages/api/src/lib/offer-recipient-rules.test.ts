import { describe, expect, test } from "bun:test";

import {
  NOTHING_ASKED,
  askCandidates,
  notWanted,
  onePostVerdict,
  oneListOf,
  placeAsks,
  rowPost,
  givesRuleOf,
  namedRowOf,
  unwantedGives,
  versionsNeeded,
  wantKeysAsked,
  partnerWantsFrom,
  wantRuleOf,
  anyClosedOnTrade,
  type GivesCheck,
  type PartnerRow,
} from "./offer-recipient-rules";

const give = (collectionSlug: string, objektId: string) => ({ collectionSlug, objektId });
const hunting = new Set(["seoyeon-204z", "artms-double-1"]);

describe("unwantedGives", () => {
  test("refuses a give on none of the want lists", () => {
    const gives = [give("hyerin-301z", "1203"), give("seoyeon-204z", "88")];
    expect(unwantedGives(gives, hunting, NOTHING_ASKED)).toEqual([gives[0]!]);
  });

  test("a collection a rule wants counts as wanted", () => {
    expect(unwantedGives([give("artms-double-1", "5")], hunting, NOTHING_ASKED)).toEqual([]);
  });

  test("the rule off filters nothing", () => {
    expect(unwantedGives([give("hyerin-301z", "1203")], null, NOTHING_ASKED)).toEqual([]);
  });

  test("a want list on Trade holding none of the gives refuses them all", () => {
    const gives = [give("hyerin-301z", "1203")];
    expect(unwantedGives(gives, new Set(), NOTHING_ASKED)).toEqual(gives);
  });

  test("a cash buy has nothing to refuse", () => {
    expect(unwantedGives([], hunting, NOTHING_ASKED)).toEqual([]);
  });

  test("a counter may still give the objekt the recipient asked for", () => {
    const asked = { objektIds: new Set(["88"]), anyCopySlugs: new Set<string>() };
    expect(unwantedGives([give("jiwoo-108z", "88")], hunting, asked)).toEqual([]);
  });

  test("a counter may give any copy of a collection the recipient asked for", () => {
    const asked = { objektIds: new Set<string>(), anyCopySlugs: new Set(["jiwoo-108z"]) };
    expect(unwantedGives([give("jiwoo-108z", "91")], hunting, asked)).toEqual([]);
  });
});

const DOUBLES = 1;
const SPARES = 2;
const ask = (
  name: string,
  candidates: number[],
  extra: { kept?: boolean; preferred?: number } = {},
) => ({
  item: name,
  kept: extra.kept ?? false,
  candidates,
  preferred: extra.preferred,
});

describe("onePostVerdict", () => {
  test("asks from the post the offer started on", () => {
    expect(onePostVerdict([ask("a", [DOUBLES]), ask("b", [DOUBLES])], DOUBLES)).toEqual({
      ok: true,
      listId: DOUBLES,
    });
  });

  test("an ask from another post is refused", () => {
    expect(onePostVerdict([ask("a", [DOUBLES]), ask("537", [SPARES])], DOUBLES)).toEqual({
      ok: false,
      listId: DOUBLES,
      refused: ["537"],
    });
  });

  test("starting on a post and asking only another refuses them all", () => {
    expect(onePostVerdict([ask("d", [SPARES]), ask("e", [SPARES])], DOUBLES)).toEqual({
      ok: false,
      listId: DOUBLES,
      refused: ["d", "e"],
    });
  });

  test("from chat, asks all on one post pass", () => {
    expect(onePostVerdict([ask("d", [SPARES]), ask("e", [SPARES])], null)).toEqual({
      ok: true,
      listId: SPARES,
    });
  });

  test("from chat, asks across two posts are refused past the first", () => {
    expect(onePostVerdict([ask("a", [DOUBLES]), ask("d", [SPARES])], null)).toEqual({
      ok: false,
      listId: DOUBLES,
      refused: ["d"],
    });
  });

  test("an objekt on two posts counts through the post", () => {
    expect(onePostVerdict([ask("537", [DOUBLES, SPARES]), ask("a", [DOUBLES])], DOUBLES)).toEqual({
      ok: true,
      listId: DOUBLES,
    });
  });

  test("with no post, a list every ask fits wins over the first's first list", () => {
    expect(onePostVerdict([ask("537", [SPARES, DOUBLES]), ask("a", [DOUBLES])], null)).toEqual({
      ok: true,
      listId: DOUBLES,
    });
  });

  test("with no post, the list the first pick came from wins", () => {
    expect(
      onePostVerdict(
        [ask("537", [DOUBLES, SPARES], { preferred: SPARES }), ask("d", [SPARES])],
        null,
      ),
    ).toEqual({ ok: true, listId: SPARES });
  });

  test("a counter's kept objekt is skipped, listed or not", () => {
    expect(
      onePostVerdict([ask("1203", [SPARES], { kept: true }), ask("a", [DOUBLES])], DOUBLES),
    ).toEqual({ ok: true, listId: DOUBLES });
  });

  test("only kept objekts need no list", () => {
    expect(onePostVerdict([ask("1203", [], { kept: true })], null)).toEqual({
      ok: true,
      listId: null,
    });
  });
});

describe("notWanted", () => {
  const base = { viewerIsRecipient: true, side: "give" as const, wanted: false, asked: false };

  test("an unwanted give reads Not on your wants", () => {
    expect(notWanted(base)).toBe(true);
  });

  test("a give the recipient asked for in the countered offer has no label", () => {
    expect(notWanted({ ...base, asked: true })).toBe(false);
  });

  test("a wanted give has no label", () => {
    expect(notWanted({ ...base, wanted: true })).toBe(false);
  });

  test("the sender sees no label", () => {
    expect(notWanted({ ...base, viewerIsRecipient: false })).toBe(false);
  });
});

describe("rowPost", () => {
  test("the post with the most matches", () => {
    expect(
      rowPost(
        new Map([
          [DOUBLES, 3],
          [SPARES, 2],
        ]),
        [SPARES, DOUBLES],
        SPARES,
      ),
    ).toBe(DOUBLES);
  });

  test("a tie goes to the row's lead post", () => {
    expect(
      rowPost(
        new Map([
          [DOUBLES, 2],
          [SPARES, 2],
        ]),
        [SPARES, DOUBLES],
        DOUBLES,
      ),
    ).toBe(DOUBLES);
  });

  test("a tie without the lead goes to list order", () => {
    expect(
      rowPost(
        new Map([
          [DOUBLES, 2],
          [SPARES, 2],
        ]),
        [SPARES, DOUBLES],
        null,
      ),
    ).toBe(SPARES);
  });

  test("no matches, no post", () => {
    expect(rowPost(new Map(), [DOUBLES, SPARES], DOUBLES)).toBe(null);
  });
});

describe("askCandidates", () => {
  test("an any-copy ask stays on the list it was picked from", () => {
    expect(askCandidates({}, [SPARES, DOUBLES], DOUBLES)).toEqual([DOUBLES]);
  });

  test("an any-copy ask with no list, or a list that does not fit, keeps every list", () => {
    expect(askCandidates({}, [SPARES, DOUBLES], undefined)).toEqual([SPARES, DOUBLES]);
    expect(askCandidates({}, [SPARES], DOUBLES)).toEqual([SPARES]);
  });

  test("a serial ask keeps every list that names it", () => {
    expect(askCandidates({ objektId: "537" }, [SPARES, DOUBLES], DOUBLES)).toEqual([
      SPARES,
      DOUBLES,
    ]);
  });

  test("a shown serial beside any copies picked from another list is across posts", () => {
    const asks = [
      { item: "200", kept: false, candidates: [SPARES], preferred: SPARES },
      {
        item: "any",
        kept: false,
        candidates: askCandidates({}, [SPARES, DOUBLES], DOUBLES),
        preferred: DOUBLES,
      },
    ];
    expect(onePostVerdict(asks, null)).toEqual({ ok: false, listId: SPARES, refused: ["any"] });
  });
});

describe("givesRuleOf", () => {
  const base = { newAsk: false, counter: false, onPost: null, wantList: null };

  test("new ask on a post", () => {
    expect(givesRuleOf({ ...base, newAsk: true, onPost: 7 })).toEqual({
      check: { post: 7 },
      stored: 7,
    });
  });

  test("new ask, no post", () => {
    expect(givesRuleOf({ ...base, newAsk: true })).toEqual({ check: "every", stored: null });
  });

  test("a new ask ignores the start", () => {
    expect(givesRuleOf({ ...base, newAsk: true, onPost: 7, wantList: 9 })).toEqual({
      check: { post: 7 },
      stored: 7,
    });
  });

  test("a counter asking nothing new ignores post and start", () => {
    expect(givesRuleOf({ ...base, counter: true, onPost: 7, wantList: 9 })).toEqual({
      check: "every",
      stored: null,
    });
  });

  test("a Buy post with no post stores the Buy post", () => {
    expect(givesRuleOf({ ...base, wantList: 9 })).toEqual({ check: { want: 9 }, stored: 9 });
  });

  test("a start with a post stores the post", () => {
    expect(givesRuleOf({ ...base, wantList: 9, onPost: 7 })).toEqual({
      check: { want: 9 },
      stored: 7,
    });
  });

  test("gives-only on a post", () => {
    expect(givesRuleOf({ ...base, onPost: 7 })).toEqual({ check: { post: 7 }, stored: 7 });
  });

  test("gives-only, no post", () => {
    expect(givesRuleOf(base)).toEqual({ check: "every", stored: null });
  });

  const named = { row: 1000123, lead: 7 };

  test("a new ask on the named post's lead reads its row", () => {
    expect(givesRuleOf({ ...base, newAsk: true, onPost: 7, named })).toEqual({
      check: { post: 7, row: 1000123 },
      stored: 7,
    });
  });

  test("gives-only on the named post reads its row", () => {
    expect(givesRuleOf({ ...base, onPost: 7, named })).toEqual({
      check: { post: 7, row: 1000123 },
      stored: 7,
    });
  });

  test("asks that fit another post than the named one read no row", () => {
    expect(givesRuleOf({ ...base, newAsk: true, onPost: 8, named })).toEqual({
      check: { post: 8 },
      stored: 8,
    });
  });

  test("a counter asking nothing new still checks every want list", () => {
    expect(givesRuleOf({ ...base, counter: true, onPost: 7, named })).toEqual({
      check: "every",
      stored: null,
    });
  });
});

describe("namedRowOf", () => {
  const named = { row: 1000123, lead: 7 };

  test("the named row when its lead is the list stored", () => {
    expect(namedRowOf(named, 7)).toBe(1000123);
  });

  test("no row when the offer is stored on another list", () => {
    expect(namedRowOf(named, 8)).toBeNull();
  });

  test("no row when nothing is stored or no row was named", () => {
    expect(namedRowOf(named, null)).toBeNull();
    expect(namedRowOf(null, 7)).toBeNull();
  });
});

describe("oneListOf", () => {
  const candidates = [
    { id: 1, slug: "doubles" },
    { id: 2, slug: "hunting" },
    { id: 3, slug: "wishlist" },
  ];
  const on = (...partnerListIds: number[]) => ({ partnerListIds });

  test("the list with the most matches wins", () => {
    expect(oneListOf([on(1), on(2), on(2, 3)], candidates, undefined)).toBe(2);
  });

  test("a tie goes to the lead list", () => {
    expect(oneListOf([on(1), on(3)], candidates, "wishlist")).toBe(3);
  });

  test("a tie without a lead goes to list order", () => {
    expect(oneListOf([on(2), on(3)], candidates, undefined)).toBe(2);
  });

  test("a match counts once per list, however often the list repeats", () => {
    expect(oneListOf([on(1, 1, 1), on(2), on(2)], candidates, undefined)).toBe(2);
  });

  test("ids outside the candidates are ignored", () => {
    expect(oneListOf([on(9), on(9), on(3)], candidates, undefined)).toBe(3);
  });

  test("no candidate holding a match gives null", () => {
    expect(oneListOf([on(9)], candidates, undefined)).toBeNull();
    expect(oneListOf([on(1)], [], undefined)).toBeNull();
  });
});

describe("placeAsks", () => {
  const entry = (listId: number, collectionSlug: string, objektId: string | null = null) => ({
    listId,
    listSlug: `list-${listId}`,
    collectionSlug,
    objektId,
    hideSerial: false,
  });
  const base = { kept: null, hasLists: true, post: null };

  test("an ask on none of the lists is refused by its objekt", () => {
    const placed = placeAsks({
      ...base,
      asks: [
        { collectionSlug: "a", objektId: "1" },
        { collectionSlug: "b", objektId: "2" },
      ],
      entries: [entry(1, "a", "1")],
    });
    expect(placed).toEqual({ ok: false, reason: "not_listed", detail: { objektIds: ["2"] } });
  });

  test("a kept objekt on no list passes and stays off every list", () => {
    const placed = placeAsks({
      ...base,
      asks: [{ collectionSlug: "b", objektId: "2" }],
      entries: [entry(1, "a", "1")],
      kept: { objekts: new Map([["2", "b"]]) },
    });
    expect(placed).toMatchObject({
      ok: true,
      rows: [{ listId: null, keptFromOffer: true, byCollection: false }],
      chosen: null,
      newAsk: false,
    });
  });

  test("an ask to a recipient with no lists is refused as unlisted", () => {
    const placed = placeAsks({
      ...base,
      hasLists: false,
      asks: [{ collectionSlug: "a", objektId: "1" }],
      entries: [],
    });
    expect(placed).toEqual({ ok: false, reason: "not_listed", detail: { objektIds: ["1"] } });
  });

  test("an any-copy ask to a recipient with no lists is refused by its collection", () => {
    const placed = placeAsks({
      ...base,
      hasLists: false,
      asks: [{ collectionSlug: "b" }],
      entries: [],
    });
    expect(placed).toEqual({ ok: false, reason: "not_listed", detail: { collectionSlugs: ["b"] } });
  });

  test("a recipient with no lists still takes back an objekt they offered", () => {
    const placed = placeAsks({
      ...base,
      hasLists: false,
      asks: [{ collectionSlug: "b", objektId: "2" }],
      entries: [],
      kept: { objekts: new Map([["2", "b"]]) },
    });
    expect(placed).toMatchObject({ ok: true, chosen: null, onPost: null, newAsk: false });
  });

  test("a gives-only offer to a recipient with no lists passes", () => {
    const placed = placeAsks({ ...base, hasLists: false, asks: [], entries: [] });
    expect(placed).toMatchObject({ ok: true, rows: [], chosen: null, newAsk: false });
  });

  test("asks no one list carries are refused as another post", () => {
    const placed = placeAsks({
      ...base,
      asks: [
        { collectionSlug: "a", objektId: "1" },
        { collectionSlug: "b", objektId: "2" },
      ],
      entries: [entry(1, "a", "1"), entry(2, "b", "2")],
    });
    expect(placed).toEqual({
      ok: false,
      reason: "other_post",
      detail: { objektIds: ["2"], collectionSlugs: [] },
    });
  });

  test("an ask moves onto the offer's post, and reads as by collection only there", () => {
    const placed = placeAsks({
      ...base,
      post: 2,
      asks: [{ collectionSlug: "a", objektId: "1" }],
      entries: [entry(1, "a", "1"), entry(2, "a")],
    });
    expect(placed).toMatchObject({
      ok: true,
      rows: [{ listId: 2, byCollection: true }],
      chosen: 2,
      onPost: 2,
    });
  });

  test("the chosen list becomes the post when the offer named none", () => {
    const placed = placeAsks({
      ...base,
      asks: [{ collectionSlug: "a", objektId: "1" }],
      entries: [entry(3, "a", "1")],
    });
    expect(placed).toMatchObject({ ok: true, chosen: 3, onPost: 3 });
  });

  test("an any-copy ask that names its list goes through that list", () => {
    const placed = placeAsks({
      ...base,
      asks: [{ collectionSlug: "a", listSlug: "list-2" }],
      entries: [entry(1, "a"), entry(2, "a")],
    });
    expect(placed).toMatchObject({ ok: true, rows: [{ listId: 2 }], chosen: 2, onPost: 2 });
  });

  test("a kept objekt that is also listed stays on its own list", () => {
    const placed = placeAsks({
      ...base,
      post: 2,
      asks: [
        { collectionSlug: "a", objektId: "1" },
        { collectionSlug: "b", objektId: "2" },
      ],
      entries: [entry(1, "a", "1"), entry(2, "b", "2")],
      kept: { objekts: new Map([["1", "a"]]) },
    });
    expect(placed).toMatchObject({
      ok: true,
      rows: [{ listId: 1 }, { listId: 2 }],
      chosen: 2,
      newAsk: true,
    });
  });
});

describe("wantRuleOf", () => {
  const L = {
    doubles: 1,
    hunting: 2,
    spares: 3,
    wishlist: 4,
    extras: 5,
    lookingFor: 6,
    private: 7,
  };
  const onList = new Map<number, Set<string>>([
    [L.hunting, new Set(["seoyeon-204z", "artms-double-1"])],
    [L.wishlist, new Set(["wish-1"])],
    [L.lookingFor, new Set(["looking-1"])],
    [L.private, new Set(["private-1"])],
  ]);
  const row = (
    id: number,
    leadListId: number,
    wantListId: number | null,
    o: Partial<PartnerRow> = {},
  ) => ({
    id,
    leadListId,
    wantListId,
    leadIsWant: false,
    leadOnTrade: true,
    wantOnTrade: wantListId !== null,
    openToOffers: true,
    ...o,
  });
  const doubles = (o: Partial<PartnerRow> = {}) => row(101, L.doubles, L.hunting, o);
  const spares = (o: Partial<PartnerRow> = {}) => row(102, L.spares, L.wishlist, o);
  const extras = (o: Partial<PartnerRow> = {}) => row(103, L.extras, null, o);
  const buy = (id: number, list: number, o: Partial<PartnerRow> = {}) =>
    row(id, list, null, { leadIsWant: true, ...o });
  const closed = { openToOffers: false };

  function refused(check: GivesCheck, rows: PartnerRow[], gives: string[], asked = NOTHING_ASKED) {
    const rule = wantRuleOf(check, rows);
    let wanted: Set<string> | null = null;
    if (rule === "none") wanted = new Set();
    else if (rule !== null) {
      const slugs = rule.flatMap((id) => Array.from(onList.get(id) ?? []));
      wanted = slugs.length > 0 ? new Set(slugs) : check === "every" ? null : new Set();
    }
    const items = gives.map((slug, n) => give(slug, String(n)));
    return unwantedGives(items, wanted, asked).map((item) => item.collectionSlug);
  }
  const onDoubles: GivesCheck = { post: L.doubles, row: 101 };

  test("unwanted give refused", () => {
    expect(refused(onDoubles, [doubles(closed)], ["hyerin-301z"])).toEqual(["hyerin-301z"]);
  });

  test("wanted give sent", () => {
    expect(refused(onDoubles, [doubles(closed)], ["seoyeon-204z"])).toEqual([]);
  });

  test("wanted through a rule", () => {
    expect(refused(onDoubles, [doubles(closed)], ["artms-double-1"])).toEqual([]);
  });

  test("a post for one set", () => {
    const sets = new Map([[L.hunting, new Set(["cream02-first-1", "cream02-first-2"])]]);
    const rule = wantRuleOf(onDoubles, [doubles(closed)]);
    expect(rule).toEqual([L.hunting]);
    const wanted = new Set((rule as number[]).flatMap((id) => Array.from(sets.get(id) ?? [])));
    expect(
      unwantedGives(
        [give("cream02-first-2", "1"), give("atom01-first-1", "2")],
        wanted,
        NOTHING_ASKED,
      ),
    ).toEqual([give("atom01-first-1", "2")]);
  });

  test("on another post's want list", () => {
    expect(refused(onDoubles, [doubles(closed), spares(closed)], ["wish-1"])).toEqual(["wish-1"]);
  });

  test("open post", () => {
    expect(refused(onDoubles, [doubles(), spares(closed)], ["hyerin-301z"])).toEqual([]);
    expect(wantRuleOf(onDoubles, [doubles(), spares(closed)])).toBeNull();
  });

  test("post without a want list", () => {
    const check: GivesCheck = { post: L.extras, row: 103 };
    expect(wantRuleOf(check, [extras(closed)])).toBe("none");
    expect(refused(check, [extras(closed)], ["hyerin-301z"])).toEqual(["hyerin-301z"]);
  });

  test("open post without a want list", () => {
    expect(refused({ post: L.extras, row: 103 }, [extras()], ["hyerin-301z"])).toEqual([]);
  });

  test("top-up on a post without a want list", () => {
    expect(refused({ post: L.extras, row: 103 }, [extras(closed)], [])).toEqual([]);
  });

  test("asks for nothing", () => {
    expect(refused(onDoubles, [doubles(closed), spares()], ["seoyeon-204z", "wish-1"])).toEqual([
      "wish-1",
    ]);
  });

  test("asks for nothing, wanted", () => {
    expect(refused(onDoubles, [doubles(closed)], ["seoyeon-204z"])).toEqual([]);
  });

  test("asks for nothing on a post without a want list", () => {
    const rows = [extras(closed), buy(104, L.hunting), buy(105, L.wishlist)];
    expect(refused({ post: L.extras, row: 103 }, rows, ["wish-1"])).toEqual(["wish-1"]);
  });

  test("from a Buy post", () => {
    const rows = [doubles(), buy(104, L.lookingFor, closed)];
    expect(wantRuleOf({ want: L.lookingFor }, rows)).toEqual([L.lookingFor]);
    expect(refused({ want: L.lookingFor }, rows, ["looking-1", "seoyeon-204z"])).toEqual([
      "seoyeon-204z",
    ]);
  });

  test("from a Buy post, then an ask: the rowless check finds the post by its lead", () => {
    const rows = [doubles(closed), buy(104, L.lookingFor)];
    expect(wantRuleOf({ post: L.doubles }, rows)).toEqual([L.hunting]);
    expect(refused({ post: L.doubles }, rows, ["looking-1", "seoyeon-204z"])).toEqual([
      "looking-1",
    ]);
  });

  test("an old tab's post slug finds the row by its lead", () => {
    expect(wantRuleOf({ post: L.doubles }, [spares(), doubles(closed)])).toEqual([L.hunting]);
    expect(wantRuleOf({ post: L.doubles }, [spares(closed), doubles()])).toBeNull();
  });

  test("an offer naming no post that asks from a have post holds to that post's row", () => {
    expect(wantRuleOf({ post: L.extras }, [doubles(closed), extras(closed)])).toBe("none");
    expect(wantRuleOf({ post: L.extras }, [doubles(closed), extras()])).toBeNull();
  });

  test("a list in no row sets no rule", () => {
    expect(wantRuleOf({ post: 99 }, [doubles(closed)])).toBeNull();
  });

  test("counter asks only for what they offered", () => {
    const rows = [doubles(closed), spares()];
    expect(wantRuleOf("every", rows)).toEqual([L.hunting]);
    expect(refused("every", rows, ["wish-1"])).toEqual(["wish-1"]);
  });

  test("counter when every post is open", () => {
    expect(wantRuleOf("every", [doubles(), spares()])).toBeNull();
    expect(refused("every", [doubles(), spares()], ["wish-1"])).toEqual([]);
  });

  test("gives only from an older tab", () => {
    expect(refused("every", [doubles(closed)], ["seoyeon-204z"])).toEqual([]);
  });

  test("no post", () => {
    const rows = [buy(104, L.hunting, closed), buy(105, L.wishlist, closed)];
    expect(wantRuleOf("every", rows)).toEqual([L.hunting, L.wishlist]);
    expect(refused("every", rows, ["seoyeon-204z", "wish-1"])).toEqual([]);
  });

  test("want list kept off Trade", () => {
    const rows = [
      buy(104, L.hunting, closed),
      buy(106, L.private, { ...closed, leadOnTrade: false }),
    ];
    expect(wantRuleOf("every", rows)).toEqual([L.hunting]);
    expect(refused("every", rows, ["private-1"])).toEqual(["private-1"]);
  });

  test("a closed post's want list off Trade is not case 4's", () => {
    expect(wantRuleOf("every", [doubles({ ...closed, wantOnTrade: false })])).toBeNull();
  });

  test("cash buy", () => {
    expect(refused(onDoubles, [doubles(closed)], [])).toEqual([]);
  });

  test("counter gives what they asked for", () => {
    const asked = { objektIds: new Set(["0"]), anyCopySlugs: new Set<string>() };
    expect(refused("every", [doubles(closed), spares(closed)], ["jiwoo-108z"], asked)).toEqual([]);
  });

  test("no want list on Trade", () => {
    expect(wantRuleOf("every", [])).toBeNull();
  });

  test("posts but no want list on Trade", () => {
    expect(refused({ post: L.extras, row: 103 }, [extras(closed)], ["hyerin-301z"])).toEqual([
      "hyerin-301z",
    ]);
    expect(wantRuleOf("every", [extras(closed)])).toBeNull();
  });

  test("the named row decides, not another row holding the same list", () => {
    expect(
      wantRuleOf({ post: L.doubles, row: 101 }, [
        doubles(),
        row(108, L.doubles, L.wishlist, closed),
      ]),
    ).toBeNull();
  });
});

describe("anyClosedOnTrade", () => {
  const r = (o: Partial<PartnerRow>): PartnerRow => ({
    id: 1,
    leadListId: 1,
    wantListId: 2,
    leadIsWant: false,
    leadOnTrade: true,
    wantOnTrade: true,
    openToOffers: true,
    ...o,
  });

  test("a closed row on Trade", () => {
    expect(anyClosedOnTrade([r({}), r({ openToOffers: false })])).toBe(true);
  });

  test("a closed row off Trade does not count", () => {
    expect(
      anyClosedOnTrade([r({ openToOffers: false, leadOnTrade: false, wantOnTrade: false })]),
    ).toBe(false);
  });

  test("every row open", () => {
    expect(anyClosedOnTrade([r({})])).toBe(false);
  });
});

describe("gives by version", () => {
  const SLUG = "jiwoo-107z";
  const want = (listId: number, version: "original" | "reprint" | null) => ({
    listId,
    slug: SLUG,
    version,
  });
  const gives = [give(SLUG, "12"), give(SLUG, "1270")];
  const versions = new Map([
    ["12", "original" as const],
    ["1270", "reprint" as const],
  ]);
  const refused = (wanted: Set<string>, asked = NOTHING_ASKED) =>
    unwantedGives(gives, wanted, asked, versions).map((item) => item.objektId);

  test("a want for Original refuses the reprint, and an Any beside it adds nothing", () => {
    const wanted = wantKeysAsked([want(1, "original"), want(1, null)]);
    expect(refused(wanted)).toEqual(["1270"]);
    expect(versionsNeeded(gives, wanted)).toEqual(["12", "1270"]);
  });

  test("the copy asked for in the countered offer is given whatever its version", () => {
    const asked = { objektIds: new Set(["1270"]), anyCopySlugs: new Set<string>() };
    expect(refused(wantKeysAsked([want(1, "original")]), asked)).toEqual([]);
  });

  test("both versions wanted, or an Any on another list, take either", () => {
    expect(refused(wantKeysAsked([want(1, "original"), want(1, "reprint")]))).toEqual([]);
    const other = wantKeysAsked([want(1, "original"), want(2, null)]);
    expect(refused(other)).toEqual([]);
    expect(versionsNeeded(gives, other)).toEqual([]);
  });

  test("an undecided copy answers Any only", () => {
    const wanted = wantKeysAsked([want(1, "original")]);
    expect(unwantedGives(gives, wanted, NOTHING_ASKED, new Map([["12", null]]))).toEqual(gives);
  });

  test("a partner's wants carry each list's keys", () => {
    const rows = [
      { ...want(1, "reprint"), byHand: true },
      { ...want(1, null), byHand: false },
    ];
    expect(partnerWantsFrom(rows)).toEqual([
      { slug: SLUG, byHand: true, keys: [`${SLUG}#reprint`] },
    ]);
  });
});
