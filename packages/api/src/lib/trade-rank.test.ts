import { describe, expect, test } from "bun:test";

import { wantKey } from "@repo/lib/reprint";

import { type PostOf, swapScore } from "./trade-person";
import type { PostRow } from "./trade-post-state";
import {
  type Candidate,
  copyKey,
  copyPairsOf,
  entryVerdict,
  collectionVerdict,
  groupByMatchKey,
  groupBySlug,
  type HeldObjekt,
  type Holdings,
  keyMatchedLists,
  matchSides,
  mutualOrder,
  mutualPeople,
  mutualRankOf,
  type MyHaves,
  type MyList,
  type MyWant,
  oneWayPeople,
  type OwnedEntry,
  PARTNER_LIMIT,
  rankPartners,
  recount as recountWith,
  startsFromCollections,
  toPartnerIdentity,
  toCandidate,
  toRanked,
  viewerPostOf,
  withVersions,
} from "./trade-rank";

const NOW = new Date("2026-10-06T00:00:00Z");
const RECENT = "2026-10-05T00:00:00Z";
const IDLE = "2026-08-01T00:00:00Z";

const slugs = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}-${i}`);

const MY_POST = 1;
const THEIR_POST = 2;
const ONE_POST = {
  mine: { [MY_POST]: [MY_POST] },
  theirs: { [THEIR_POST]: [THEIR_POST] },
  leads: { [MY_POST]: MY_POST, [THEIR_POST]: THEIR_POST },
};

type Keys = Record<number, number>;
const asRows = (keys: Keys): Record<string, number[]> =>
  Object.fromEntries(Object.entries(keys).map(([id, key]) => [id, [key]]));
const leadsOf = (keys: Keys) => Object.fromEntries(Object.values(keys).map((key) => [key, key]));
type KeyedCandidate = Omit<Candidate, "postOf" | "postLeads"> & { postOf?: Keys };

const matches = (prefix: string, n: number, trade = true) =>
  slugs(prefix, n).map((slug) => ({
    slug,
    trade,
    myListIds: [],
    partnerListIds: [],
    swapMyListIds: trade ? [MY_POST] : [],
    swapPartnerListIds: trade ? [THEIR_POST] : [],
  }));

const partner = (userId: string, a: number, b: number, updatedAt = RECENT, trade = true) => ({
  userId,
  updatedAt,
  theyHaveIWant: matches("h", a, trade),
  iHaveTheyWant: matches("w", b, trade),
  posts: ONE_POST,
});

const recount = (
  { postOf = {}, ...candidate }: KeyedCandidate,
  partnerAddresses: Parameters<typeof recountWith>[1],
  holdings: Holdings,
  myWants: Parameters<typeof recountWith>[3],
  myHaves: MyHaves,
  mine: Keys | Parameters<typeof recountWith>[5] = {},
) =>
  recountWith(
    { ...candidate, postOf: asRows(postOf), postLeads: leadsOf(postOf) },
    partnerAddresses,
    holdings,
    myWants,
    myHaves,
    "postOf" in mine ? mine : { postOf: asRows(mine as Keys), postLeads: leadsOf(mine as Keys) },
  );

const order = (partners: { userId: string }[]) => partners.map((p) => p.userId);

describe("rankPartners", () => {
  test("mutual beats one-sided", () => {
    const ranked = rankPartners([partner("A", 9, 0), partner("B", 2, 2)], "all", NOW);
    expect(order(ranked.map((r) => r.partner))).toEqual(["B", "A"]);
  });

  test("ties fall to the sum, then the most recent change", () => {
    const ranked = rankPartners(
      [
        partner("old", 2, 3, "2026-09-20T00:00:00Z"),
        partner("small", 2, 2),
        partner("new", 2, 3, "2026-10-04T00:00:00Z"),
      ],
      "all",
      NOW,
    );
    expect(order(ranked.map((r) => r.partner))).toEqual(["new", "old", "small"]);
  });

  test("an idle high scorer ranks after every active partner", () => {
    const ranked = rankPartners([partner("idle", 3, 3, IDLE), partner("active", 1, 1)], "all", NOW);
    expect(ranked.map((r) => [r.partner.userId, r.idle])).toEqual([
      ["active", false],
      ["idle", true],
    ]);
  });

  test("Mutual only keeps partners with both counts above zero", () => {
    const partners = [partner("A", 9, 0), partner("B", 2, 2), partner("C", 0, 4)];
    expect(order(rankPartners(partners, "mutual", NOW).map((r) => r.partner))).toEqual(["B"]);
    expect(order(rankPartners(partners, "they_have", NOW).map((r) => r.partner))).toEqual([
      "B",
      "A",
    ]);
    expect(order(rankPartners(partners, "they_want", NOW).map((r) => r.partner))).toEqual([
      "B",
      "C",
    ]);
  });

  test("Mutual only drops a partner whose matches are sale lists; the one-way views keep them", () => {
    const sale = partner("S", 3, 2, RECENT, false);
    const swap = partner("T", 1, 1);
    expect(order(rankPartners([sale, swap], "mutual", NOW).map((r) => r.partner))).toEqual(["T"]);
    expect(order(rankPartners([sale], "they_have", NOW).map((r) => r.partner))).toEqual(["S"]);
    expect(order(rankPartners([sale], "they_want", NOW).map((r) => r.partner))).toEqual(["S"]);
  });

  test("swap 1 ⇄ 1 ranks above sale 3 ⇄ 2: a sale is not a swap", () => {
    const ranked = rankPartners(
      [partner("sale", 3, 2, RECENT, false), partner("swap", 1, 1)],
      "all",
      NOW,
    );
    expect(order(ranked.map((r) => r.partner))).toEqual(["swap", "sale"]);
  });

  test("a sale list on top of a swap does not raise the mutual score", () => {
    const both = {
      ...partner("B", 1, 1),
      theyHaveIWant: [...matches("h", 1), ...matches("s", 4, false)],
    };
    const ranked = toRanked(both);
    expect(ranked.counts).toMatchObject({ theyHave: 5, swap: 1 });
    expect(mutualRankOf(ranked).mutual).toBe(1);
  });

  test("cuts to the partner limit", () => {
    const many = Array.from({ length: PARTNER_LIMIT + 5 }, (_, i) => partner(`p${i}`, 1, 1));
    expect(rankPartners(many, "all", NOW)).toHaveLength(PARTNER_LIMIT);
  });
});

describe("ownership", () => {
  const theirs = new Set(["0xpartner"]);

  const holdings: Holdings = {
    objekts: new Map([
      ["t-owned", { owner: "0xpartner", transferable: true }],
      ["t-sold", { owner: "0xsomeoneelse", transferable: true }],
      ["t-locked", { owner: "0xpartner", transferable: false }],
    ]),
    copies: new Map([
      [copyKey("0xpartner", "held"), true],
      [copyKey("0xpartner", "held-locked"), false],
      [copyKey("0xme", "mine"), true],
    ]),
  };

  test("an objekt entry counts only while a linked address holds it, transferable", () => {
    const entry = (objektId: string) => ({ listId: 1, slug: "s", objektId });
    expect(entryVerdict(entry("t-owned"), theirs, holdings)).toBe("ok");
    expect(entryVerdict(entry("t-sold"), theirs, holdings)).toBe("not_owned");
    expect(entryVerdict(entry("t-gone"), theirs, holdings)).toBe("not_owned");
    expect(entryVerdict(entry("t-locked"), theirs, holdings)).toBe("not_transferable");
  });

  test("a collection entry counts while any transferable copy is held", () => {
    const entry = (slug: string) => ({ listId: 1, slug, objektId: null });
    expect(entryVerdict(entry("held"), theirs, holdings)).toBe("ok");
    expect(entryVerdict(entry("held-locked"), theirs, holdings)).toBe("not_transferable");
    expect(entryVerdict(entry("nothing"), theirs, holdings)).toBe("not_owned");
  });

  test("ranked on what is still owned", () => {
    const fiveWay = (prefix: string) => slugs(prefix, 5);
    const ownedTokens = new Map<string, { owner: string; transferable: boolean }>();
    const copies = new Map<string, boolean>();
    const myHaves = new Map<string, { verdict: "ok"; listIds: number[] }>();
    const myWants = new Map<string, MyWant[]>();

    const aHave = fiveWay("a-h");
    aHave.forEach((slug, i) => {
      myWants.set(slug, [{ listId: 10, matchSale: true, matchHave: true }]);
      ownedTokens.set(`a-${i}`, { owner: i === 0 ? "0xa" : "0xelsewhere", transferable: true });
    });
    const aWant = fiveWay("a-w");
    const bHave = slugs("b-h", 3);
    bHave.forEach((slug) => {
      myWants.set(slug, [{ listId: 10, matchSale: true, matchHave: true }]);
      copies.set(copyKey("0xb", slug), true);
    });
    const bWant = slugs("b-w", 3);
    for (const slug of [...aWant, ...bWant]) {
      copies.set(copyKey("0xme", slug), true);
      myHaves.set(slug, { verdict: "ok", listIds: [20] });
    }

    const a: KeyedCandidate = {
      userId: "A",
      listUpdatedAt: { 1: RECENT, 2: RECENT },
      theyHave: aHave.map((slug, i) => ({ listId: 1, slug, objektId: `a-${i}`, sale: false })),
      theyWant: aWant.map((slug) => ({ listId: 2, slug, matchSale: true, matchHave: true })),
      postOf: { 1: 1, 2: 1 },
    };
    const b: KeyedCandidate = {
      userId: "B",
      listUpdatedAt: { 3: RECENT, 4: RECENT },
      theyHave: bHave.map((slug) => ({ listId: 3, slug, objektId: null, sale: false })),
      theyWant: bWant.map((slug) => ({ listId: 4, slug, matchSale: true, matchHave: true })),
      postOf: { 3: 3, 4: 3 },
    };

    const owned = { objekts: ownedTokens, copies };
    const myPosts = { 10: 20, 20: 20 };
    const haves = { all: myHaves, trade: myHaves, sale: new Map() };
    const recounted = [
      recount(a, new Set(["0xa"]), owned, myWants, haves, myPosts),
      recount(b, new Set(["0xb"]), owned, myWants, haves, myPosts),
    ];
    const ranked = rankPartners(recounted, "all", NOW);

    expect(order(ranked.map((r) => r.partner))).toEqual(["B", "A"]);
    const rowA = ranked[1]!.partner;
    expect(Math.min(rowA.theyHaveIWant.length, rowA.iHaveTheyWant.length)).toBe(1);
  });

  test("my own sold have entry drops the match it made", () => {
    const judged = new Map([["mine", { verdict: "not_owned" as const, listIds: [] }]]);
    const candidate: KeyedCandidate = {
      userId: "P",
      listUpdatedAt: { 5: RECENT },
      theyHave: [],
      theyWant: [{ listId: 5, slug: "mine", matchSale: true, matchHave: true }],
      postOf: {},
    };
    const result = recount(candidate, theirs, holdings, new Map(), {
      all: judged,
      trade: judged,
      sale: new Map(),
    });
    expect(result.iHaveTheyWant).toEqual([]);
    expect(result.dropped).toEqual([
      { slug: "mine", direction: "iHaveTheyWant", reason: "not_owned" },
    ]);
  });
});

describe("recount details", () => {
  const holdings: Holdings = {
    objekts: new Map([
      ["kept", { owner: "0xp", transferable: true }],
      ["sold", { owner: "0xelse", transferable: true }],
    ]),
    copies: new Map(),
  };

  const myHaves = {
    all: new Map([["x", { verdict: "ok" as const, listIds: [2] }]]),
    trade: new Map([["x", { verdict: "not_owned" as const, listIds: [] }]]),
    sale: new Map([["x", { verdict: "ok" as const, listIds: [2] }]]),
  };
  const wantedBy = (theyWant: Candidate["theyWant"]) =>
    recount(
      { userId: "P", listUpdatedAt: { 8: RECENT, 9: RECENT }, theyHave: [], theyWant },
      new Set(["0xp"]),
      holdings,
      new Map(),
      myHaves,
    );

  test("my sale list answers a want list that takes sales", () => {
    const result = wantedBy([{ listId: 8, slug: "x", matchSale: true, matchHave: true }]);
    expect(result.iHaveTheyWant).toEqual([
      {
        slug: "x",
        myListIds: [2],
        partnerListIds: [8],
        trade: false,
        swapMyListIds: [],
        swapPartnerListIds: [],
      },
    ]);
  });

  test("a want list that matches trades only is judged on my have lists alone", () => {
    const result = wantedBy([{ listId: 8, slug: "x", matchSale: false, matchHave: true }]);
    expect(result.iHaveTheyWant).toEqual([]);
    expect(result.dropped).toEqual([
      { slug: "x", direction: "iHaveTheyWant", reason: "not_owned" },
    ]);
  });

  test("my sale list never makes a person mutual, whatever their want list takes", () => {
    const mutualFor = (matchSale: boolean) =>
      rankPartners(
        [
          recount(
            {
              userId: "P",
              listUpdatedAt: { 7: RECENT, 8: RECENT },
              theyHave: [{ listId: 7, slug: "y", objektId: "kept", sale: true }],
              theyWant: [{ listId: 8, slug: "x", matchSale, matchHave: true }],
            },
            new Set(["0xp"]),
            holdings,
            new Map([["y", [{ listId: 3, matchSale: true, matchHave: true }]]]),
            myHaves,
          ),
        ],
        "mutual",
        NOW,
      ).length;
    expect(mutualFor(true)).toBe(0);
    expect(mutualFor(false)).toBe(0);
  });

  test("of two want lists on a collection, only the one my side answers is credited", () => {
    const result = wantedBy([
      { listId: 8, slug: "x", matchSale: false, matchHave: true },
      { listId: 9, slug: "x", matchSale: true, matchHave: true },
    ]);
    expect(result.iHaveTheyWant).toEqual([
      {
        slug: "x",
        myListIds: [2],
        partnerListIds: [9],
        trade: false,
        swapMyListIds: [],
        swapPartnerListIds: [],
      },
    ]);
    expect(result.dropped).toEqual([]);
  });

  describe("which lists the chip names", () => {
    const wants = new Map([
      [
        "x",
        [
          { listId: 3, matchSale: false, matchHave: true },
          { listId: 4, matchSale: true, matchHave: true },
        ],
      ],
    ]);
    const theyHave = (sale: boolean) =>
      recount(
        {
          userId: "P",
          listUpdatedAt: { 7: RECENT },
          theyHave: [{ listId: 7, slug: "x", objektId: "kept", sale }],
          theyWant: [],
        },
        new Set(["0xp"]),
        holdings,
        wants,
        { all: new Map(), trade: new Map(), sale: new Map() },
      ).theyHaveIWant.map((match) => match.myListIds);

    test("their have list is answered by every want list of mine holding it", () => {
      expect(theyHave(false)).toEqual([[3, 4]]);
    });

    test("their sale list is answered only by my want lists open to buying", () => {
      expect(theyHave(true)).toEqual([[4]]);
    });

    test("their want list that swaps only is answered by my have lists, not my sale lists", () => {
      const mine = {
        all: new Map([["x", { verdict: "ok" as const, listIds: [1, 2] }]]),
        trade: new Map([["x", { verdict: "ok" as const, listIds: [1] }]]),
        sale: new Map([["x", { verdict: "ok" as const, listIds: [2] }]]),
      };
      const answers = (matchSale: boolean) =>
        recount(
          {
            userId: "P",
            listUpdatedAt: { 8: RECENT },
            theyHave: [],
            theyWant: [{ listId: 8, slug: "x", matchSale, matchHave: true }],
          },
          new Set(["0xp"]),
          holdings,
          new Map(),
          mine,
        ).iHaveTheyWant.map((match) => match.myListIds);
      expect(answers(false)).toEqual([[1]]);
      expect(answers(true)).toEqual([[1, 2]]);
    });
  });

  describe("Buying only", () => {
    const buyingOnly = { matchSale: true, matchHave: false };
    const both = { matchSale: true, matchHave: true };

    const theyHave = (entries: { listId: number; sale: boolean; objektId: string }[]) =>
      recount(
        {
          userId: "P",
          listUpdatedAt: { 6: RECENT, 7: RECENT },
          theyHave: entries.map((entry) => ({ ...entry, slug: "x" })),
          theyWant: [],
        },
        new Set(["0xp"]),
        holdings,
        new Map([["x", [{ listId: 3, ...buyingOnly }]]]),
        { all: new Map(), trade: new Map(), sale: new Map() },
      ).theyHaveIWant;

    test("a Buying only want of mine is not answered by a partner have entry", () => {
      expect(theyHave([{ listId: 6, sale: false, objektId: "kept" }])).toEqual([]);
    });

    test("a Buying only want of mine is answered by a partner sale entry", () => {
      expect(theyHave([{ listId: 7, sale: true, objektId: "kept" }])).toEqual([
        {
          slug: "x",
          myListIds: [3],
          partnerListIds: [7],
          trade: false,
          swapMyListIds: [],
          swapPartnerListIds: [],
        },
      ]);
    });

    test("a slug on both a have and a sale entry counts through the sale entry only", () => {
      expect(
        theyHave([
          { listId: 6, sale: false, objektId: "kept" },
          { listId: 7, sale: true, objektId: "kept" },
        ]),
      ).toEqual([
        {
          slug: "x",
          myListIds: [3],
          partnerListIds: [7],
          trade: false,
          swapMyListIds: [],
          swapPartnerListIds: [],
        },
      ]);
    });

    test("a Buying only want beside a swaps want on a slug is credited per entry kind", () => {
      const result = recount(
        {
          userId: "P",
          listUpdatedAt: { 6: RECENT, 7: RECENT },
          theyHave: [
            { listId: 6, slug: "x", objektId: "sold", sale: false },
            { listId: 7, slug: "x", objektId: "kept", sale: true },
          ],
          theyWant: [],
        },
        new Set(["0xp"]),
        holdings,
        new Map([
          [
            "x",
            [
              { listId: 3, matchSale: false, matchHave: true },
              { listId: 4, ...buyingOnly },
            ],
          ],
        ]),
        { all: new Map(), trade: new Map(), sale: new Map() },
      );
      expect(result.theyHaveIWant).toEqual([
        {
          slug: "x",
          myListIds: [4],
          partnerListIds: [7],
          trade: false,
          swapMyListIds: [],
          swapPartnerListIds: [],
        },
      ]);
    });

    test("a slug whose sale entry is no longer owned is dropped when my only want is Buying only", () => {
      const result = recount(
        {
          userId: "P",
          listUpdatedAt: { 6: RECENT, 7: RECENT },
          theyHave: [
            { listId: 6, slug: "x", objektId: "kept", sale: false },
            { listId: 7, slug: "x", objektId: "sold", sale: true },
          ],
          theyWant: [],
        },
        new Set(["0xp"]),
        holdings,
        new Map([["x", [{ listId: 3, ...buyingOnly }]]]),
        { all: new Map(), trade: new Map(), sale: new Map() },
      );
      expect(result.theyHaveIWant).toEqual([]);
      expect(result.dropped).toEqual([
        { slug: "x", direction: "theyHaveIWant", reason: "not_owned" },
      ]);
    });

    describe("a partner's Buying only want", () => {
      const mine = {
        all: new Map([["x", { verdict: "ok" as const, listIds: [1, 2] }]]),
        trade: new Map([["x", { verdict: "ok" as const, listIds: [1] }]]),
        sale: new Map([["x", { verdict: "ok" as const, listIds: [2] }]]),
      };
      const answers = (haves: MyHaves, want: { matchSale: boolean; matchHave: boolean }) =>
        recount(
          {
            userId: "P",
            listUpdatedAt: { 8: RECENT },
            theyHave: [],
            theyWant: [{ listId: 8, slug: "x", ...want }],
          },
          new Set(["0xp"]),
          holdings,
          new Map(),
          haves,
        ).iHaveTheyWant;

      test("is answered only by my sale list", () => {
        expect(answers(mine, buyingOnly)).toEqual([
          {
            slug: "x",
            myListIds: [2],
            partnerListIds: [8],
            trade: false,
            swapMyListIds: [],
            swapPartnerListIds: [],
          },
        ]);
        expect(answers(mine, both)).toEqual([
          {
            slug: "x",
            myListIds: [1, 2],
            partnerListIds: [8],
            trade: true,
            swapMyListIds: [1],
            swapPartnerListIds: [8],
          },
        ]);
      });

      test("is not answered by my have list alone", () => {
        expect(answers({ ...mine, sale: new Map() }, buyingOnly)).toEqual([]);
      });
    });
  });

  describe("trade flag", () => {
    const tradeOf = (theyHave: { listId: number; objektId: string; sale: boolean }[]) =>
      recount(
        {
          userId: "P",
          listUpdatedAt: { 1: RECENT, 2: RECENT },
          theyHave: theyHave.map((entry) => ({ ...entry, slug: "x" })),
          theyWant: [],
        },
        new Set(["0xp"]),
        holdings,
        new Map([["x", [{ listId: 9, matchSale: true, matchHave: true }]]]),
        { all: new Map(), trade: new Map(), sale: new Map() },
      ).theyHaveIWant.map((match) => match.trade);

    test("a have-list match is trade, a sale-only match isn't", () => {
      expect(tradeOf([{ listId: 1, objektId: "kept", sale: false }])).toEqual([true]);
      expect(tradeOf([{ listId: 2, objektId: "kept", sale: true }])).toEqual([false]);
    });

    test("a collection on an owned have entry and a sale entry is trade", () => {
      expect(
        tradeOf([
          { listId: 1, objektId: "kept", sale: false },
          { listId: 2, objektId: "kept", sale: true },
        ]),
      ).toEqual([true]);
    });

    test("a have entry no longer owned leaves the sale entry to count alone, not as trade", () => {
      expect(
        tradeOf([
          { listId: 1, objektId: "sold", sale: false },
          { listId: 2, objektId: "kept", sale: true },
        ]),
      ).toEqual([false]);
    });

    test("my have list answering their want is trade, my sale list alone isn't", () => {
      const answer = (trade: boolean) =>
        recount(
          {
            userId: "P",
            listUpdatedAt: { 8: RECENT },
            theyHave: [],
            theyWant: [{ listId: 8, slug: "x", matchSale: true, matchHave: true }],
          },
          new Set(["0xp"]),
          holdings,
          new Map(),
          {
            all: new Map([["x", { verdict: "ok" as const, listIds: [2] }]]),
            trade: trade ? new Map([["x", { verdict: "ok" as const, listIds: [1] }]]) : new Map(),
            sale: new Map([["x", { verdict: "ok" as const, listIds: [2] }]]),
          },
        ).iHaveTheyWant.map((match) => match.trade);
      expect(answer(true)).toEqual([true]);
      expect(answer(false)).toEqual([false]);
    });
  });

  test("idle is judged on the lists still contributing a match", () => {
    const result = recount(
      {
        userId: "P",
        listUpdatedAt: { 1: IDLE, 2: RECENT },
        theyHave: [
          { listId: 1, slug: "a", objektId: "kept", sale: false },
          { listId: 2, slug: "b", objektId: "sold", sale: false },
        ],
        theyWant: [],
      },
      new Set(["0xp"]),
      holdings,
      new Map([
        ["a", [{ listId: 9, matchSale: true, matchHave: true }]],
        ["b", [{ listId: 9, matchSale: true, matchHave: true }]],
      ]),
      { all: new Map(), trade: new Map(), sale: new Map() },
    );
    expect(result.updatedAt).toBe(IDLE);
    expect(rankPartners([result], "all", NOW)[0]!.idle).toBe(true);
  });
});

describe("toPartnerIdentity", () => {
  const flags = { isDefault: false };
  const rin = { address: "0xRIN", nickname: "rinrin", ...flags };
  const alt = { address: "0xalt", nickname: "rin2", ...flags };

  test("bound nickname", () => {
    expect(
      toPartnerIdentity("rin.account", [{ profileAddress: "0xrin", matches: 3 }], [rin]),
    ).toEqual({ name: "rinrin", address: "0xrin", nickname: "rinrin", also: [] });
  });

  test("a bound profile with no Cosmo ID is named by its shortened address", () => {
    const address = "0x9ca6eb130d3aa5150e2f2fee61fd140e14cd8b0d";
    for (const nickname of [null, address]) {
      expect(
        toPartnerIdentity(
          "tester",
          [{ profileAddress: address, matches: 2 }],
          [{ address, nickname, ...flags }],
        ),
      ).toEqual({ name: "0x9ca6…8b0d", address, nickname: null, also: [] });
    }
  });

  test("no bound address names the only profile", () => {
    expect(toPartnerIdentity("rin.account", [{ profileAddress: null, matches: 3 }], [rin])).toEqual(
      { name: "rinrin", address: "0xrin", nickname: "rinrin", also: [] },
    );
  });

  test("no bound address names the default profile", () => {
    expect(
      toPartnerIdentity(
        "rin.account",
        [{ profileAddress: null, matches: 3 }],
        [rin, { ...alt, isDefault: true }],
      ),
    ).toEqual({ name: "rin2", address: "0xalt", nickname: "rin2", also: [] });
  });

  test("no bound address and no flag names the first linked profile", () => {
    expect(
      toPartnerIdentity("rin.account", [{ profileAddress: null, matches: 3 }], [alt, rin]),
    ).toEqual({ name: "rin2", address: "0xalt", nickname: "rin2", also: [] });
  });

  test("a list on an address the account does not hold is named as on none", () => {
    const lost = { profileAddress: "0xkaede", matches: 3 };
    expect(toPartnerIdentity("rin.account", [lost], [])).toEqual({
      name: "rin.account",
      address: null,
      nickname: null,
      also: [],
    });
    expect(toPartnerIdentity("rin.account", [lost], [rin]).name).toBe("rinrin");
    expect(
      toPartnerIdentity("rin.account", [{ profileAddress: "0xrin", matches: 4 }, lost], [rin]).also,
    ).toEqual([]);
  });

  test("no profile at all names the account", () => {
    expect(toPartnerIdentity("rin.account", [{ profileAddress: null, matches: 3 }], [])).toEqual({
      name: "rin.account",
      address: null,
      nickname: null,
      also: [],
    });
  });

  test("two bound addresses name the best match and list the other", () => {
    expect(
      toPartnerIdentity(
        "rin.account",
        [
          { profileAddress: "0xalt", matches: 1 },
          { profileAddress: "0xrin", matches: 3 },
          { profileAddress: null, matches: 2 },
        ],
        [rin, alt],
      ),
    ).toEqual({
      name: "rinrin",
      address: "0xrin",
      nickname: "rinrin",
      also: [{ address: "0xalt", nickname: "rin2" }],
    });
  });
});

describe("matchSides", () => {
  const lists: MyList[] = [
    { id: 1, listType: "have", linkedListId: 3 },
    { id: 2, listType: "have", linkedListId: null },
    { id: 3, listType: "want", linkedListId: 1 },
    { id: 4, listType: "general", linkedListId: null },
  ];

  test("no list uses every have and want list", () => {
    expect(matchSides(lists, null, "all")).toEqual({
      listId: null,
      haveListIds: [1, 2],
      wantListIds: [3],
    });
  });

  test("a foreign or non-trade list is ignored", () => {
    expect(matchSides(lists, 99, "all").listId).toBeNull();
    expect(matchSides(lists, 4, "all")).toEqual({
      listId: null,
      haveListIds: [1, 2],
      wantListIds: [3],
    });
  });

  test("a named list compares with the list it links to, from either end", () => {
    expect(matchSides(lists, 1, "all")).toEqual({ listId: 1, haveListIds: [1], wantListIds: [3] });
    expect(matchSides(lists, 3, "all")).toEqual({ listId: 3, haveListIds: [1], wantListIds: [3] });
  });

  test("a named list with no link compares one way", () => {
    expect(matchSides(lists, 2, "all")).toEqual({ listId: 2, haveListIds: [2], wantListIds: [] });
  });

  test("a link to a list not on Trade counts as none", () => {
    const unbound: MyList[] = [{ id: 3, listType: "want", linkedListId: 1 }];
    expect(matchSides(unbound, 3, "all")).toEqual({ listId: 3, haveListIds: [], wantListIds: [3] });
  });

  test("a sale list counts on the have side, and compares one way when named", () => {
    const withSale: MyList[] = [...lists, { id: 5, listType: "sale", linkedListId: null }];
    expect(matchSides(withSale, null, "all").haveListIds).toEqual([1, 2, 5]);
    expect(matchSides(withSale, 5, "all")).toEqual({
      listId: 5,
      haveListIds: [5],
      wantListIds: [],
    });
  });

  test("a one-way view compares only its own direction", () => {
    expect(matchSides(lists, null, "they_want")).toEqual({
      listId: null,
      haveListIds: [1, 2],
      wantListIds: [],
    });
    expect(matchSides(lists, 1, "they_have")).toEqual({
      listId: 1,
      haveListIds: [],
      wantListIds: [3],
    });
  });

  test("a linked have list, mutual", () => {
    const sides = matchSides(lists, 1, "mutual");
    expect(sides).toEqual({ listId: 1, haveListIds: [1], wantListIds: [3] });

    const myHaveEntries = [
      { listId: 1, slug: "on-spares", objektId: null },
      { listId: 2, slug: "on-dupes", objektId: null },
    ].filter((entry) => sides.haveListIds.includes(entry.listId));
    const holdings: Holdings = {
      objekts: new Map([["t1", { owner: "0xp", transferable: true }]]),
      copies: new Map([
        [copyKey("0xme", "on-spares"), true],
        [copyKey("0xme", "on-dupes"), true],
      ]),
    };
    const myHaves = new Map(
      [...groupBySlug(myHaveEntries)].map(([slug, entries]) => [
        slug,
        { verdict: entryVerdict(entries[0]!, new Set(["0xme"]), holdings), listIds: [1] },
      ]),
    );

    const result = recount(
      {
        userId: "P",
        listUpdatedAt: { 7: RECENT, 8: RECENT },
        theyHave: [{ listId: 7, slug: "binary", objektId: "t1", sale: false }],
        theyWant: [
          { listId: 8, slug: "on-spares", matchSale: true, matchHave: true },
          { listId: 8, slug: "on-dupes", matchSale: true, matchHave: true },
        ],
        postOf: { 7: 7, 8: 7 },
      },
      new Set(["0xp"]),
      holdings,
      new Map([["binary", [{ listId: 3, matchSale: true, matchHave: true }]]]),
      { all: myHaves, trade: myHaves, sale: new Map() },
      { 1: 1, 3: 1 },
    );

    expect(result.iHaveTheyWant.map((m) => m.slug)).toEqual(["on-spares"]);
    expect(result.theyHaveIWant.map((m) => m.myListIds)).toEqual([[3]]);
    expect(rankPartners([result], "mutual", NOW)).toHaveLength(1);
  });
});

describe("mutualOrder", () => {
  const person = (userId: string, theyHave: number, youHave: number, updatedAt = RECENT) => ({
    userId,
    updatedAt,
    counts: {
      theyHave,
      youHave,
      swap: Math.min(theyHave, youHave),
      swapTheyHave: theyHave,
      swapPair: null,
    },
  });

  test("mutual, then sum, then last change, then id, with no idle tier", () => {
    const ordered = mutualOrder([
      person("z", 2, 2),
      person("idle", 3, 3, IDLE),
      person("a", 2, 2),
      person("sum", 2, 5),
      person("new", 2, 2, "2026-10-05T12:00:00Z"),
    ]);
    expect(order(ordered)).toEqual(["idle", "sum", "new", "a", "z"]);
  });
});

describe("mutualPeople", () => {
  const person = (userId: string, theyHave: number, youHave: number, updatedAt = RECENT) => ({
    userId,
    updatedAt,
    counts: {
      theyHave,
      youHave,
      swap: Math.min(theyHave, youHave),
      swapTheyHave: theyHave,
      swapPair: null,
    },
  });

  test("keeps every mutual person past the 50 cap, in Mutual order", () => {
    const many = Array.from({ length: PARTNER_LIMIT + 10 }, (_, i) => person(`p${i}`, 1, 1));
    const people = mutualPeople([person("top", 3, 3), ...many]);
    expect(people).toHaveLength(PARTNER_LIMIT + 11);
    expect(people[0]!.userId).toBe("top");
  });

  test("an idle person takes no place from an active one", () => {
    const people = mutualPeople([person("active", 1, 1), person("idle", 4, 4, IDLE)]);
    expect(order(people)).toEqual(["idle", "active"]);
  });

  test("a sale-only person both ways is one way, not mutual", () => {
    const sale = toRanked(partner("sale", 3, 2, RECENT, false));
    expect(mutualPeople([sale])).toEqual([]);
    expect(order(oneWayPeople([sale]))).toEqual(["sale"]);
  });

  test("drops anyone who is not mutual", () => {
    expect(order(mutualPeople([person("one-way", 5, 0), person("both", 1, 1)]))).toEqual(["both"]);
  });

  test("the One way ranking keeps every mutual person", () => {
    const everyone = [
      person("lots", 9, 0),
      person("low", 1, 6),
      person("none", 0, 0),
      person("high", 3, 3),
    ];
    expect(order(mutualPeople(oneWayPeople(everyone)))).toEqual(["high", "low"]);
  });
});

describe("oneWayPeople", () => {
  const person = (userId: string, theyHave: number, youHave: number, updatedAt = RECENT) => ({
    userId,
    updatedAt,
    counts: {
      theyHave,
      youHave,
      swap: Math.min(theyHave, youHave),
      swapTheyHave: theyHave,
      swapPair: null,
    },
  });

  test("most matches first, whichever way they run", () => {
    const people = oneWayPeople([person("one", 1, 0), person("seven", 7, 0), person("both", 2, 3)]);
    expect(order(people)).toEqual(["seven", "both", "one"]);
  });

  test("a mutual person ranks by the sum, not the mutual score", () => {
    expect(order(oneWayPeople([person("mutual", 2, 2), person("lots", 6, 0)]))).toEqual([
      "lots",
      "mutual",
    ]);
  });

  test("ties fall to the most recent change, then the id", () => {
    const people = oneWayPeople([
      person("b", 2, 0),
      person("old", 2, 0, "2026-09-20T00:00:00Z"),
      person("a", 2, 0),
    ]);
    expect(order(people)).toEqual(["a", "b", "old"]);
  });

  test("drops anyone with no match, and keeps an idle person in place", () => {
    const people = oneWayPeople([person("none", 0, 0), person("idle", 3, 0, IDLE)]);
    expect(order(people)).toEqual(["idle"]);
  });

  test("keeps everyone past the 50 cap", () => {
    const many = Array.from({ length: PARTNER_LIMIT + 10 }, (_, i) => person(`p${i}`, 1, 0));
    expect(oneWayPeople(many)).toHaveLength(PARTNER_LIMIT + 10);
  });
});

describe("recount: a sale list that takes swaps", () => {
  const holdings: Holdings = {
    objekts: new Map([["kept", { owner: "0xp", transferable: true }]]),
    copies: new Map(),
  };
  const theyHave = (want: { matchSale: boolean; matchHave: boolean }) =>
    recount(
      {
        userId: "P",
        listUpdatedAt: { 7: RECENT },
        theyHave: [
          { listId: 7, slug: "x", objektId: "kept", sale: want.matchSale, swap: want.matchHave },
        ],
        theyWant: [],
      },
      new Set(["0xp"]),
      holdings,
      new Map([["x", [{ listId: 3, ...want }]]]),
      { all: new Map(), trade: new Map(), sale: new Map() },
    ).theyHaveIWant;

  test("answers a swaps-only want as a swap", () => {
    expect(theyHave({ matchSale: false, matchHave: true })).toEqual([
      {
        slug: "x",
        myListIds: [3],
        partnerListIds: [7],
        trade: true,
        swapMyListIds: [3],
        swapPartnerListIds: [7],
      },
    ]);
  });

  test("answers a swaps-or-buying want as both a swap and a sale", () => {
    expect(theyHave({ matchSale: true, matchHave: true })).toEqual([
      {
        slug: "x",
        myListIds: [3],
        partnerListIds: [7],
        trade: true,
        swapMyListIds: [3],
        swapPartnerListIds: [7],
      },
    ]);
  });
});

describe("recount: the lists a swap runs through", () => {
  const holdings: Holdings = {
    objekts: new Map([["kept", { owner: "0xp", transferable: true }]]),
    copies: new Map(),
  };
  const both = { matchSale: true, matchHave: true };

  test("their have and Sell only sale lists on one collection: only the have list swaps", () => {
    const [match] = recount(
      {
        userId: "P",
        listUpdatedAt: { 6: RECENT, 7: RECENT },
        theyHave: [
          { listId: 6, slug: "x", objektId: "kept", sale: false, swap: true },
          { listId: 7, slug: "x", objektId: "kept", sale: true, swap: false },
        ],
        theyWant: [],
      },
      new Set(["0xp"]),
      holdings,
      new Map([
        [
          "x",
          [
            { listId: 3, ...both },
            { listId: 4, matchSale: true, matchHave: false },
          ],
        ],
      ]),
      { all: new Map(), trade: new Map(), sale: new Map() },
    ).theyHaveIWant;
    expect(match).toMatchObject({
      myListIds: [3, 4],
      partnerListIds: [6, 7],
      swapMyListIds: [3],
      swapPartnerListIds: [6],
    });
  });

  test("their Sell or swap list is on the swap side", () => {
    const [match] = recount(
      {
        userId: "P",
        listUpdatedAt: { 7: RECENT },
        theyHave: [{ listId: 7, slug: "x", objektId: "kept", sale: true, swap: true }],
        theyWant: [],
      },
      new Set(["0xp"]),
      holdings,
      new Map([["x", [{ listId: 3, ...both }]]]),
      { all: new Map(), trade: new Map(), sale: new Map() },
    ).theyHaveIWant;
    expect(match).toMatchObject({ trade: true, swapMyListIds: [3], swapPartnerListIds: [7] });
  });

  test("my have and sale lists answering a want open to both: only the have list swaps", () => {
    const [match] = recount(
      {
        userId: "P",
        listUpdatedAt: { 8: RECENT, 9: RECENT },
        theyHave: [],
        theyWant: [
          { listId: 8, slug: "x", ...both },
          { listId: 9, slug: "x", matchSale: true, matchHave: false },
        ],
      },
      new Set(["0xp"]),
      holdings,
      new Map(),
      {
        all: new Map([["x", { verdict: "ok" as const, listIds: [1, 2] }]]),
        trade: new Map([["x", { verdict: "ok" as const, listIds: [1] }]]),
        sale: new Map([["x", { verdict: "ok" as const, listIds: [2] }]]),
      },
    ).iHaveTheyWant;
    expect(match).toMatchObject({
      myListIds: [1, 2],
      partnerListIds: [8, 9],
      swapMyListIds: [1],
      swapPartnerListIds: [8],
    });
  });

  test("carries both sides' posts", () => {
    const result = recount(
      { userId: "P", listUpdatedAt: {}, theyHave: [], theyWant: [], postOf: { 7: 7, 8: 7 } },
      new Set(["0xp"]),
      holdings,
      new Map(),
      { all: new Map(), trade: new Map(), sale: new Map() },
      { 1: 1, 3: 1 },
    );
    expect(result.posts).toEqual({
      mine: { 1: [1], 3: [1] },
      theirs: { 7: [7], 8: [7] },
      leads: { 1: 1, 7: 7 },
    });
  });
});

describe("viewerPostOf", () => {
  const row = (over: Partial<PostRow> & Pick<PostRow, "id" | "leadListId">): PostRow => ({
    wantListId: null,
    leadOnTrade: true,
    wantOnTrade: true,
    leadBumpedAt: null,
    wantBumpedAt: null,
    matchHave: true,
    matchSale: true,
    takesSwaps: false,
    ...over,
  });
  const list = (id: number, listType: MyList["listType"], takesSwaps = false) => ({
    id,
    listType,
    linkedListId: null,
    takesSwaps,
    matchHave: true,
    matchSale: true,
  });

  test("keys both halves of a pair row to the row, on Trade or off", () => {
    const lists = [
      list(1, "have"),
      list(2, "have"),
      list(3, "want"),
      list(5, "sale"),
      list(6, "want"),
      list(7, "want"),
    ];
    const rows = [
      row({ id: 100, leadListId: 1, wantListId: 3 }),
      row({ id: 101, leadListId: 2 }),
      row({
        id: 102,
        leadListId: 5,
        wantListId: 6,
        takesSwaps: true,
        leadOnTrade: false,
        wantOnTrade: false,
      }),
      row({ id: 103, leadListId: 7 }),
    ];
    expect(viewerPostOf(lists, rows)).toEqual({
      postOf: { 1: [100], 3: [100] },
      postLeads: { 100: 1 },
    });
    expect(
      viewerPostOf([...lists.slice(0, 3), list(5, "sale", true), list(6, "want")], rows),
    ).toEqual({
      postOf: { 1: [100], 3: [100], 5: [102], 6: [102] },
      postLeads: { 100: 1, 102: 5 },
    });
  });

  test("a sale list on Trade swaps by its row, whatever the list's own", () => {
    const rows = [row({ id: 102, leadListId: 5, wantListId: 6, takesSwaps: true })];
    expect(viewerPostOf([list(5, "sale", false), list(6, "want")], rows).postOf).toEqual({
      5: [102],
      6: [102],
    });
    const sellOnly = [row({ id: 102, leadListId: 5, wantListId: 6, takesSwaps: false })];
    expect(viewerPostOf([list(5, "sale", true), list(6, "want")], sellOnly).postOf).toEqual({});
  });

  test("an off pair whose row's takes_swaps lags the list follows the list", () => {
    const rows = [
      row({ id: 102, leadListId: 5, wantListId: 6, takesSwaps: false, leadOnTrade: false }),
    ];
    expect(viewerPostOf([list(5, "sale", true), list(6, "want")], rows).postOf).toEqual({
      5: [102],
      6: [102],
    });
  });

  test("a list in two pair rows keys to both", () => {
    const rows = [
      row({ id: 100, leadListId: 1, wantListId: 3 }),
      row({ id: 104, leadListId: 1, wantListId: 4 }),
    ];
    expect(viewerPostOf([list(1, "have"), list(3, "want"), list(4, "want")], rows)).toEqual({
      postOf: { 1: [100, 104], 3: [100], 4: [104] },
      postLeads: { 100: 1, 104: 1 },
    });
  });

  test("a row whose other list does not take part keys to nothing", () => {
    expect(
      viewerPostOf([list(3, "want")], [row({ id: 100, leadListId: 1, wantListId: 3 })]),
    ).toEqual({ postOf: {}, postLeads: {} });
  });
});

describe("copyPairsOf", () => {
  test("asks for each any-copy entry at each of its addresses, once, and skips specific ones", () => {
    const pairs = copyPairsOf([
      { slug: "a", objektId: null, addresses: ["0x1", "0x2"] },
      { slug: "a", objektId: null, addresses: ["0x1"] },
      { slug: "b", objektId: "123", addresses: ["0x1"] },
    ]);
    expect(pairs).toEqual([
      { owner: "0x1", slug: "a" },
      { owner: "0x2", slug: "a" },
    ]);
  });

  test("covers every copy entryVerdict reads", () => {
    const entries: OwnedEntry[] = [
      { listId: 1, slug: "a", objektId: null },
      { listId: 2, slug: "b", objektId: null },
      { listId: 2, slug: "c", objektId: "9" },
    ];
    const addresses = new Set(["0x1", "0x2"]);
    const read: string[] = [];
    const copies = new Map<string, boolean>();
    const recording = {
      objekts: new Map(),
      copies: {
        get: (key: string) => {
          read.push(key);
          return copies.get(key);
        },
      } as unknown as ReadonlyMap<string, boolean>,
    };
    for (const entry of entries) entryVerdict(entry, addresses, recording);
    const asked = new Set(
      copyPairsOf(
        entries.map((entry) => ({ slug: entry.slug, objektId: entry.objektId, addresses })),
      ).map((pair) => copyKey(pair.owner, pair.slug)),
    );
    expect(read.length).toBeGreaterThan(0);
    for (const key of read) expect(asked.has(key)).toBe(true);
  });
});

describe("startsFromCollections", () => {
  test.each([
    [0, 0, true],
    [999, 0, true],
    [600, 400, true],
    [600, 401, false],
    [0, 1001, false],
  ])("%i wanted and %i to trade: %p", (want, have, starts) => {
    expect(startsFromCollections({ want: slugs("w", want), have: slugs("h", have) })).toBe(starts);
  });
});

describe("keyMatchedLists", () => {
  test("keeps the matched lists' post keys and those keys' leads", () => {
    expect(
      keyMatchedLists({ 7: [100], 8: [100], 9: [101], 10: [101] }, { 100: 7, 101: 9 }, [
        "7",
        "8",
        "3",
      ]),
    ).toEqual({ postOf: { 7: [100], 8: [100] }, postLeads: { 100: 7 } });
  });

  test("a list in two rows keeps both, and nothing matched keeps nothing", () => {
    expect(keyMatchedLists({ 7: [100, 102] }, { 100: 7, 102: 7 }, ["7"])).toEqual({
      postOf: { 7: [100, 102] },
      postLeads: { 100: 7, 102: 7 },
    });
    expect(keyMatchedLists({ 7: [100] }, { 100: 7 }, [])).toEqual({ postOf: {}, postLeads: {} });
  });
});

describe("toCandidate", () => {
  const list = (matchHave: boolean, matchSale: boolean) => ({
    updatedAt: "2026-12-01T10:00:00.123456+00:00",
    matchHave,
    matchSale,
  });
  const row = {
    user_id: "u1",
    lists: { 7: list(true, true), 8: list(true, false), 9: list(false, true) },
    post_of: { 7: [100], 8: [100], 9: [101] },
    post_leads: { 100: 7, 101: 9 },
    have_slugs: ["a", "b"],
    have_lists: [7, 7],
    have_objekts: ["1", null],
    have_swap: [true, false],
    have_sale: [false, true],
    want_slugs: ["c", "c", "d"],
    want_lists: [8, 8, 8],
  };

  test("puts the columns back together, a slug wanted twice by one list once", () => {
    expect(toCandidate(row)).toEqual({
      userId: "u1",
      listUpdatedAt: { 7: "2026-12-01T10:00:00.123Z", 8: "2026-12-01T10:00:00.123Z" },
      postOf: { 7: [100], 8: [100] },
      postLeads: { 100: 7 },
      theyHave: [
        { listId: 7, slug: "a", objektId: "1", swap: true, sale: false },
        { listId: 7, slug: "b", objektId: null, swap: false, sale: true },
      ],
      theyWant: [
        { slug: "c", listId: 8, matchHave: true, matchSale: false },
        { slug: "d", listId: 8, matchHave: true, matchSale: false },
      ],
    });
  });

  test("a slug two lists want stays twice", () => {
    const { theyWant } = toCandidate({ ...row, want_slugs: ["c", "c"], want_lists: [8, 9] });
    expect(theyWant.map((want) => want.listId)).toEqual([8, 9]);
  });

  test("a side with no match is empty", () => {
    const none = {
      have_slugs: null,
      have_lists: null,
      have_objekts: null,
      have_swap: null,
      have_sale: null,
    };
    const found = toCandidate({ ...row, ...none });
    expect(found.theyHave).toEqual([]);
    expect(found.listUpdatedAt).toEqual({ 8: "2026-12-01T10:00:00.123Z" });
  });
});

describe("recount by version", () => {
  const JIWOO = "binary01-jiwoo-107z";
  const ORIGINAL = `${JIWOO}#original`;
  const REPRINT = `${JIWOO}#reprint`;
  const MINTED = 1_000;
  const OPEN = { matchSale: true, matchHave: true };
  const theirs = new Set(["0xrin"]);

  const holdingsOf = (owner: string, undecided: string[] = []) => {
    const objekts = ["12", "1270", "new"].map((id): [string, HeldObjekt] => [
      id,
      { owner, transferable: true, mintedAt: undecided.includes(id) ? MINTED + 1 : MINTED },
    ]);
    const held: Holdings = {
      objekts: new Map(objekts),
      copies: new Map([[copyKey(owner, JIWOO), true]]),
    };
    return withVersions(held, ["12", "1270", "new"], new Set(["1270"]), MINTED + 1);
  };

  const copy = (objektId: string | null, listId = 7) => ({ listId, slug: JIWOO, objektId });

  const iWant = (
    wants: Record<string, number[]>,
    copies: ReturnType<typeof copy>[],
    holdings = holdingsOf("0xrin", ["new"]),
  ) =>
    recount(
      {
        userId: "P",
        listUpdatedAt: { 7: RECENT },
        theyHave: copies.map((entry) => ({ ...entry, sale: false, swap: true })),
        theyWant: [],
      },
      theirs,
      holdings,
      new Map(
        Object.entries(wants).map(([key, ids]) => [
          key,
          ids.map((listId) => ({ listId, ...OPEN })),
        ]),
      ),
      { all: new Map(), trade: new Map(), sale: new Map() },
    );

  const theyWant = (
    versions: ("original" | "reprint" | null)[],
    copies: ReturnType<typeof copy>[],
  ) => {
    const holdings = holdingsOf("0xme", ["new"]);
    const mine = new Map(
      [...groupByMatchKey(copies, holdings)].map(([key, group]) => [
        key,
        collectionVerdict(group, new Set(["0xme"]), holdings),
      ]),
    );
    return recount(
      {
        userId: "P",
        listUpdatedAt: { 8: RECENT },
        theyHave: [],
        theyWant: versions.map((version) => ({ listId: 8, slug: JIWOO, version, ...OPEN })),
      },
      theirs,
      holdings,
      new Map(),
      { all: mine, trade: mine, sale: new Map() },
    );
  };

  test("the wrong version is neither a match nor a drop, in either direction", () => {
    const get = iWant({ [ORIGINAL]: [3] }, [copy("1270")]);
    expect(get.theyHaveIWant).toEqual([]);
    expect(get.dropped).toEqual([]);

    const give = theyWant(["reprint"], [copy("12")]);
    expect(give.iHaveTheyWant).toEqual([]);
    expect(give.dropped).toEqual([]);
  });

  test("a sold copy of the wrong version is no drop, one of the right version is", () => {
    const sold = holdingsOf("0xelse");
    expect(iWant({ [ORIGINAL]: [3] }, [copy("1270")], sold).dropped).toEqual([]);
    expect(iWant({ [ORIGINAL]: [3] }, [copy("12")], sold).dropped).toEqual([
      { slug: JIWOO, direction: "theyHaveIWant", reason: "not_owned" },
    ]);
  });

  test("both versions wanted and had are one match", () => {
    const get = iWant({ [ORIGINAL]: [3], [REPRINT]: [3] }, [copy("12", 7), copy("1270", 9)]);
    expect(get.theyHaveIWant).toEqual([
      {
        slug: JIWOO,
        myListIds: [3],
        partnerListIds: [7, 9],
        trade: true,
        swapMyListIds: [3],
        swapPartnerListIds: [7, 9],
        swapPairs: [
          { mine: [3], theirs: [7] },
          { mine: [3], theirs: [9] },
        ],
        wants: [
          { listId: 3, key: ORIGINAL },
          { listId: 3, key: REPRINT },
        ],
      },
    ]);
    expect(
      theyWant(["original", "reprint"], [copy("12"), copy("1270")]).iHaveTheyWant,
    ).toHaveLength(1);
  });

  test("lists that want different versions don't pair through each other's copies", () => {
    const { theyHaveIWant, posts } = iWant({ [ORIGINAL]: [3], [REPRINT]: [5] }, [
      copy("12", 7),
      copy("1270", 9),
    ]);
    // list 3 wants the original, which their list 7 has; their other post, on list 9, wants `x`
    const x = {
      slug: "x",
      trade: true,
      myListIds: [2],
      swapMyListIds: [2],
      swapPartnerListIds: [10],
    };
    const swaps = (mine: PostOf, theirs: PostOf) =>
      swapScore({
        theyHaveIWant,
        iHaveTheyWant: [x],
        posts: { ...posts, mine, theirs, leads: { 1: 1, 100: 7, 101: 9 } },
      }).swap;
    expect(swaps({ 2: [1], 3: [1] }, { 7: [100], 9: [101], 10: [101] })).toBe(0);
    expect(swaps({ 2: [1], 3: [1] }, { 7: [100], 9: [101], 10: [100] })).toBe(1);
  });

  test("a match through one version names only the lists behind it", () => {
    const [match] = iWant({ [JIWOO]: [4], [REPRINT]: [3] }, [copy("12", 7)]).theyHaveIWant;
    expect(match).toMatchObject({ myListIds: [4], partnerListIds: [7] });
    expect(match?.wants).toBeUndefined();
  });

  test("an undecided copy answers Any and no exact want", () => {
    for (const key of [ORIGINAL, REPRINT]) {
      const result = iWant({ [key]: [3] }, [copy("new")]);
      expect(result.theyHaveIWant).toEqual([]);
      expect(result.dropped).toEqual([]);
    }
    expect(iWant({ [JIWOO]: [3] }, [copy("new")]).theyHaveIWant).toHaveLength(1);
    expect(theyWant(["original"], [copy("new")]).iHaveTheyWant).toEqual([]);
    expect(theyWant([null], [copy("new")]).iHaveTheyWant).toHaveLength(1);
  });

  test("an entry that names no copy answers Any only", () => {
    expect(iWant({ [REPRINT]: [3] }, [copy(null)]).theyHaveIWant).toEqual([]);
    expect(iWant({ [JIWOO]: [3] }, [copy(null)]).theyHaveIWant).toHaveLength(1);
    expect(theyWant(["original"], [copy(null)]).iHaveTheyWant).toEqual([]);
  });

  test("a copy never looked up answers Any only", () => {
    const unread: Holdings = {
      objekts: new Map([["12", { owner: "0xrin", transferable: true, mintedAt: MINTED }]]),
      copies: new Map(),
    };
    expect(iWant({ [ORIGINAL]: [3] }, [copy("12")], unread).theyHaveIWant).toEqual([]);
    expect(iWant({ [JIWOO]: [3] }, [copy("12")], unread).theyHaveIWant).toHaveLength(1);
  });

  test("Can swap goes through the copies on a have list of the wanted version only", () => {
    const holdings = holdingsOf("0xme");
    const judged = (copies: ReturnType<typeof copy>[]) =>
      new Map(
        [...groupByMatchKey(copies, holdings)].map(([key, group]) => [
          key,
          collectionVerdict(group, new Set(["0xme"]), holdings),
        ]),
      );
    const spare = [copy("12", 1)];
    const forSale = [copy("1270", 2)];
    const [match] = recount(
      {
        userId: "P",
        listUpdatedAt: { 8: RECENT },
        theyHave: [],
        theyWant: [{ listId: 8, slug: JIWOO, version: "reprint", ...OPEN }],
      },
      theirs,
      holdings,
      new Map(),
      { all: judged([...spare, ...forSale]), trade: judged(spare), sale: judged(forSale) },
    ).iHaveTheyWant;
    expect(match).toMatchObject({ myListIds: [2], trade: false, swapMyListIds: [] });
    expect(match?.wants).toEqual([{ listId: 8, key: wantKey(JIWOO, "reprint") }]);
  });
});
