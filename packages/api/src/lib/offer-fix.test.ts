import { describe, expect, test } from "bun:test";

import type { OfferCancelReason, OfferStatus } from "../schemas/offer";
import {
  answersPartner,
  cannotGo,
  fixGrants,
  fixStanding,
  grantsAtLock,
  mustMeetRatio,
  neededGrant,
  partnerAnswered,
  setsInFix,
} from "./offer-fix";

describe("fixStanding", () => {
  const offer = {
    status: "cancelled" as OfferStatus,
    cancelReason: "reserved" as OfferCancelReason | null,
    fromUserId: "jin",
    toUserId: "mina",
    newest: true,
  };

  test("both people, for each way an objekt goes", () => {
    for (const cancelReason of ["reserved", "token_moved", "not_transferable"] as const) {
      expect(fixStanding({ ...offer, cancelReason }, "jin")).toBe("fixable");
      expect(fixStanding({ ...offer, cancelReason }, "mina")).toBe("fixable");
    }
  });

  test("not for a stranger", () => {
    expect(fixStanding(offer, "kaede")).toBeNull();
  });

  test("not for a block, a sanction or a deleted account", () => {
    for (const cancelReason of ["blocked", "sanction", "account_deleted", null] as const) {
      expect(fixStanding({ ...offer, cancelReason }, "jin")).toBeNull();
    }
  });

  test("not for an offer that ended another way", () => {
    for (const status of ["declined", "withdrawn", "expired", "open", "accepted"] as const) {
      expect(fixStanding({ ...offer, status }, "jin")).toBeNull();
    }
  });

  test("superseded once a newer offer exists, for the two alone", () => {
    const older = { ...offer, newest: false };
    expect(fixStanding(older, "jin")).toBe("superseded");
    expect(fixStanding(older, "mina")).toBe("superseded");
    expect(fixStanding(older, "kaede")).toBeNull();
    expect(fixStanding({ ...older, cancelReason: "blocked" }, "jin")).toBeNull();
  });
});

describe("partnerAnswered", () => {
  const sent = (
    fromUserId: string,
    over: Partial<Parameters<typeof partnerAnswered>[0][number]> = {},
  ) => ({
    fromUserId,
    parentId: null,
    status: "cancelled" as const,
    cancelReason: "reserved" as const,
    ...over,
  });
  const ended = (status: OfferStatus) => ({ status, cancelReason: null });

  test.each<[string, Parameters<typeof partnerAnswered>[0], boolean]>([
    ["her first offer", [sent("mina")], false],
    ["the partner's own offer", [sent("jin")], true],
    ["her counter to the partner's", [sent("mina", { parentId: 4 })], true],
    ["her replacement", [sent("mina"), sent("mina", ended("withdrawn"))], false],
    [
      "her replacement of a counter",
      [
        sent("mina"),
        sent("mina", { parentId: 4, ...ended("withdrawn") }),
        sent("jin", ended("countered")),
      ],
      false,
    ],
    ["her fix of the partner's counter", [sent("mina"), sent("jin", { parentId: 4 })], true],
    ["her fix of her fix of it", [sent("mina"), sent("mina"), sent("jin")], true],
    ["her fix of her own first offer", [sent("mina"), sent("mina")], false],
    [
      "a new offer after one that was declined",
      [sent("mina"), sent("jin", ended("declined"))],
      false,
    ],
    [
      "a new offer after one a block cancelled",
      [sent("mina"), sent("jin", { cancelReason: "blocked" })],
      false,
    ],
  ])("%s", (_, offers, answered) => expect(partnerAnswered(offers, "mina")).toBe(answered));
});

const jins = (objektId: string | null, collectionSlug = "lynn") => ({
  objektId,
  collectionSlug,
  giverId: "jin",
});
const minas = (objektId: string | null, collectionSlug = "heejin") => ({
  objektId,
  collectionSlug,
  giverId: "mina",
});
const from = <T>(offerId: number, items: T[]) => items.map((item) => ({ ...item, offerId }));

describe("fixGrants", () => {
  const items = [jins("301"), jins("302"), minas("80")];

  test("the recipient keeps what the sender put up, and gives what they asked for", () => {
    const { kept, asked } = fixGrants({
      viewerId: "mina",
      items,
      partnerOffers: from(1, items),
      sent: new Map(),
    });
    expect([...kept]).toEqual([
      ["301", "lynn"],
      ["302", "lynn"],
    ]);
    expect(asked.objektIds).toEqual(new Set(["80"]));
  });

  test("the sender keeps nothing the other person never put up", () => {
    const { kept, asked } = fixGrants({
      viewerId: "jin",
      items,
      partnerOffers: [],
      sent: new Map(),
    });
    expect(kept.size).toBe(0);
    expect(asked.objektIds.size).toBe(0);
  });

  test("the one who countered keeps what the offer before it put up", () => {
    const { kept } = fixGrants({
      viewerId: "mina",
      items: [minas("80"), jins("302"), jins("303")],
      partnerOffers: from(1, [jins("302"), minas("81")]),
      sent: new Map(),
    });
    expect([...kept.keys()]).toEqual(["302"]);
  });

  test("an objekt the other person already sent is kept, a sent one of the viewer's is no longer judged by their Want", () => {
    const { kept, asked } = fixGrants({
      viewerId: "jin",
      items,
      partnerOffers: [],
      sent: new Map([
        ["80", "2026-10-26"],
        ["301", "2026-10-26"],
      ]),
    });
    expect([...kept.keys()]).toEqual(["80"]);
    expect(asked.objektIds).toEqual(new Set(["301"]));
  });

  test("any copies asked for count as the most one offer asked", () => {
    const { asked } = fixGrants({
      viewerId: "mina",
      items,
      partnerOffers: [...from(1, [minas(null), minas(null)]), ...from(2, [minas(null)])],
      sent: new Map(),
    });
    expect(asked.anyCopy).toEqual(new Map([["heejin", 2]]));
    expect(asked.anyCopySlugs).toEqual(new Set(["heejin"]));
  });
});

describe("answersPartner", () => {
  const kept = new Map([["302", "lynn"]]);
  const own = {
    mine: true,
    onPost: false,
    asks: [{ objektId: "302" }],
    kept,
    partnerOffered: true,
  };

  test("the partner's own offer, on a post or not", () => {
    expect(answersPartner({ ...own, mine: false, onPost: true })).toBe(true);
  });

  test("the viewer's counter, or fix, that asked only for what the partner put up", () => {
    expect(answersPartner(own)).toBe(true);
    expect(answersPartner({ ...own, asks: [] })).toBe(true);
  });

  test("not one that was on a post or asked for something new", () => {
    expect(answersPartner({ ...own, onPost: true })).toBe(false);
    expect(answersPartner({ ...own, asks: [{ objektId: "302" }, { objektId: "9" }] })).toBe(false);
    expect(answersPartner({ ...own, asks: [{ objektId: null }] })).toBe(false);
  });

  test("not a first offer whose post's list was deleted", () => {
    expect(answersPartner({ ...own, asks: [], partnerOffered: false })).toBe(false);
  });
});

describe("mustMeetRatio", () => {
  const held = { meetsRatio: true };
  const free = { meetsRatio: false };

  test("a new offer, and a fix the partner sent nothing before", () => {
    expect(mustMeetRatio("new", null)).toBe(true);
    expect(mustMeetRatio("new", held)).toBe(true);
    expect(mustMeetRatio("new", free)).toBe(false);
  });

  test("never a counter", () => {
    for (const fix of [null, held, free]) expect(mustMeetRatio("counter", fix)).toBe(false);
  });

  test("a replacement always: an offer sent since the fix was read took its place", () => {
    for (const fix of [null, held, free]) expect(mustMeetRatio("replace", fix)).toBe(true);
  });
});

describe("neededGrant", () => {
  const grants = {
    kept: new Map([["302", "lynn"]]),
    asked: { objektIds: new Set(["80"]), anyCopySlugs: new Set(["seoah"]) },
    sent: new Map([["722", "2026-10-26"]]),
    meetsRatio: true,
  };
  const give = (objektId: string, collectionSlug = "heejin") => ({ objektId, collectionSlug });
  const input = {
    give: [give("80"), give("5", "seoah"), give("9")],
    get: [{ collectionSlug: "lynn", objektId: "302" }, { collectionSlug: "kaede" }],
  };
  const needed = (reason: Parameters<typeof neededGrant>[0]["reason"], ...objektIds: string[]) =>
    neededGrant({ reason, objektIds }, input, grants);

  test("a kept objekt, though the refusal can name another ask", () => {
    expect(needed("not_listed", "302")).toBe(true);
    expect(needed("not_listed", "40")).toBe(false);
    expect(needed("other_post", "40")).toBe(true);
    expect(needed("set_partial")).toBe(true);
    expect(
      neededGrant({ reason: "set_partial", objektIds: [] }, { ...input, get: [] }, grants),
    ).toBe(false);
  });

  test("a give they had asked for, by objekt or as any copy", () => {
    expect(needed("not_wanted", "80", "9")).toBe(true);
    expect(needed("not_wanted", "5")).toBe(true);
    expect(needed("not_wanted", "9")).toBe(false);
  });

  test("an objekt already sent, not one that is gone", () => {
    expect(needed("not_owned", "722")).toBe(true);
    expect(needed("not_owned", "302")).toBe(false);
  });

  test("a ratio the lost fix had not to meet", () => {
    const refused = { reason: "below_ratio", objektIds: [] } as const;
    expect(neededGrant(refused, input, { ...grants, meetsRatio: false })).toBe(true);
    expect(neededGrant(refused, input, grants)).toBe(false);
    const onlyKept = { ...input, get: input.get.slice(0, 1) };
    expect(neededGrant(refused, onlyKept, grants)).toBe(true);
  });

  test("nothing about the money, a limit or a block", () => {
    for (const reason of ["invalid_topup", "message_limit", "not_accepting", "reserved"] as const) {
      expect(needed(reason, "302", "722", "80")).toBe(false);
    }
  });
});

describe("grantsAtLock", () => {
  const fix = {
    fixId: 8,
    newestId: 8,
    openId: null,
    countersOpen: false,
    keptFrom: 8,
    carriedFrom: 8,
  };
  const counter = {
    fixId: null,
    newestId: null,
    openId: 5,
    countersOpen: true,
    keptFrom: 5,
    carriedFrom: 5,
  };

  test("a fix while its offer is still the newest", () => {
    expect(grantsAtLock(fix)).toEqual({ keeps: true, carries: true, carriesFrom: 8 });
  });

  test("not once another offer came, open or already ended", () => {
    expect(grantsAtLock({ ...fix, newestId: 9, openId: 9, countersOpen: true })).toEqual({
      keeps: false,
      carries: false,
      carriesFrom: 9,
    });
    expect(grantsAtLock({ ...fix, newestId: 9 })).toEqual({
      keeps: false,
      carries: false,
      carriesFrom: null,
    });
  });

  test("a counter keeps and carries from the offer it saw, a replacement only carries", () => {
    expect(grantsAtLock(counter)).toEqual({ keeps: true, carries: true, carriesFrom: 5 });
    expect(grantsAtLock({ ...counter, openId: 6 })).toMatchObject({ keeps: false, carries: false });
    expect(grantsAtLock({ ...counter, openId: null, countersOpen: false })).toMatchObject({
      keeps: false,
      carries: false,
    });
    expect(grantsAtLock({ ...counter, countersOpen: false, keptFrom: null })).toMatchObject({
      keeps: false,
      carries: true,
    });
  });
});

describe("cannotGo", () => {
  const objekt = (owner: string, slug = "lynn", transferable = true) => ({
    owner,
    slug,
    transferable,
  });
  const live = (extra: Partial<Parameters<typeof cannotGo>[1]> = {}) => ({
    found: new Map([["301", objekt("0xjin")]]),
    holdersOf: (id: string) => new Set([`0x${id}`]),
    reserved: new Set<string>(),
    sent: new Map<string, string>(),
    ...extra,
  });

  test("one its giver holds can go, whatever ended the offer", () => {
    expect(cannotGo([jins("301")], live())).toEqual(new Set());
  });

  test("gone, unknown, stuck or in a trade", () => {
    const out = new Set(["301"]);
    const found = (row: ReturnType<typeof objekt>) => live({ found: new Map([["301", row]]) });
    expect(cannotGo([jins("301")], found(objekt("0xelse")))).toEqual(out);
    expect(cannotGo([jins("301")], live({ found: new Map() }))).toEqual(out);
    expect(cannotGo([jins("301")], found(objekt("0xjin", "lynn", false)))).toEqual(out);
    expect(cannotGo([jins("301")], live({ reserved: new Set(["301"]) }))).toEqual(out);
  });

  test("with the other person only when it was sent", () => {
    const found = new Map([["301", objekt("0xmina")]]);
    expect(cannotGo([jins("301")], live({ found }))).toEqual(new Set(["301"]));
    const sent = new Map([["301", "2026-10-26"]]);
    expect(cannotGo([jins("301")], live({ found, sent }))).toEqual(new Set());
  });

  test("an ask for any copy is never left out", () => {
    expect(cannotGo([jins(null)], live())).toEqual(new Set());
  });
});

describe("setsInFix", () => {
  const ask = (collectionSlug: string, objektId: string | null = null, listSlug = "spares") => ({
    collectionSlug,
    objektId,
    listSlug,
    kept: false,
  });
  const entry = (
    collectionSlug: string,
    objektId: string | null,
    setId: number | null,
    hideSerial = false,
  ) => ({ listSlug: "spares", collectionSlug, objektId, setId, hideSerial });
  const set = (id: number, items: ReturnType<typeof ask>[]) => ({ id, listSlug: "spares", items });

  test("a whole set by its tokens, beside a loose ask", () => {
    const asks = [ask("a", "1"), ask("c", "3"), ask("b", "2")];
    const entries = [entry("a", "1", 7), entry("b", "2", 7), entry("c", "3", null)];
    const result = setsInFix(asks, entries, [set(7, [ask("a", "1"), ask("b", "2")])]);
    expect(result.sets.map(({ id }) => id)).toEqual([7]);
    expect(result.loose).toEqual([{ ask: ask("c", "3"), setGone: false }]);
  });

  test("part of a set that lost an objekt is marked, and no other set is added", () => {
    const entries = [
      entry("a", "1", 7, true),
      entry("b", "2", 7, true),
      entry("a", "4", 8, true),
      entry("d", "5", 8, true),
    ];
    const result = setsInFix([ask("a")], entries, [set(8, [ask("a"), ask("d")])]);
    expect(result.sets).toEqual([]);
    expect(result.loose).toEqual([{ ask: ask("a"), setGone: true }]);
  });

  test("a set on a list that hides serials, by collection", () => {
    const entries = [
      entry("a", "1", 7, true),
      entry("b", "2", 7, true),
      entry("a", "4", null, true),
    ];
    const whole = set(7, [ask("a"), ask("b")]);
    expect(setsInFix([ask("a"), ask("b")], entries, [whole]).sets).toEqual([whole]);
  });

  test("asks the list has loose copies for stay loose", () => {
    const entries = [
      entry("a", "1", 7, true),
      entry("b", "2", 7, true),
      entry("a", "4", null, true),
      entry("b", "5", null, true),
    ];
    const whole = set(7, [ask("a"), ask("b")]);
    const result = setsInFix([ask("a"), ask("b")], entries, [whole]);
    expect(result.sets).toEqual([]);
    expect(result.loose.map(({ setGone }) => setGone)).toEqual([false, false]);
  });

  test("a kept objekt still makes its set whole", () => {
    const entries = [entry("a", "1", 7), entry("b", "2", 7)];
    const whole = set(7, [ask("a", "1"), ask("b", "2")]);
    const asks = [{ ...ask("a", "1"), kept: true }, ask("b", "2")];
    expect(setsInFix(asks, entries, [whole])).toEqual({ sets: [whole], loose: [] });
  });

  test("a set whose objekts are all kept stays loose, with no mark", () => {
    const entries = [entry("a", "1", 7), entry("b", "2", 7)];
    const asks = [
      { ...ask("a", "1"), kept: true },
      { ...ask("b", "2"), kept: true },
    ];
    expect(setsInFix(asks, entries, [set(7, [ask("a", "1"), ask("b", "2")])])).toEqual({
      sets: [],
      loose: asks.map((kept) => ({ ask: kept, setGone: false })),
    });
  });

  test("a kept objekt needs none of its set, the ask beside it does", () => {
    const entries = [entry("a", "1", 7), entry("b", "2", 7)];
    const asks = [{ ...ask("a", "1"), kept: true }, ask("b", "2")];
    expect(setsInFix(asks, entries, []).loose.map(({ setGone }) => setGone)).toEqual([false, true]);
  });

  test("a kept objekt takes none of the loose copies of a list that hides serials", () => {
    const entries = [
      entry("a", "1", 7, true),
      entry("b", "2", 7, true),
      entry("a", "4", null, true),
      entry("b", "5", null, true),
    ];
    const asks = [ask("a"), ask("b"), { ...ask("a", "9"), kept: true }];
    expect(setsInFix(asks, entries, [set(7, [ask("a"), ask("b")])]).sets).toEqual([]);
  });

  test("an ask from a list that is off Trade belongs to no set", () => {
    const gone = { ...ask("a", "1"), listSlug: null };
    const result = setsInFix([gone], [entry("a", "1", 7)], [set(7, [ask("a", "1")])]);
    expect(result).toEqual({ sets: [], loose: [{ ask: gone, setGone: false }] });
  });
});
