import { describe, expect, test } from "bun:test";

import { copyKey, type Holdings } from "@repo/api/lib/trade-rank";
import { type AlertReason } from "@repo/api/schemas/notification";
import { flagsOf, type OpenTo, saleMatchesWant } from "@repo/api/schemas/open-to";

import {
  type Alert,
  type AlertInput,
  type AlertList,
  type AlertPair,
  alertTally,
  listProgress,
  mutualKey,
  mutualQuestions,
  prefKey,
  selectAlerts,
  selectUnhides,
  settledOf,
  waitingOf,
  wholeEntries,
} from "./want-alert-match";

const SELLER = "seller";
const WANTER = "wanter";
const SELLER_ADDR = "0xseller";
const WANTER_ADDR = "0xwanter";
const SLUG = "seoyeon-204z";

const list = (id: number, userId: string, extra: Partial<AlertList> = {}): AlertList => ({
  id,
  userId,
  slug: `list${id}`,
  name: `List ${id}`,
  ownerName: `${userId}-name`,
  swapPair: false,
  ...extra,
});

const SALE = list(1, SELLER);
const WANT = list(2, WANTER);
const listsOf = (...all: AlertList[]) => new Map(all.map((l) => [l.id, l]));
const PAIRED = listsOf(list(1, SELLER, { swapPair: true }), list(2, WANTER, { swapPair: true }));

const POST = 1_000_100;

const forward = (extra: Partial<AlertPair> = {}): AlertPair => ({
  direction: "forward",
  offerListId: SALE.id,
  wantListId: WANT.id,
  slug: SLUG,
  objektId: null,
  postId: POST,
  forSale: false,
  ...extra,
});

const holdings = (
  copies: [string, string, boolean][] = [[SELLER_ADDR, SLUG, true]],
  objekts: [string, string, boolean][] = [],
): Holdings => ({
  copies: new Map(
    copies.map(([owner, slug, transferable]) => [copyKey(owner, slug), transferable]),
  ),
  objekts: new Map(objekts.map(([id, owner, transferable]) => [id, { owner, transferable }])),
});

const input = (extra: Partial<AlertInput> = {}): AlertInput => ({
  pairs: [forward()],
  lists: new Map([SALE, WANT].map((l) => [l.id, l])),
  addresses: new Map([
    [SELLER, new Set([SELLER_ADDR])],
    [WANTER, new Set([WANTER_ADDR])],
  ]),
  holdings: holdings(),
  prefs: new Map(),
  ...extra,
});

const alertsOf = (value: AlertInput) => selectAlerts(value).alerts;

describe("selectAlerts, forward", () => {
  test("a new sale entry alerts the want list's owner", () => {
    expect(alertsOf(input())).toEqual([
      {
        type: "want_match",
        userId: WANTER,
        list: { id: WANT.id, slug: WANT.slug, name: WANT.name },
        key: { wantListId: WANT.id, sourceListId: SALE.id, collectionSlug: SLUG },
        match: { collectionSlug: SLUG, partnerName: "seller-name", sourceListSlug: SALE.slug },
        postId: POST,
      },
    ]);
  });

  test("own lists are skipped", () => {
    const ownWant = list(3, SELLER);
    const result = alertsOf(
      input({
        pairs: [forward({ wantListId: ownWant.id })],
        lists: new Map([SALE, ownWant].map((l) => [l.id, l])),
      }),
    );
    expect(result).toEqual([]);
  });

  test("a collection the seller no longer owns is skipped", () => {
    expect(alertsOf(input({ holdings: holdings([]) }))).toEqual([]);
  });

  test("a sold token entry is skipped", () => {
    const result = alertsOf(
      input({
        pairs: [forward({ objektId: "42" })],
        holdings: holdings([], [["42", "0xsomeoneelse", true]]),
      }),
    );
    expect(result).toEqual([]);
  });

  test("a non-transferable copy is skipped", () => {
    expect(alertsOf(input({ holdings: holdings([[SELLER_ADDR, SLUG, false]]) }))).toEqual([]);
    const token = alertsOf(
      input({
        pairs: [forward({ objektId: "42" })],
        holdings: holdings([], [["42", SELLER_ADDR, false]]),
      }),
    );
    expect(token).toEqual([]);
  });

  test("a wanter who already owns a copy is still alerted, as For you counts the match", () => {
    const result = alertsOf(
      input({
        holdings: holdings([
          [SELLER_ADDR, SLUG, true],
          [WANTER_ADDR, SLUG, true],
        ]),
      }),
    );
    expect(result).toEqual(alertsOf(input()));
  });

  test("want_match off is skipped", () => {
    expect(alertsOf(input({ prefs: new Map([[prefKey(WANTER, "want_match"), false]]) }))).toEqual(
      [],
    );
  });

  test("one alert per key, ok when any of the list's entries is owned", () => {
    const result = alertsOf(
      input({
        pairs: [forward({ objektId: "41" }), forward({ objektId: "42" })],
        holdings: holdings([], [["42", SELLER_ADDR, true]]),
      }),
    );
    expect(result).toHaveLength(1);
  });
});

describe("selectAlerts, reverse", () => {
  const reverse = forward({ direction: "reverse" });

  test("on by default", () => {
    expect(alertsOf(input({ pairs: [reverse] })).map((alert) => alert.type)).toEqual([
      "have_wanted",
    ]);
  });

  test("off when turned off", () => {
    const off = new Map([[prefKey(SELLER, "have_wanted"), false]]);
    expect(alertsOf(input({ pairs: [reverse], prefs: off }))).toEqual([]);
  });

  test("when turned on, the have side's owner is told, grouped on their list", () => {
    const result = alertsOf(
      input({ pairs: [reverse], prefs: new Map([[prefKey(SELLER, "have_wanted"), true]]) }),
    );
    expect(result).toEqual([
      {
        type: "have_wanted",
        userId: SELLER,
        list: { id: SALE.id, slug: SALE.slug, name: SALE.name },
        key: { wantListId: WANT.id, sourceListId: SALE.id, collectionSlug: SLUG },
        match: { collectionSlug: SLUG, partnerName: "wanter-name", sourceListSlug: WANT.slug },
        postId: POST,
      },
    ]);
  });

  test("both directions new in one batch each alert, and one excluded does not hide the other", () => {
    const on = new Map([[prefKey(SELLER, "have_wanted"), true]]);
    const both = alertsOf(input({ pairs: [reverse, forward()], prefs: on }));
    expect(both.map((alert) => alert.type).toSorted()).toEqual(["have_wanted", "want_match"]);

    const off = new Map([[prefKey(SELLER, "have_wanted"), false]]);
    const forwardOnly = alertsOf(input({ pairs: [reverse, forward()], prefs: off }));
    expect(forwardOnly.map((alert) => alert.type)).toEqual(["want_match"]);
  });

  test("the same exclusions apply", () => {
    const on = new Map([[prefKey(SELLER, "have_wanted"), true]]);
    expect(alertsOf(input({ pairs: [reverse], prefs: on, holdings: holdings([]) }))).toEqual([]);
  });

  test("a wanter who already owns a copy still alerts the have side's owner", () => {
    const held = holdings([
      [SELLER_ADDR, SLUG, true],
      [WANTER_ADDR, SLUG, true],
    ]);
    expect(
      alertsOf(input({ pairs: [reverse], holdings: held })).map((alert) => [
        alert.userId,
        alert.type,
      ]),
    ).toEqual([[SELLER, "have_wanted"]]);
  });
});

describe("selectAlerts, unowned", () => {
  const reverse = forward({ direction: "reverse" });
  const on = new Map([[prefKey(SELLER, "have_wanted"), true]]);

  test("a forward pair the seller cannot trade yet is unowned", () => {
    expect(selectAlerts(input({ holdings: holdings([]) }))).toEqual({
      alerts: [],
      unowned: [forward()],
      notMutual: [],
    });
    expect(
      selectAlerts(input({ holdings: holdings([[SELLER_ADDR, SLUG, false]]) })).unowned,
    ).toEqual([forward()]);
  });

  test("a reverse pair whose have side is not held yet is unowned", () => {
    expect(
      selectAlerts(input({ pairs: [reverse], prefs: on, holdings: holdings([]) })).unowned,
    ).toEqual([reverse]);
  });

  test("an alert or a pref switched off is never unowned", () => {
    expect(selectAlerts(input()).unowned).toEqual([]);
    const off = new Map([[prefKey(SELLER, "have_wanted"), false]]);
    expect(
      selectAlerts(input({ pairs: [reverse], prefs: off, holdings: holdings([]) })).unowned,
    ).toEqual([]);
  });

  test("a wanter's own copy does not stop a pair the seller cannot trade yet from being read again", () => {
    expect(
      selectAlerts(input({ holdings: holdings([[WANTER_ADDR, SLUG, true]]) })).unowned,
    ).toEqual([forward()]);
  });
});

describe("selectAlerts, which matches alert", () => {
  const reasons = (alerts: { match: { reason?: string } }[]) =>
    alerts.map((alert) => alert.match.reason ?? "none");
  const passAll = (value: AlertInput) =>
    new Set(
      mutualQuestions(value).flatMap((ask) =>
        [...ask.partnerIds].map((id) => mutualKey(ask.recipientId, ask.list.id, id)),
      ),
    );

  type Outcome = "for sale" | "can swap test" | "no label";
  const expectOutcome: Record<Outcome, (value: AlertInput) => void> = {
    "for sale": (value) => {
      expect(mutualQuestions(value)).toEqual([]);
      const { alerts, notMutual } = selectAlerts(value);
      expect([reasons(alerts), notMutual]).toEqual([["sale"], []]);
    },
    "can swap test": (value) => {
      expect(mutualQuestions(value)).toHaveLength(1);
      const failed = selectAlerts(value);
      expect([failed.alerts, failed.notMutual]).toEqual([[], value.pairs]);
      const passed = selectAlerts(value, passAll(value));
      expect([reasons(passed.alerts), passed.notMutual]).toEqual([["swap"], []]);
    },
    "no label": (value) => {
      expect(mutualQuestions(value)).toEqual([]);
      const { alerts, notMutual } = selectAlerts(value);
      expect([reasons(alerts), notMutual]).toEqual([["none"], []]);
    },
  };

  const CANNOT_PAIR = "cannot have a pair";
  type Offer = { name: string; listType: "have" | "sale"; takesSwaps: boolean };
  const HAVE: Offer = { name: "a have list", listType: "have", takesSwaps: false };
  const SELL_ONLY: Offer = { name: "Sell only", listType: "sale", takesSwaps: false };
  const SELL_OR_SWAP: Offer = { name: "Sell or swap", listType: "sale", takesSwaps: true };
  const OPEN_TO_NAME: Record<OpenTo, string> = {
    swaps: "open to swaps only",
    both: "open to swaps or buying",
    buying: "buying only",
  };

  type Row = [
    offer: Offer,
    wantOpenTo: OpenTo,
    withPair: Outcome | typeof CANNOT_PAIR,
    withNone: Outcome,
  ];
  const TABLES: Record<AlertPair["direction"], Row[]> = {
    forward: [
      [HAVE, "swaps", "can swap test", "no label"],
      [HAVE, "both", "can swap test", "no label"],
      [SELL_ONLY, "both", "for sale", "for sale"],
      [SELL_ONLY, "buying", CANNOT_PAIR, "for sale"],
      [SELL_OR_SWAP, "swaps", "can swap test", "no label"],
      [SELL_OR_SWAP, "both", "for sale", "for sale"],
      [SELL_OR_SWAP, "buying", CANNOT_PAIR, "for sale"],
    ],
    reverse: [
      [HAVE, "swaps", "can swap test", "no label"],
      [HAVE, "both", "can swap test", "no label"],
      [SELL_ONLY, "both", CANNOT_PAIR, "for sale"],
      [SELL_ONLY, "buying", CANNOT_PAIR, "for sale"],
      [SELL_OR_SWAP, "swaps", "can swap test", "no label"],
      [SELL_OR_SWAP, "both", "for sale", "for sale"],
      [SELL_OR_SWAP, "buying", "for sale", "for sale"],
    ],
  };
  for (const [direction, rows] of Object.entries(TABLES) as [AlertPair["direction"], Row[]][]) {
    for (const [offer, openTo, withPair, withNone] of rows) {
      test(`${direction}, ${offer.name}, want list ${OPEN_TO_NAME[openTo]}`, () => {
        const forSale = saleMatchesWant(offer, flagsOf(openTo));
        for (const [swapPair, outcome] of [
          [true, withPair],
          [false, withNone],
        ] as const) {
          if (outcome === CANNOT_PAIR) continue;
          const value = input({
            pairs: [forward({ direction, forSale })],
            lists:
              direction === "forward"
                ? listsOf(SALE, list(2, WANTER, { swapPair }))
                : listsOf(list(1, SELLER, { swapPair }), WANT),
          });
          expectOutcome[outcome](value);
          expect(selectAlerts(value, passAll(value)).alerts.map((alert) => alert.type)).toEqual([
            direction === "forward" ? "want_match" : "have_wanted",
          ]);
        }
      });
    }
  }

  test("a For sale group is never asked or rechecked, even when the partner is mutual", () => {
    const sale = input({ pairs: [forward({ forSale: true })], lists: PAIRED });
    expect(mutualQuestions(sale)).toEqual([]);
    const mutual = new Set([mutualKey(WANTER, WANT.id, SELLER)]);
    const { alerts, notMutual } = selectAlerts(sale, mutual);
    expect([reasons(alerts), notMutual]).toEqual([["sale"], []]);
  });

  test("a group of two rows is For sale when one row is", () => {
    for (const direction of ["forward", "reverse"] as const) {
      const pairs = [
        forward({ direction, forSale: false }),
        forward({ direction, postId: POST + 1, forSale: true }),
      ];
      expectOutcome["for sale"](input({ pairs, lists: PAIRED }));
    }
  });

  test("an alert carries its group's post, or null for two posts", () => {
    for (const direction of ["forward", "reverse"] as const) {
      const one = alertsOf(input({ pairs: [forward({ direction })] }));
      expect(one.map((alert) => alert.postId)).toEqual([POST]);
      const two = alertsOf(
        input({ pairs: [forward({ direction }), forward({ direction, postId: POST + 1 })] }),
      );
      expect(two.map((alert) => alert.postId)).toEqual([null]);
    }
  });

  test("a paired swap that is not mutual waits, and mutual on another list does not count", () => {
    const swap = input({ lists: PAIRED });
    const other = new Set([mutualKey(WANTER, 4, SELLER)]);
    expect(selectAlerts(swap, other)).toEqual({
      alerts: [],
      unowned: [],
      notMutual: [forward()],
    });
  });

  test("a match that waited on Can swap alerts once, unlabelled, once swapPair is false", () => {
    const waiting = selectAlerts(input({ lists: PAIRED }));
    expect(waiting.notMutual).toEqual([forward()]);
    const again = selectAlerts(input({ pairs: waiting.notMutual }));
    expect([reasons(again.alerts), again.notMutual, again.unowned]).toEqual([["none"], [], []]);
  });

  test("a type turned off sends nothing and asks nothing", () => {
    for (const forSale of [true, false]) {
      const off = input({
        pairs: [forward({ forSale })],
        lists: PAIRED,
        prefs: new Map([[prefKey(WANTER, "want_match"), false]]),
      });
      expect(mutualQuestions(off)).toEqual([]);
      expect(selectAlerts(off)).toEqual({ alerts: [], unowned: [], notMutual: [] });
      const back = input({
        pairs: [forward({ direction: "reverse", forSale })],
        lists: PAIRED,
        prefs: new Map([[prefKey(SELLER, "have_wanted"), false]]),
      });
      expect(mutualQuestions(back)).toEqual([]);
      expect(selectAlerts(back)).toEqual({ alerts: [], unowned: [], notMutual: [] });
    }
  });

  test("an unowned pair is unowned, not waiting on Can swap", () => {
    const one = input({ lists: PAIRED, holdings: holdings([]) });
    expect(mutualQuestions(one)).toEqual([]);
    expect(selectAlerts(one)).toEqual({ alerts: [], unowned: [forward()], notMutual: [] });
  });
});

describe("alertTally", () => {
  const alert = (type: Alert["type"], reason?: AlertReason) => ({
    type,
    match: {
      collectionSlug: SLUG,
      partnerName: "p",
      sourceListSlug: "s",
      ...(reason && { reason }),
    },
  });

  test("counts alerts by type and by reason; one with no reason counts by type only", () => {
    expect(
      alertTally([
        alert("want_match", "sale"),
        alert("want_match", "swap"),
        alert("have_wanted", "sale"),
        alert("have_wanted"),
      ]),
    ).toEqual({
      "alerts want_match": 2,
      "alerts have_wanted": 2,
      "alerts for sale": 2,
      "alerts can swap": 1,
    });
  });

  test("no alerts still names every counter, at 0", () => {
    expect(alertTally([])).toEqual({
      "alerts want_match": 0,
      "alerts have_wanted": 0,
      "alerts for sale": 0,
      "alerts can swap": 0,
    });
  });
});

describe("selectUnhides", () => {
  const hidden = forward({ hidden: true });
  const hiddenReverse = forward({ direction: "reverse", hidden: true });

  test("a new offer entry on a post the wanter hid brings it back for the wanter", () => {
    expect(selectUnhides(input({ pairs: [hidden] }))).toEqual({
      unhides: [{ userId: WANTER, postId: POST }],
      unowned: [],
    });
  });

  test("a new want entry on a post the offer's owner hid brings it back for them", () => {
    expect(selectUnhides(input({ pairs: [hiddenReverse] })).unhides).toEqual([
      { userId: SELLER, postId: POST },
    ]);
  });

  test("a pair from a post that is not hidden unhides nothing", () => {
    expect(selectUnhides(input())).toEqual({ unhides: [], unowned: [] });
  });

  test("alerts switched off, or a swap waiting on Can swap, still bring the post back", () => {
    const off = new Map([[prefKey(WANTER, "want_match"), false]]);
    expect(selectUnhides(input({ pairs: [hidden], prefs: off })).unhides).toHaveLength(1);
    expect(selectAlerts(input({ pairs: [hidden], prefs: off })).alerts).toEqual([]);
    const swap = input({ pairs: [hidden], lists: PAIRED });
    expect(selectAlerts(swap).alerts).toEqual([]);
    expect(selectUnhides(swap).unhides).toHaveLength(1);
  });

  test("an alert goes out with the post it brings back", () => {
    expect(alertsOf(input({ pairs: [hidden] }))).toHaveLength(1);
  });

  test("an offer its owner cannot trade yet waits, and is read again", () => {
    expect(selectUnhides(input({ pairs: [hidden], holdings: holdings([]) }))).toEqual({
      unhides: [],
      unowned: [hidden],
    });
  });

  test("a wanter who already holds a copy still gets the post back, with its alert", () => {
    const held = holdings([
      [SELLER_ADDR, SLUG, true],
      [WANTER_ADDR, SLUG, true],
    ]);
    expect(selectUnhides(input({ pairs: [hidden], holdings: held }))).toEqual({
      unhides: [{ userId: WANTER, postId: POST }],
      unowned: [],
    });
    expect(alertsOf(input({ pairs: [hidden], holdings: held }))).toHaveLength(1);
    expect(selectUnhides(input({ pairs: [hiddenReverse], holdings: held })).unhides).toEqual([
      { userId: SELLER, postId: POST },
    ]);
  });

  test("two lists of one person never unhide anything", () => {
    const own = new Map([SALE, list(WANT.id, SELLER)].map((l) => [l.id, l]));
    expect(selectUnhides(input({ pairs: [hidden], lists: own }))).toEqual({
      unhides: [],
      unowned: [],
    });
  });

  test("with alerts off, an offer not owned yet is still read again", () => {
    const off = new Map([[prefKey(WANTER, "want_match"), false]]);
    const value = input({ pairs: [hidden], prefs: off, holdings: holdings([]) });
    expect(selectAlerts(value).unowned).toEqual([]);
    expect(selectUnhides(value).unowned).toEqual([hidden]);
  });

  test("an unhide names the hidden row only, not another post holding the list", () => {
    const second = forward({ postId: POST + 1 });
    expect(selectUnhides(input({ pairs: [hidden, second] })).unhides).toEqual([
      { userId: WANTER, postId: POST },
    ]);
  });

  test("several entries on one list unhide it once", () => {
    const other = forward({ hidden: true, slug: "nien-205z" });
    const held = holdings([
      [SELLER_ADDR, SLUG, true],
      [SELLER_ADDR, "nien-205z", true],
    ]);
    expect(selectUnhides(input({ pairs: [hidden, other], holdings: held })).unhides).toEqual([
      { userId: WANTER, postId: POST },
    ]);
  });
});

describe("what waits, and what waits no more", () => {
  const entry = (entryId: number, extra: Partial<AlertPair> = {}) => ({
    ...forward(extra),
    entryId,
  });
  type Entry = ReturnType<typeof entry>;
  const off = new Map([[prefKey(WANTER, "want_match"), false]]);
  const run = (extra: Partial<AlertInput<Entry>>, mutual?: ReadonlySet<string>) => {
    const value = { ...input(), ...extra } as AlertInput<Entry>;
    const { alerts, unowned, notMutual } = selectAlerts(value, mutual);
    const { unhides, unowned: forPost } = selectUnhides(value);
    return {
      alerts,
      waiting: waitingOf(value.lists, [...unowned, ...notMutual], forPost),
      settled: settledOf(value, alerts, unhides),
    };
  };
  const row = (entryId: number, forAlert = true) => ({
    entryId,
    listId: WANT.id,
    recipientId: WANTER,
    partnerId: SELLER,
    forAlert,
  });

  test("a match its owner cannot trade yet waits, named by the entry and the recipient's list", () => {
    expect(run({ pairs: [entry(7)], holdings: holdings([]) })).toEqual({
      alerts: [],
      waiting: [row(7)],
      settled: [],
    });
    const reverse = run({ pairs: [entry(7, { direction: "reverse" })], holdings: holdings([]) });
    expect(reverse.waiting).toEqual([
      { entryId: 7, listId: SALE.id, recipientId: SELLER, partnerId: WANTER, forAlert: true },
    ]);
  });

  test("a Can swap match waits whether its test failed or was not made", () => {
    expect(run({ pairs: [entry(7)], lists: PAIRED }).waiting).toEqual([row(7)]);
  });

  test("a match left out because the alert is off does not wait", () => {
    for (const held of [holdings(), holdings([])]) {
      const result = run({ pairs: [entry(7)], lists: PAIRED, prefs: off, holdings: held });
      expect(result).toEqual({ alerts: [], waiting: [], settled: [] });
    }
  });

  test("with the alert off, a hidden post's match waits only to bring the post back", () => {
    const pairs = [entry(7, { hidden: true })];
    expect(run({ pairs, prefs: off, holdings: holdings([]) }).waiting).toEqual([row(7, false)]);
    expect(run({ pairs, holdings: holdings([]) }).waiting).toEqual([row(7)]);
  });

  test("such a match never alerts, even with the alert on, and is done once the post is back", () => {
    const pairs = [entry(7, { hidden: true, forAlert: false })];
    expect(run({ pairs })).toEqual({
      alerts: [],
      waiting: [],
      settled: [{ entryId: 7, listId: WANT.id }],
    });
    expect(mutualQuestions({ ...input({ lists: PAIRED }), pairs })).toEqual([]);
  });

  test("a hidden post that is back leaves a match that waits on Can swap waiting", () => {
    const result = run({ pairs: [entry(7, { hidden: true })], lists: PAIRED });
    expect([result.waiting, result.settled]).toEqual([[row(7)], []]);
  });

  test("waiting on ownership, then on Can swap, is one row; the alert settles it", () => {
    const pairs = [entry(7)];
    const first = run({ pairs, lists: PAIRED, holdings: holdings([]) });
    const then = run({ pairs, lists: PAIRED });
    expect(then.waiting).toEqual(first.waiting);
    const passed = run({ pairs, lists: PAIRED }, new Set([mutualKey(WANTER, WANT.id, SELLER)]));
    expect(passed.alerts).toHaveLength(1);
    expect([passed.waiting, passed.settled]).toEqual([[], [{ entryId: 7, listId: WANT.id }]]);
  });

  test("an alert settles every entry of its collection on that list, and nothing else", () => {
    const pairs = [entry(7), entry(8), entry(9, { slug: "nien-205z" })];
    const result = run({ pairs });
    expect(result.settled).toEqual([
      { entryId: 7, listId: WANT.id },
      { entryId: 8, listId: WANT.id },
    ]);
    expect(result.waiting).toEqual([row(9)]);
  });
});

describe("wholeEntries", () => {
  const rows = (...entries: number[]) => entries.map((entryId) => ({ entryId }));

  test("under the limit, everything and done", () => {
    expect(wholeEntries(rows(1, 1, 2), 3)).toEqual({ complete: true, taken: rows(1, 1, 2) });
  });

  test("past the limit, cut back to the last whole entry", () => {
    expect(wholeEntries(rows(1, 2, 2, 3), 3)).toEqual({
      complete: false,
      taken: rows(1, 2, 2),
      oversized: null,
    });
    expect(wholeEntries(rows(1, 2, 2, 2), 3)).toEqual({
      complete: false,
      taken: rows(1),
      oversized: null,
    });
  });

  test("a first entry that alone passes the limit is named, so it is read whole", () => {
    expect(wholeEntries(rows(5, 5, 5), 2)).toEqual({ complete: false, taken: [], oversized: 5 });
    expect(wholeEntries(rows(5), 0)).toEqual({ complete: false, taken: [], oversized: 5 });
  });
});

describe("listProgress", () => {
  const read = (listId: number, entryId: number) => ({ listId, entryId });

  test("read to the end: every pending list is done and nothing resumes", () => {
    expect(listProgress([3, 1], new Map([[3, 10]]), [read(1, 4)], true)).toEqual({
      done: [3, 1],
      progress: new Map(),
    });
  });

  test("stopped short: earlier lists are done, the reached one resumes, later ones keep theirs", () => {
    const result = listProgress(
      [1, 2, 3],
      new Map([
        [1, 5],
        [3, 7],
      ]),
      [read(1, 6), read(2, 8), read(2, 9)],
      false,
    );
    expect(result.done).toEqual([1]);
    expect(result.progress).toEqual(
      new Map([
        [3, 7],
        [2, 9],
      ]),
    );
  });
});
