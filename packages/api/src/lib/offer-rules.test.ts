import { describe, expect, test } from "bun:test";

import { OFFER_SIDE_LIMIT } from "../schemas/offer";
import {
  actionRefusal,
  allowedActions,
  anyCopyScope,
  anyCopyShortfall,
  cancelAnswerRefusal,
  cancelAskWait,
  cancelRefusal,
  cancelRequestViews,
  canReport,
  collectionAskAllowed,
  createEffect,
  earlySend,
  effectiveStatus,
  entriesFitting,
  failedTrade,
  firstItemRefusal,
  firstSender,
  giveNarrowing,
  inAnyCopyScope,
  itemFlags,
  itemStillHeld,
  itemVerdict,
  keptWindowStarts,
  reachedReceiver,
  type ListEntryRef,
  matchEntry,
  type OfferState,
  offerSummary,
  overPromisedCopies,
  payeeOf,
  type RatedTrade,
  rateRefusal,
  remindedParties,
  type ReminderLeg,
  safetyRefusal,
  shownCancelReason,
  substituteRefusal,
  suggestFirstSender,
  type TradeSanction,
  topupAmount,
  topupPayer,
  toReputation,
  type TradeState,
  validateShape,
  wantCountsOf,
  wantGroups,
  unfitCopies,
} from "./offer-rules";

const NOW = new Date("2026-10-07T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const ME = "me";
const RIN = "rin";

const offer = (overrides: Partial<OfferState> = {}): OfferState => ({
  fromUserId: ME,
  toUserId: RIN,
  status: "open",
  expiresAt: new Date(NOW.getTime() + 7 * DAY).toISOString(),
  ...overrides,
});

const CURRENCIES = new Set(["KRW", "USD"]);
const item = { collectionSlug: "seoyeon-204z", objektId: "537" };

describe("createEffect", () => {
  test("counter: the recipient of the open offer sends one", () => {
    expect(createEffect(offer(), RIN)).toBe("counter");
  });

  test("replace own: the sender of the open offer sends another", () => {
    expect(createEffect(offer(), ME)).toBe("replace");
  });

  test("new: no open offer", () => {
    expect(createEffect(null, ME)).toBe("new");
  });
});

describe("expiry", () => {
  const sentEightDaysAgo = offer({ expiresAt: new Date(NOW.getTime() - DAY).toISOString() });

  test("an open offer past expires_at reads as expired", () => {
    expect(effectiveStatus(sentEightDaysAgo, NOW)).toBe("expired");
    expect(effectiveStatus(offer(), NOW)).toBe("open");
  });

  test("expired has no Accept", () => {
    expect(allowedActions(sentEightDaysAgo, RIN, NOW)).toEqual([]);
    expect(actionRefusal(sentEightDaysAgo, RIN, "accept", NOW)).toBe("expired");
  });

  test("an ended status is kept", () => {
    expect(effectiveStatus(offer({ status: "declined" }), NOW)).toBe("declined");
    expect(actionRefusal(offer({ status: "accepted" }), RIN, "accept", NOW)).toBe("not_open");
  });
});

describe("allowedActions", () => {
  test("the recipient may accept, decline and counter; the sender may withdraw", () => {
    expect(allowedActions(offer(), RIN, NOW)).toEqual(["accept", "decline", "counter"]);
    expect(allowedActions(offer(), ME, NOW)).toEqual(["withdraw"]);
    expect(allowedActions(offer(), "someone", NOW)).toEqual([]);
  });

  test("the sender can't accept their own offer", () => {
    expect(actionRefusal(offer(), ME, "accept", NOW)).toBe("not_allowed");
  });

  test("a muted user may accept but not create", () => {
    expect(allowedActions(offer(), RIN, NOW, { muted: true })).toEqual(["accept", "decline"]);
    expect(actionRefusal(offer(), RIN, "accept", NOW, { muted: true })).toBeNull();
    expect(actionRefusal(offer(), RIN, "counter", NOW, { muted: true })).toBe("muted");
    const facts = { blocked: false, muted: true, tradeBlocked: false, partnerTradeBlocked: false };
    expect(safetyRefusal("send", facts)).toBe("muted");
    expect(safetyRefusal("accept", facts)).toBeNull();
    expect(safetyRefusal("respond", facts)).toBeNull();
  });

  test("a trade block stops accepting and countering, never backing out", () => {
    expect(allowedActions(offer(), RIN, NOW, { tradeBlocked: true })).toEqual(["decline"]);
    expect(allowedActions(offer(), ME, NOW, { tradeBlocked: true })).toEqual(["withdraw"]);
    expect(actionRefusal(offer(), RIN, "accept", NOW, { tradeBlocked: true })).toBe(
      "trade_blocked",
    );
    expect(actionRefusal(offer(), RIN, "counter", NOW, { tradeBlocked: true })).toBe(
      "trade_blocked",
    );
    expect(actionRefusal(offer(), RIN, "decline", NOW, { tradeBlocked: true })).toBeNull();
    expect(actionRefusal(offer(), ME, "withdraw", NOW, { tradeBlocked: true })).toBeNull();
    const facts = { blocked: false, muted: false, tradeBlocked: true, partnerTradeBlocked: false };
    expect(safetyRefusal("respond", facts)).toBeNull();
    expect(safetyRefusal("accept", facts)).toBe("trade_blocked");
  });

  test("a block, or a partner's trade block, reads like not accepting", () => {
    const base = { blocked: false, muted: false, tradeBlocked: false, partnerTradeBlocked: false };
    expect(safetyRefusal("send", { ...base, blocked: true })).toBe("not_accepting");
    expect(safetyRefusal("accept", { ...base, blocked: true })).toBe("not_accepting");
    expect(safetyRefusal("respond", { ...base, blocked: true })).toBeNull();
    expect(safetyRefusal("send", { ...base, partnerTradeBlocked: true })).toBe("not_accepting");
    expect(safetyRefusal("send", base)).toBeNull();
  });
});

describe("validateShape", () => {
  test("cash buy is valid", () => {
    const shape = validateShape(
      { give: [], get: [item], topup: { amount: 6000, currency: "krw", payer: "from" } },
      CURRENCIES,
    );
    expect(shape).toEqual({
      ok: true,
      topup: { amount: "6000.00", currency: "KRW", payer: "from" },
    });
  });

  test("an empty offer is refused", () => {
    expect(validateShape({ give: [], get: [] }, CURRENCIES)).toEqual({
      ok: false,
      reason: "empty",
    });
  });

  test("a top-up alone is still empty", () => {
    const shape = validateShape(
      { give: [], get: [], topup: { amount: 1000, currency: "KRW", payer: "from" } },
      CURRENCIES,
    );
    expect(shape).toEqual({ ok: false, reason: "empty" });
  });

  test("one past the limit on a side is refused, the limit passes", () => {
    const tooMany = Array.from({ length: OFFER_SIDE_LIMIT + 1 }, () => item);
    expect(validateShape({ give: tooMany, get: [] }, CURRENCIES)).toEqual({
      ok: false,
      reason: "too_many",
    });
    expect(validateShape({ give: [], get: tooMany }, CURRENCIES)).toEqual({
      ok: false,
      reason: "too_many",
    });
    expect(validateShape({ give: tooMany.slice(1), get: tooMany.slice(1) }, CURRENCIES).ok).toBe(
      true,
    );
  });

  test("a top-up must be positive, in cents, and in a known currency", () => {
    const shape = (amount: number, currency = "USD") =>
      validateShape(
        { give: [item], get: [], topup: { amount, currency, payer: "to" } },
        CURRENCIES,
      );
    expect(shape(0)).toEqual({ ok: false, reason: "invalid_topup" });
    expect(shape(-5)).toEqual({ ok: false, reason: "invalid_topup" });
    expect(shape(1.234)).toEqual({ ok: false, reason: "invalid_topup" });
    expect(shape(Number.NaN)).toEqual({ ok: false, reason: "invalid_topup" });
    expect(shape(10, "XYZ")).toEqual({ ok: false, reason: "invalid_topup" });
    expect(shape(19.99)).toEqual({
      ok: true,
      topup: { amount: "19.99", currency: "USD", payer: "to" },
    });
  });
});

describe("topupAmount", () => {
  test("rounds float noise but not real fractions of a cent", () => {
    expect(topupAmount(0.1 + 0.2)).toBe("0.30");
    expect(topupAmount(1_000)).toBe("1000.00");
    expect(topupAmount(10_000_000_000)).toBeNull();
  });
});

describe("item checks", () => {
  const mine = new Set(["0xaaa"]);

  test("verdicts: owned elsewhere, not transferable, reserved", () => {
    expect(itemVerdict(undefined, mine, false)).toBe("not_owned");
    expect(itemVerdict({ owner: "0xBBB", transferable: true }, mine, false)).toBe("not_owned");
    expect(itemVerdict({ owner: "0xAAA", transferable: false }, mine, false)).toBe(
      "not_transferable",
    );
    expect(itemVerdict({ owner: "0xaaa", transferable: true }, mine, true)).toBe("reserved");
    expect(itemVerdict({ owner: "0xaaa", transferable: true }, mine, false)).toBe("ok");
  });

  test("the first refusal names every objekt it applies to", () => {
    expect(
      firstItemRefusal([
        { objektId: "1", verdict: "reserved" },
        { objektId: "2", verdict: "not_transferable" },
        { objektId: "3", verdict: "not_transferable" },
        { objektId: "4", verdict: "ok" },
      ]),
    ).toEqual({ reason: "not_transferable", objektIds: ["2", "3"] });
    expect(firstItemRefusal([{ objektId: "4", verdict: "ok" }])).toBeNull();
  });

  test("already offered elsewhere is a warning that leaves out this conversation", () => {
    const open = new Map([
      [
        "88",
        [
          { offerId: 881, conversationId: 9 },
          { offerId: 874, conversationId: 5 },
        ],
      ],
    ]);
    expect(itemFlags({ id: "88", transferable: true }, new Set(), open, 9)).toEqual({
      transferable: true,
      reserved: false,
      inOpenOffer: [874],
    });
    expect(itemFlags({ id: "14", transferable: false }, new Set(["14"]), open, null)).toEqual({
      transferable: false,
      reserved: true,
      inOpenOffer: [],
    });
  });

  test("a named copy is refused when open any-copy legs already count on the giver's copies", () => {
    const x = { id: "x", slug: "c" };
    expect(overPromisedCopies([x], new Map([["c", 0]]))).toEqual([]);
    expect(overPromisedCopies([x], new Map([["c", -1]]))).toEqual(["x"]);
    expect(overPromisedCopies([x], new Map())).toEqual([]);
  });

  test("only as many named copies as are short, the last picked first", () => {
    const named = [
      { id: "x", slug: "c" },
      { id: "y", slug: "c" },
      { id: "z", slug: "d" },
    ];
    expect(
      overPromisedCopies(
        named,
        new Map([
          ["c", -1],
          ["d", 0],
        ]),
      ),
    ).toEqual(["y"]);
    expect(
      overPromisedCopies(
        named,
        new Map([
          ["c", -2],
          ["d", -1],
        ]),
      ),
    ).toEqual(["x", "y", "z"]);
    expect(overPromisedCopies(named, new Map([["c", -5]]))).toEqual(["x", "y"]);
  });

  test("any copy needs as many spare copies as asked for", () => {
    const wanted = [
      { collectionSlug: "a" },
      { collectionSlug: "a" },
      { collectionSlug: "b" },
      { collectionSlug: "c", objektId: "7" },
    ];
    expect(
      anyCopyShortfall(
        wanted,
        new Map([
          ["a", 2],
          ["b", 1],
        ]),
      ),
    ).toEqual([]);
    expect(
      anyCopyShortfall(
        wanted,
        new Map([
          ["a", 1],
          ["b", 1],
        ]),
      ),
    ).toEqual(["a"]);
    expect(anyCopyShortfall(wanted, new Map())).toEqual(["a", "b"]);
  });
});

describe("offerSummary", () => {
  const items = [
    { side: "give" as const, objektId: "1203" },
    { side: "get" as const, objektId: "537" },
  ];

  test("sides are relative to the viewer", () => {
    expect(offerSummary(items, true)).toEqual({ give: [items[0]!], get: [items[1]!] });
    expect(offerSummary(items, false)).toEqual({ give: [items[1]!], get: [items[0]!] });
  });

  test("the payer is relative to the viewer", () => {
    expect(topupPayer("from", true)).toBe("you");
    expect(topupPayer("from", false)).toBe("them");
    expect(topupPayer("to", false)).toBe("you");
  });
});

describe("firstSender", () => {
  const party = (
    userId: string,
    verified: number,
    createdAt: string,
    unfinished = 0,
    sanction: TradeSanction | null = null,
  ) => ({ userId, verified, unfinished, createdAt, sanction });

  test("fewer verified trades sends first", () => {
    const binary = party("binary", 31, "2024-01-01T00:00:00Z");
    const user = party("user", 2, "2023-01-01T00:00:00Z");
    expect(firstSender(binary, user)).toBe("user");
    expect(firstSender(user, binary)).toBe("user");
  });

  test("a tie goes to the newer account, then to user_b", () => {
    const older = party("older", 3, "2024-01-01T00:00:00Z");
    const newer = party("newer", 3, "2025-03-01T00:00:00Z");
    expect(firstSender(older, newer)).toBe("newer");
    expect(firstSender(newer, older)).toBe("newer");
    const twin = party("twin", 3, "2024-01-01T00:00:00Z");
    expect(firstSender(older, twin)).toBe("twin");
  });

  test("more unfinished trades sends first, even with more verified trades", () => {
    const binary = party("binary", 31, "2024-01-01T00:00:00Z", 1);
    const user = party("user", 2, "2023-01-01T00:00:00Z");
    expect(firstSender(binary, user)).toBe("binary");
    expect(firstSender(user, binary)).toBe("binary");
    const worse = party("worse", 40, "2022-01-01T00:00:00Z", 2);
    expect(firstSender(binary, worse)).toBe("worse");
  });

  test("a tie in unfinished falls through to verified trades", () => {
    const binary = party("binary", 31, "2024-01-01T00:00:00Z", 1);
    const user = party("user", 2, "2023-01-01T00:00:00Z", 1);
    expect(firstSender(binary, user)).toBe("user");
  });

  test("a sanction outweighs any record, a ban over a trade block", () => {
    const at = "2024-01-01T00:00:00Z";
    const worst = party("worst", 0, at, 9);
    const blocked = party("blocked", 90, at, 0, "trade_block");
    const banned = party("banned", 90, at, 0, "ban");
    for (const [a, b, first] of [
      [worst, blocked, "blocked"],
      [worst, banned, "banned"],
      [blocked, banned, "banned"],
    ] as const) {
      expect(firstSender(a, b)).toBe(first);
      expect(firstSender(b, a)).toBe(first);
    }
  });

  test("under the same sanction, their records decide", () => {
    const at = "2024-01-01T00:00:00Z";
    const a = party("a", 3, at, 1, "trade_block");
    const b = party("b", 3, at, 0, "trade_block");
    expect(firstSender(b, a)).toBe("a");
  });
});

describe("suggestFirstSender", () => {
  const row = { userA: ME, userB: RIN };
  const parties = new Map([
    [
      ME,
      {
        userId: ME,
        verified: 31,
        unfinished: 0,
        createdAt: "2024-01-01T00:00:00Z",
        sanction: null,
      },
    ],
    [
      RIN,
      {
        userId: RIN,
        verified: 2,
        unfinished: 0,
        createdAt: "2024-01-01T00:00:00Z",
        sanction: null,
      },
    ],
  ]);
  const leg = (fromUserId: string, verified = false) => ({
    fromUserId,
    verifiedAt: verified ? "2026-10-05T00:00:00Z" : null,
  });

  test("with both giving, by firstSender", () => {
    expect(suggestFirstSender(row, [leg(ME), leg(RIN)], parties)).toEqual({
      userId: RIN,
      sent: false,
    });
  });

  test("with one giver, that party, whatever their record", () => {
    expect(suggestFirstSender(row, [leg(ME)], parties)).toEqual({ userId: ME, sent: false });
  });

  test("sent once every leg they give is verified", () => {
    expect(suggestFirstSender(row, [leg(ME), leg(RIN, true), leg(RIN)], parties)?.sent).toBe(false);
    expect(suggestFirstSender(row, [leg(ME), leg(RIN, true)], parties)).toEqual({
      userId: RIN,
      sent: true,
    });
  });

  test("none without legs", () => {
    expect(suggestFirstSender(row, [], parties)).toBeNull();
  });
});

describe("remindedParties", () => {
  const row = { userA: ME, userB: RIN };
  const leg = (fromUserId: string, overrides: Partial<ReminderLeg> = {}): ReminderLeg => ({
    fromUserId,
    open: true,
    verifiedAt: null,
    stuck: false,
    copyPending: false,
    ...overrides,
  });
  const done = (fromUserId: string) =>
    leg(fromUserId, { open: false, verifiedAt: NOW.toISOString() });
  const rinFirst = { userId: RIN, sent: false };
  const reminded = (
    parties: typeof row,
    legs: ReminderLeg[],
    cancelAskedBy: string | null,
    first: typeof rinFirst | null,
    banned: string[] = [],
    payee: string | null = null,
  ) => remindedParties(parties, legs, cancelAskedBy, first, { banned: new Set(banned), payee });

  test("the only giver, while their leg waits", () => {
    expect(reminded(row, [leg(ME)], null, null)).toEqual([ME]);
    expect(reminded(row, [leg(ME)], null, { userId: ME, sent: false })).toEqual([ME]);
  });

  test("both owe: only the one suggested first", () => {
    expect(reminded(row, [leg(ME), leg(RIN)], null, rinFirst)).toEqual([RIN]);
  });

  test("the suggested one sent part: still only them", () => {
    const legs = [leg(ME), done(RIN), leg(RIN)];
    expect(reminded(row, legs, null, rinFirst)).toEqual([RIN]);
  });

  test("the suggested one sent everything: the other", () => {
    const first = { userId: RIN, sent: true };
    expect(reminded(row, [leg(ME), done(RIN)], null, first)).toEqual([ME]);
  });

  test("a different copy waits on the partner: nobody, then the giver once it is declined", () => {
    expect(reminded(row, [leg(ME, { copyPending: true }), done(RIN)], null, null)).toEqual([]);
    expect(reminded(row, [leg(ME), done(RIN)], null, null)).toEqual([ME]);
  });

  test("the one suggested first sent a copy the other must decide on: nobody", () => {
    const legs = [leg(ME), leg(RIN, { copyPending: true })];
    expect(reminded(row, legs, null, rinFirst)).toEqual([]);
  });

  test("a request to cancel is open, whoever asked: nobody", () => {
    expect(reminded(row, [leg(ME)], ME, null)).toEqual([]);
    expect(reminded(row, [leg(ME)], RIN, null)).toEqual([]);
  });

  test("an objekt that can't be sent: nobody, unless another can", () => {
    const stuck = leg(ME, { stuck: true });
    expect(reminded(row, [stuck], null, null)).toEqual([]);
    expect(reminded(row, [stuck, leg(ME)], null, null)).toEqual([ME]);
  });

  test("nobody once every leg is closed", () => {
    expect(reminded(row, [done(ME)], null, null)).toEqual([]);
  });

  test("a banned party who goes first: nobody", () => {
    expect(reminded(row, [leg(ME), leg(RIN)], null, rinFirst, [RIN])).toEqual([]);
    expect(reminded(row, [leg(RIN)], null, rinFirst, [RIN])).toEqual([]);
  });

  test("a banned party who has sent everything: the other", () => {
    const first = { userId: RIN, sent: true };
    expect(reminded(row, [leg(ME), done(RIN)], null, first, [RIN])).toEqual([ME]);
  });

  test("a seller is not sent to agree on payment with a banned buyer", () => {
    expect(reminded(row, [leg(ME)], null, null, [RIN], ME)).toEqual([]);
    expect(reminded(row, [leg(ME)], null, null, [], ME)).toEqual([ME]);
  });
});

describe("substituteRefusal", () => {
  const pending = { open: true, status: "pending" as const };

  test("a pending copy on a waiting leg of a trade in progress can be decided", () => {
    expect(substituteRefusal("in_progress", pending)).toBeNull();
  });

  test("not once the trade ended, or if it's gone", () => {
    expect(substituteRefusal("completed", pending)).toBe("trade_ended");
    expect(substituteRefusal("failed", pending)).toBe("trade_ended");
    expect(substituteRefusal(null, pending)).toBe("trade_ended");
  });

  test("not once the leg closed, the copy was decided, or it's gone", () => {
    expect(substituteRefusal("in_progress", { open: false, status: "pending" })).toBe(
      "substitute_closed",
    );
    expect(substituteRefusal("in_progress", { open: true, status: "declined" })).toBe(
      "substitute_closed",
    );
    expect(substituteRefusal("in_progress", { open: true, status: "accepted" })).toBe(
      "substitute_closed",
    );
    expect(substituteRefusal("in_progress", null)).toBe("substitute_closed");
  });
});

describe("payeeOf", () => {
  test("the one the top-up is paid to, or nobody", () => {
    expect(payeeOf({ sender: ME, recipient: RIN }, "from")).toBe(RIN);
    expect(payeeOf({ sender: ME, recipient: RIN }, "to")).toBe(ME);
    expect(payeeOf({ sender: ME, recipient: RIN }, null)).toBeNull();
  });
});

describe("failedTrade", () => {
  const leg = (fromUserId: string, verified: boolean, untransferableAt: string | null = null) => ({
    fromUserId,
    verifiedAt: verified ? "2026-10-05T00:00:00Z" : null,
    untransferableAt,
  });
  const faulty = (userId: string) => ({
    atFault: userId,
    raters: [userId === ME ? RIN : ME],
  });
  const nobody = { atFault: null, raters: [] };
  const bothRate = { atFault: null, raters: [ME, RIN] };

  const CASES = {
    "one side still owes": [leg(ME, true), leg(RIN, false)],
    "the other side still owes": [leg(ME, false), leg(RIN, true)],
    "one unsent leg of several": [leg(RIN, true), leg(RIN, false), leg(ME, true)],
    "a stuck leg": [leg(ME, true), leg(RIN, false, "2026-10-06T00:00:00Z")],
    "a sale, nothing sent": [leg(RIN, false)],
    "a sale, partly sent": [leg(RIN, true), leg(RIN, false)],
    "a sale, all sent": [leg(RIN, true)],
    "both still owe": [leg(ME, true), leg(ME, false), leg(RIN, false)],
    "both delivered": [leg(ME, true), leg(RIN, true)],
  };

  test.each([
    ["one side still owes", faulty(RIN), bothRate, faulty(RIN)],
    ["the other side still owes", faulty(ME), faulty(ME), bothRate],
    ["one unsent leg of several", faulty(RIN), bothRate, faulty(RIN)],
    ["a stuck leg", faulty(RIN), bothRate, faulty(RIN)],
    ["a sale, nothing sent", faulty(RIN), bothRate, faulty(RIN)],
    ["a sale, partly sent", faulty(RIN), bothRate, faulty(RIN)],
    ["a sale, all sent", nobody, nobody, nobody],
    ["both still owe", nobody, nobody, nobody],
    ["both delivered", nobody, nobody, nobody],
  ] as const)("%s: no top-up, paid by me, paid by the other", (name, none, byMe, byOther) => {
    const judged = (topupPayer: "from" | "to" | null) =>
      failedTrade(CASES[name], {
        userA: ME,
        userB: RIN,
        payee: payeeOf({ sender: ME, recipient: RIN }, topupPayer),
      });
    expect(judged(null)).toEqual(none);
    expect(judged("from")).toEqual(byMe);
    expect(judged("to")).toEqual(byOther);
  });
});

describe("trade rules", () => {
  type Trade = TradeState & RatedTrade;
  const trade = (overrides: Partial<Trade> = {}): Trade => ({
    status: "in_progress",
    acceptedAt: new Date(NOW.getTime() - DAY).toISOString(),
    endedAt: null,
    verifiedLegs: 0,
    confirmedLegs: 0,
    ...overrides,
  });

  test.each([true, false])(
    "canReport from 3 days in progress, and at once when failed (top-up: %p)",
    (hasTopup) => {
      const reportable = (overrides: Partial<Trade> = {}) =>
        canReport({ ...trade(overrides), hasTopup }, NOW);
      expect(reportable()).toBe(false);
      const twoDays = new Date(NOW.getTime() - 2 * DAY).toISOString();
      expect(reportable({ acceptedAt: twoDays })).toBe(false);
      const threeDays = new Date(NOW.getTime() - 3 * DAY).toISOString();
      expect(reportable({ acceptedAt: threeDays })).toBe(true);
      expect(reportable({ status: "failed" })).toBe(true);
      expect(reportable({ status: "completed", acceptedAt: threeDays, endedAt: NOW })).toBe(false);
    },
  );

  test("canReport for 14 days after a trade with a top-up was cancelled", () => {
    const cancelled = (msAgo: number, hasTopup = true) =>
      canReport(
        {
          ...trade({ status: "cancelled", endedAt: new Date(NOW.getTime() - msAgo) }),
          hasTopup,
        },
        NOW,
      );
    expect(cancelled(DAY)).toBe(true);
    expect(cancelled(14 * DAY)).toBe(true);
    expect(cancelled(14 * DAY + 1)).toBe(false);
    expect(cancelled(DAY, false)).toBe(false);
    expect(canReport({ ...trade({ status: "cancelled" }), hasTopup: true }, NOW)).toBe(false);
  });

  test("cancelling locks after the first verified leg", () => {
    expect(cancelRefusal(trade(), false, 0)).toBeNull();
    expect(cancelRefusal(trade({ verifiedLegs: 1 }), false, 0)).toBe("locked");
    expect(cancelRefusal(trade({ status: "cancelled" }), false, 0)).toBe("trade_ended");
  });

  test("a held wrong copy locks cancelling as a verified leg does", () => {
    expect(cancelRefusal(trade(), false, 1)).toBe("locked");
    expect(cancelRefusal(trade(), true, 1)).toBe("locked");
  });

  test("a lagging indexer holds cancelling, after the lock and the end", () => {
    expect(cancelRefusal(trade(), true, 0)).toBe("indexer_behind");
    expect(cancelRefusal(trade({ verifiedLegs: 1 }), true, 0)).toBe("locked");
    expect(cancelRefusal(trade({ status: "cancelled" }), true, 0)).toBe("trade_ended");
  });

  test("feedback on a completed trade, for 14 days", () => {
    expect(rateRefusal(trade(), NOW, ME, [])).toBe("not_completed");
    const ended = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
    expect(rateRefusal(trade({ status: "completed", endedAt: ended(13) }), NOW, ME, [])).toBeNull();
    expect(rateRefusal(trade({ status: "completed", endedAt: ended(15) }), NOW, ME, [])).toBe(
      "rating_closed",
    );
  });

  test("a failed trade takes feedback only from the party who delivered, for 14 days", () => {
    const ended = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
    const failed = (days: number) => trade({ status: "failed", endedAt: ended(days) });
    expect(rateRefusal(failed(13), NOW, ME, [ME])).toBeNull();
    expect(rateRefusal(failed(15), NOW, ME, [ME])).toBe("rating_closed");
    expect(rateRefusal(failed(1), NOW, RIN, [ME])).toBe("not_completed");
  });

  test("a failed trade that nobody may rate takes no feedback", () => {
    const failed = trade({ status: "failed", endedAt: NOW.toISOString() });
    expect(rateRefusal(failed, NOW, ME, [])).toBe("not_completed");
  });

  test("a failed trade that both may rate takes feedback from either, for 14 days", () => {
    const ended = (days: number) => new Date(NOW.getTime() - days * DAY).toISOString();
    const failed = (days: number) => trade({ status: "failed", endedAt: ended(days) });
    for (const viewer of [ME, RIN]) {
      expect(rateRefusal(failed(13), NOW, viewer, [ME, RIN])).toBeNull();
      expect(rateRefusal(failed(15), NOW, viewer, [ME, RIN])).toBe("rating_closed");
    }
  });

  test("a payer at fault can't rate, and the payee can", () => {
    const failed = trade({ status: "failed", endedAt: NOW.toISOString() });
    const { raters } = failedTrade(
      [
        { fromUserId: ME, verifiedAt: null },
        { fromUserId: RIN, verifiedAt: NOW },
      ],
      { userA: ME, userB: RIN, payee: RIN },
    );
    expect(rateRefusal(failed, NOW, ME, raters)).toBe("not_completed");
    expect(rateRefusal(failed, NOW, RIN, raters)).toBeNull();
  });

  test("a completed trade with a leg the receiver confirmed takes no feedback", () => {
    const endedAt = NOW.toISOString();
    expect(
      rateRefusal(trade({ status: "completed", endedAt, confirmedLegs: 1 }), NOW, ME, []),
    ).toBe("confirmed_trade");
  });

  test("a failed trade with a confirmed leg still takes the deliverer's feedback", () => {
    const failed = trade({ status: "failed", endedAt: NOW.toISOString(), confirmedLegs: 1 });
    expect(rateRefusal(failed, NOW, ME, [ME])).toBeNull();
    expect(rateRefusal(failed, NOW, RIN, [ME])).toBe("not_completed");
  });

  test("cancelled and in-progress trades take no feedback", () => {
    const endedAt = NOW.toISOString();
    expect(rateRefusal(trade({ status: "cancelled", endedAt }), NOW, ME, [ME])).toBe(
      "not_completed",
    );
    expect(rateRefusal(trade(), NOW, ME, [ME])).toBe("not_completed");
  });
});

describe("toReputation", () => {
  test("the positive share leaves neutral out and rounds", () => {
    expect(
      toReputation({
        verified: 31,
        unfinished: 2,
        positive: 31,
        negative: 0,
        since: "2025-03",
      }),
    ).toEqual({
      verified: 31,
      unfinished: 2,
      positive: 100,
      since: "2025-03",
    });
    expect(
      toReputation({ verified: 3, unfinished: 0, positive: 2, negative: 1, since: "2025-03" })
        .positive,
    ).toBe(67);
  });

  test("no share until a positive or negative rating", () => {
    expect(
      toReputation({ verified: 2, unfinished: 0, positive: 0, negative: 0, since: "2025-03" })
        .positive,
    ).toBe(null);
  });
});

describe("itemStillHeld", () => {
  const item = {
    objektId: "1",
    holders: ["0xgiver"],
    receivers: ["0xreceiver"],
    since: "2026-10-05T00:00:00.000Z",
  };
  const send = (overrides: Partial<{ from: string; to: string; timestamp: string }> = {}) => ({
    objektId: "1",
    from: "0xGIVER",
    to: "0xreceiver",
    timestamp: "2026-10-06T00:00:00.000Z",
    ...overrides,
  });

  test("still with the giver", () => {
    expect(itemStillHeld(item, "0xGiver", [])).toBe(true);
  });

  test("the giver sent it to the receiver after the offer: an early send, not a move", () => {
    expect(itemStillHeld(item, "0xreceiver", [send()])).toBe(true);
  });

  test("in the receiver's wallet by any other route, or before the offer, it moved", () => {
    expect(itemStillHeld(item, "0xreceiver", [])).toBe(false);
    expect(itemStillHeld(item, "0xreceiver", [send({ from: "0xstranger" })])).toBe(false);
    expect(
      itemStillHeld(item, "0xreceiver", [send({ timestamp: "2026-10-04T00:00:00.000Z" })]),
    ).toBe(false);
  });

  test("anywhere else, or unknown to the indexer, it moved", () => {
    expect(itemStillHeld(item, "0xstranger", [send({ to: "0xstranger" })])).toBe(false);
    expect(itemStillHeld(item, undefined, [])).toBe(false);
  });
});

describe("earlySend", () => {
  const item = {
    objektId: "1",
    holders: ["0xgiver"],
    receivers: ["0xreceiver"],
    since: "2026-10-05T00:00:00.000Z",
  };
  const send = (overrides: Partial<{ from: string; to: string; timestamp: string }> = {}) => ({
    objektId: "1",
    from: "0xGIVER",
    to: "0xreceiver",
    timestamp: "2026-10-06T00:00:00.000Z",
    ...overrides,
  });

  test("the giver's send to the receiver after the offer", () => {
    expect(earlySend(item, "0xReceiver", [send()])).toEqual(send());
  });

  test("none before the offer, from someone else, or of another objekt", () => {
    expect(earlySend(item, "0xreceiver", [send({ timestamp: "2026-10-04T00:00:00.000Z" })])).toBe(
      null,
    );
    expect(earlySend(item, "0xreceiver", [send({ from: "0xstranger" })])).toBe(null);
    expect(earlySend(item, "0xreceiver", [{ ...send(), objektId: "2" }])).toBe(null);
    expect(earlySend(item, "0xreceiver", [send({ to: "0xstranger" })])).toBe(null);
  });

  test("none while the giver holds it, or when the owner is unknown", () => {
    expect(earlySend(item, "0xgiver", [send()])).toBe(null);
    expect(earlySend(item, undefined, [send()])).toBe(null);
    expect(earlySend(item, "0xstranger", [send()])).toBe(null);
  });
});

describe("reachedReceiver", () => {
  const item = { collectionSlug: "cream02-chaewon-361z" };
  const objekt = { slug: "cream02-chaewon-361z", owner: "0xreceiver" };
  const receivers = new Set(["0xreceiver"]);

  test("with the other person", () => {
    expect(reachedReceiver(item, objekt, receivers)).toBe(true);
  });

  test("not when the item names another collection than the objekt's", () => {
    const renamed = { collectionSlug: "divine01-seoah-322z" };
    expect(reachedReceiver(renamed, objekt, receivers)).toBe(false);
  });

  test("not with anyone else, nor an unknown objekt", () => {
    expect(reachedReceiver(item, { ...objekt, owner: "0xelse" }, receivers)).toBe(false);
    expect(reachedReceiver(item, undefined, receivers)).toBe(false);
  });
});

describe("keptWindowStarts", () => {
  const CREATED = "2026-10-05T00:00:00.000Z";
  const SENT = "2026-10-04T00:00:00.000Z";
  const held = (overrides: Partial<{ objektId: string | null; sentAt: string | null }> = {}) => ({
    objektId: "1",
    giverId: RIN,
    sentAt: null,
    ...overrides,
  });
  const open = (...items: ReturnType<typeof held>[]) => ({ createdAt: CREATED, items });
  const next = [{ objektId: "1", giverId: RIN }];

  test("a kept objekt counts from the open offer's start", () => {
    expect([...keptWindowStarts(next, open(held()))]).toEqual([["1", CREATED]]);
  });

  test("one already marked counts from its transfer, however many counters ago", () => {
    expect([...keptWindowStarts(next, open(held({ sentAt: SENT })))]).toEqual([["1", SENT]]);
  });

  test("not when the other person gives it now", () => {
    expect(keptWindowStarts([{ objektId: "1", giverId: ME }], open(held())).size).toBe(0);
  });

  test("not an objekt the open offer doesn't hold, nor an any-copy item", () => {
    expect(keptWindowStarts(next, open(held({ objektId: "2" }))).size).toBe(0);
    expect(
      keptWindowStarts([{ objektId: null, giverId: RIN }], open(held({ objektId: null }))).size,
    ).toBe(0);
  });

  test("nothing without an open offer", () => {
    expect(keptWindowStarts(next, null).size).toBe(0);
  });
});

describe("wantGroups", () => {
  test("splits the kept collections, in their order", () => {
    expect(wantGroups(["a", "b", "c"], new Set(["c", "a"]))).toEqual({
      byHand: ["a", "c"],
      byRule: ["b"],
    });
  });

  test("by hand only, or through rules only, is not grouped", () => {
    expect(wantGroups(["a", "b"], new Set(["a", "b"]))).toBeNull();
    expect(wantGroups(["a", "b"], new Set())).toBeNull();
    expect(wantGroups([], new Set(["a"]))).toBeNull();
  });

  test("a collection held by hand and through a rule counts as by hand", () => {
    expect(wantGroups(["both", "rule"], new Set(["both"]))).toEqual({
      byHand: ["both"],
      byRule: ["rule"],
    });
  });

  test("a by-hand collection that is not kept does not count", () => {
    expect(wantGroups(["a"], new Set(["elsewhere"]))).toBeNull();
    expect(wantGroups(["a", "b"], new Set(["a", "elsewhere"]))).toEqual({
      byHand: ["a"],
      byRule: ["b"],
    });
  });
});

describe("giveNarrowing", () => {
  const list = { userId: "rin", listType: "want" as const, discoverable: true };

  test("no want list keeps the partner-wide narrowing", () => {
    expect(giveNarrowing("rin", null, null)).toBeNull();
    expect(giveNarrowing("rin", ["a"], null)).toEqual(["a"]);
  });

  test("the partner's want list on Trade keeps its collections", () => {
    expect(giveNarrowing("rin", null, { list, slugs: ["a", "b", "a"] })).toEqual(["a", "b"]);
  });

  test("with Only what they want too, both apply", () => {
    expect(giveNarrowing("rin", ["b", "c"], { list, slugs: ["a", "b"] })).toEqual(["b"]);
  });

  test("anyone else's list, a private one, a have list or none keeps nothing", () => {
    for (const other of [
      { ...list, userId: "yuki" },
      { ...list, discoverable: false },
      { ...list, listType: "have" as const },
      null,
    ]) {
      expect(giveNarrowing("rin", null, { list: other, slugs: ["a"] })).toEqual([]);
    }
  });
});

describe("wantCountsOf", () => {
  const list = { userId: "rin", listType: "want" as const, discoverable: true };
  const byHand = (slug: string) => ({ slug, ruleId: null });
  const byRule = (slug: string) => ({ slug, ruleId: 7 });

  test("counts the entries added by hand, not a rule's", () => {
    const entries = [byHand("a"), byRule("a"), byHand("b"), byHand("a"), byRule("c")];
    expect(wantCountsOf("rin", { list, entries }, ["a", "b", "c"])).toEqual({ a: 2, b: 1 });
  });

  test("counts only the collections asked about", () => {
    expect(wantCountsOf("rin", { list, entries: [byHand("a"), byHand("b")] }, ["b"])).toEqual({
      b: 1,
    });
  });

  test("anyone else's list, a private one or none has no counts", () => {
    const entries = [byHand("a")];
    for (const other of [{ ...list, userId: "yuki" }, { ...list, discoverable: false }, null]) {
      expect(wantCountsOf("rin", { list: other, entries }, ["a"])).toBeUndefined();
    }
    expect(wantCountsOf("rin", null, ["a"])).toBeUndefined();
  });
});

describe("matchEntry", () => {
  const entry = (overrides: Partial<ListEntryRef>): ListEntryRef => ({
    listSlug: "have",
    collectionSlug: "divine01-jiwoo-312z",
    objektId: null,
    hideSerial: false,
    ...overrides,
  });
  const specific = { collectionSlug: "divine01-jiwoo-312z", objektId: "5745609" };
  const anyCopy = { collectionSlug: "divine01-jiwoo-312z" };

  test("a visible entry matches its own token, and a collection entry matches any copy or token", () => {
    expect(matchEntry(specific, [entry({ objektId: "5745609" })])).not.toBeNull();
    expect(matchEntry(specific, [entry({})])).not.toBeNull();
    expect(matchEntry(anyCopy, [entry({})])).not.toBeNull();
  });

  test("an any-copy ask fits an entry that names a copy on a list that shows serials", () => {
    const named = entry({ objektId: "5745609" });
    expect(matchEntry(anyCopy, [named])).toBe(named);
    expect(entriesFitting(anyCopy, [named, entry({ collectionSlug: "other" })])).toEqual([named]);
  });

  test("an any-copy ask still prefers the named list", () => {
    const first = entry({ objektId: "1", listSlug: "first" });
    const second = entry({ objektId: "2", listSlug: "second" });
    expect(matchEntry({ ...anyCopy, listSlug: "second" }, [first, second])).toBe(second);
  });

  test("a hidden-serial entry never matches a specific token", () => {
    expect(matchEntry(specific, [entry({ objektId: "5745609", hideSerial: true })])).toBeNull();
    expect(matchEntry(specific, [entry({ hideSerial: true })])).toBeNull();
  });

  test("a hidden-serial entry stands for any copy, token entry or not", () => {
    expect(matchEntry(anyCopy, [entry({ objektId: "5745609", hideSerial: true })])).not.toBeNull();
    expect(matchEntry(anyCopy, [entry({ hideSerial: true })])).not.toBeNull();
  });

  test("a specific token still matches through a visible list when a hidden one also names it", () => {
    const hidden = entry({ objektId: "5745609", hideSerial: true, listSlug: "hidden" });
    const visible = entry({ objektId: "5745609", listSlug: "shown" });
    expect(matchEntry({ ...specific, listSlug: "hidden" }, [hidden, visible])).toBe(visible);
  });

  test("any-copy scope: a collection entry opens every copy, token entries only theirs", () => {
    const slug = "divine01-jiwoo-312z";
    const hidden = (objektId: string) => entry({ objektId, hideSerial: true });
    const scoped = anyCopyScope([hidden("1"), hidden("2"), entry({ objektId: "3" })]);
    expect(scoped.get(slug)).toEqual(new Set(["1", "2", "3"]));
    expect(inAnyCopyScope(scoped, { id: "1", slug })).toBe(true);
    expect(inAnyCopyScope(scoped, { id: "3", slug })).toBe(true);
    expect(inAnyCopyScope(scoped, { id: "4", slug })).toBe(false);
    const mixed = anyCopyScope([hidden("1"), entry({ objektId: "2" })]);
    expect(mixed.get(slug)).toEqual(new Set(["1", "2"]));
    const open = anyCopyScope([hidden("1"), entry({ listSlug: "sale" })]);
    expect(open.get(slug)).toBeNull();
    expect(inAnyCopyScope(open, { id: "9", slug })).toBe(true);
    expect(inAnyCopyScope(open, { id: "9", slug: "other" })).toBe(true);
  });
});

describe("collection asks", () => {
  const addresses = new Set(["0xmain", "0xalt"]);
  const item = { collectionSlug: "cream02-yooyeon-366z", objektId: "7" };
  const held = (owner: string, slug = item.collectionSlug) => ({ slug, owner });

  test("an objekt at any linked address can be asked for by serial", () => {
    expect(collectionAskAllowed(item, held("0xmain"), addresses)).toBe(true);
    expect(collectionAskAllowed(item, held("0xalt"), addresses)).toBe(true);
  });

  test("an objekt held elsewhere, or of another collection, cannot", () => {
    expect(collectionAskAllowed(item, held("0xsomeone"), addresses)).toBe(false);
    expect(collectionAskAllowed(item, held("0xmain", "other"), addresses)).toBe(false);
    expect(collectionAskAllowed(item, undefined, addresses)).toBe(false);
  });

  test("any copy is never asked for from a collection, since every copy shows its serial", () => {
    expect(
      collectionAskAllowed({ collectionSlug: item.collectionSlug }, held("0xmain"), addresses),
    ).toBe(false);
  });
});

describe("shownCancelReason", () => {
  test("a block is never shown as a cause", () => {
    expect(shownCancelReason("blocked")).toBeNull();
  });

  test("any other cause, or none, is kept", () => {
    expect(shownCancelReason("reserved")).toBe("reserved");
    expect(shownCancelReason(null)).toBeNull();
  });
});

describe("cancelAskWait", () => {
  const now = new Date("2026-10-30T12:00:00Z");
  const declined = (askedBy: string, answeredAt: string) => ({
    askedBy,
    status: "declined" as const,
    answeredAt,
  });

  test("asking again inside 24 hours of a decline waits until 24 hours after it", () => {
    expect(cancelAskWait([declined("me", "2026-10-30T09:00:00Z")], "me", now)).toEqual(
      new Date("2026-10-31T09:00:00Z"),
    );
  });

  test("24 hours after the decline, or with no decline, asking is open", () => {
    expect(cancelAskWait([declined("me", "2026-10-29T12:00:00Z")], "me", now)).toBeNull();
    expect(cancelAskWait([], "me", now)).toBeNull();
  });

  test("reads the latest decline of this asker only", () => {
    const requests = [
      declined("me", "2026-10-28T09:00:00Z"),
      declined("me", "2026-10-30T10:00:00Z"),
      declined("them", "2026-10-30T11:00:00Z"),
      { askedBy: "me", status: "withdrawn" as const, answeredAt: "2026-10-30T11:30:00Z" },
    ];
    expect(cancelAskWait(requests, "me", now)).toEqual(new Date("2026-10-31T10:00:00Z"));
    expect(cancelAskWait(requests, "other", now)).toBeNull();
  });
});

describe("cancelRequestViews", () => {
  const now = new Date("2026-10-30T12:00:00Z");
  const row = (
    askedBy: string,
    status: "pending" | "accepted" | "declined" | "withdrawn",
    answeredAt: string | null = null,
  ) => ({ askedBy, askedAt: "2026-10-30T08:00:00Z", status, answeredAt });

  test("a running trade's pending request is open, and says who asked", () => {
    const views = cancelRequestViews([row("them", "pending")], "me", true, now);
    expect(views.cancelRequest).toEqual({ byYou: false, at: "2026-10-30T08:00:00.000Z" });
    expect(views.cancelRequests.map((request) => request.status)).toEqual(["pending"]);
  });

  test("a request still pending on an ended trade reads as lapsed and is not open", () => {
    const views = cancelRequestViews([row("me", "pending")], "me", false, now);
    expect(views.cancelRequest).toBeNull();
    expect(views.cancelRequests).toEqual([
      { byYou: true, at: "2026-10-30T08:00:00.000Z", status: "lapsed", answeredAt: null },
    ]);
  });

  test("the wait to ask again shows only while the trade runs", () => {
    const declined = [row("me", "declined", "2026-10-30T09:00:00Z")];
    expect(cancelRequestViews(declined, "me", true, now).cancelAskOpensAt).toBe(
      "2026-10-31T09:00:00.000Z",
    );
    expect(cancelRequestViews(declined, "me", false, now).cancelAskOpensAt).toBeNull();
  });

  test("answered requests keep their status and answer time", () => {
    const views = cancelRequestViews(
      [
        row("them", "declined", "2026-10-30T09:00:00Z"),
        row("me", "withdrawn", "2026-10-30T10:00:00Z"),
      ],
      "me",
      true,
      now,
    );
    expect(views.cancelRequests.map((request) => [request.byYou, request.status])).toEqual([
      [false, "declined"],
      [true, "withdrawn"],
    ]);
    expect(views.cancelRequest).toBeNull();
  });
});

describe("cancelAnswerRefusal", () => {
  const pending = { askedBy: "asker" };

  test("the other party answers, the asker withdraws", () => {
    expect(cancelAnswerRefusal("in_progress", pending, "other", "answer")).toBeNull();
    expect(cancelAnswerRefusal("in_progress", pending, "asker", "withdraw")).toBeNull();
  });

  test("the asker can't answer their own request, nor the other party withdraw it", () => {
    expect(cancelAnswerRefusal("in_progress", pending, "asker", "answer")).toBe("not_allowed");
    expect(cancelAnswerRefusal("in_progress", pending, "other", "withdraw")).toBe("not_allowed");
  });

  test("with no pending request there is nothing to answer or withdraw", () => {
    expect(cancelAnswerRefusal("in_progress", null, "other", "answer")).toBe("no_cancel_request");
    expect(cancelAnswerRefusal("in_progress", null, "asker", "withdraw")).toBe("no_cancel_request");
  });

  test("an ended trade refuses an answer as ended, and holds no request to withdraw", () => {
    expect(cancelAnswerRefusal("completed", pending, "other", "answer")).toBe("trade_ended");
    expect(cancelAnswerRefusal("cancelled", null, "other", "answer")).toBe("trade_ended");
    expect(cancelAnswerRefusal("completed", pending, "asker", "withdraw")).toBe(
      "no_cancel_request",
    );
  });
});

describe("exact wants in the picker", () => {
  const row = (version: "original" | "reprint" | null) => ({ slug: "x", ruleId: null, version });

  test("counts each version apart and drops the Any beside it", () => {
    const list = { userId: "p", listType: "want" as const, discoverable: true };
    const entries = [row("original"), row("reprint"), row("reprint"), row(null)];
    expect(wantCountsOf("p", { list, entries }, ["x"])).toEqual({
      "x#original": 1,
      "x#reprint": 2,
    });
  });

  test("leaves out the copies no want takes, a new unmarked one included", () => {
    const copy = (id: string, reprint: boolean, mintedAt: string) => ({
      id,
      slug: "x",
      reprint,
      mintedAt,
    });
    const old = "2026-01-01T00:00:00Z";
    const copies = [copy("a", false, old), copy("b", true, old), copy("c", false, "2026-06-02")];
    const since = Date.parse("2026-06-01");
    expect(unfitCopies(copies, new Set(["x#original"]), since)).toEqual(["b", "c"]);
    expect(unfitCopies(copies, new Set(["x"]), since)).toEqual([]);
  });
});
