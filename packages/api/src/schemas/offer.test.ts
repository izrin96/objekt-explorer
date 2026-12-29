import { describe, expect, test } from "bun:test";

import {
  type CandidateItem,
  candidatesInputSchema,
  createOfferInputSchema,
  listedAsAny,
  noteObjekts,
  offerPayloadSchema,
  suggestInputSchema,
  tradePayloadSchema,
  tradeViewSchema,
} from "./offer";

const item = (side: "give" | "get", collectionSlug: string) => ({ side, collectionSlug });
const items = [item("give", "seoyeon"), item("get", "jiwoo"), item("get", "kaede")];

describe("noteObjekts", () => {
  test("the creator reads what they get first, then what they give", () => {
    expect(noteObjekts(items, "creator", "creator")).toEqual(["jiwoo", "kaede", "seoyeon"]);
  });

  test("the other party reads what the creator gives first", () => {
    expect(noteObjekts(items, "partner", "creator")).toEqual(["seoyeon", "jiwoo", "kaede"]);
  });

  test("keeps three, removes repeats, and is empty for no items", () => {
    const many = [...items, item("give", "jiwoo"), item("give", "nien"), item("get", "yuna")];
    expect(noteObjekts(many, "creator", "creator")).toEqual(["jiwoo", "kaede", "yuna"]);
    expect(noteObjekts(many, "partner", "creator")).toEqual(["seoyeon", "jiwoo", "nien"]);
    expect(noteObjekts([], "creator", "creator")).toEqual([]);
  });
});

describe("notification payloads", () => {
  const offer = {
    offerId: 1,
    conversationId: 2,
    tradeId: null,
    event: "received" as const,
    reason: null,
    partner: { userId: "u", name: "mina" },
  };

  test("a row written before objekts existed still parses, without them", () => {
    expect(offerPayloadSchema.parse(offer)).toEqual(offer);
    expect(offerPayloadSchema.parse({ ...offer, objekts: ["a", "b"] }).objekts).toEqual(["a", "b"]);
  });

  test("at most three collections", () => {
    expect(offerPayloadSchema.safeParse({ ...offer, objekts: ["a", "b", "c", "d"] }).success).toBe(
      false,
    );
    const trade = {
      tradeId: 1,
      offerId: 1,
      conversationId: 2,
      event: "completed" as const,
      reason: null,
      progress: { verified: 1, total: 2 },
      partner: { userId: "u", name: "mina" },
    };
    expect(tradePayloadSchema.parse(trade)).toEqual(trade);
    const paid = { ...trade, event: "reminder" as const, agreePayment: true };
    expect(tradePayloadSchema.parse(paid)).toEqual(paid);
    expect(tradePayloadSchema.safeParse({ ...trade, objekts: ["a", "b", "c", "d"] }).success).toBe(
      false,
    );
  });

  describe("a named copy", () => {
    const trade = {
      tradeId: 1042,
      offerId: 1,
      conversationId: 2,
      reason: null,
      progress: { verified: 0, total: 2 },
      partner: { userId: "u", name: "mia" },
    };
    const original = { serial: 12, estimated: false };
    const reprint = { serial: 1270, estimated: false, reprint: true as const };

    test("keeps its reprint mark", () => {
      const wrong = { ...trade, event: "wrong_copy", copy: { asked: original, sent: reprint } };
      expect(tradePayloadSchema.parse(wrong).copy).toStrictEqual({
        asked: { serial: 12, estimated: false },
        sent: { serial: 1270, estimated: false, reprint: true },
      });
      const away = { ...trade, event: "away", away: { asked: reprint, byYou: true } };
      expect(tradePayloadSchema.parse(away).away).toStrictEqual({
        asked: { serial: 1270, estimated: false, reprint: true },
        byYou: true,
      });
    });

    test("written without the mark gains none", () => {
      const wrong = { ...trade, event: "wrong_copy", copy: { asked: original, sent: original } };
      expect(tradePayloadSchema.parse(wrong).copy).toStrictEqual({
        asked: { serial: 12, estimated: false },
        sent: { serial: 12, estimated: false },
      });
      const away = { ...trade, event: "away", away: { asked: original, byYou: false } };
      expect(tradePayloadSchema.parse(away).away).toStrictEqual({
        asked: { serial: 12, estimated: false },
        byYou: false,
      });
    });
  });
});

describe("tradeViewSchema", () => {
  const view = tradeViewSchema.omit({ partner: true });
  const before = {
    id: 516,
    offerId: 900,
    conversationId: 12,
    status: "in_progress" as const,
    cancelReason: null,
    cancelledByYou: null,
    proposedAt: "2026-10-30T10:00:00.000Z",
    acceptedAt: "2026-10-30T10:05:00.000Z",
    endedAt: null,
    topup: null,
    note: null,
    legs: [],
    progress: { verified: 0, total: 0 },
    firstSender: null,
    canCancel: false,
    cancelLocked: true,
    seenUntil: null,
    indexerBehind: false,
    canReport: false,
    rating: null,
    canRate: false,
    rateUntil: null,
    lastCheckedAt: null,
  };

  test("a payload from before cancel requests parses, with none open", () => {
    const parsed = view.parse(before);
    expect(parsed.cancelRequests).toEqual([]);
    expect(parsed.cancelRequest).toBeNull();
    expect(parsed.cancelAskOpensAt).toBeNull();
  });

  test("a payload from before `partnerHold` parses, with none", () => {
    expect(view.parse(before).partnerHold).toBeNull();
  });

  test("a payload from before Receive at parses, with nothing to choose", () => {
    expect(view.parse(before).receiveAt).toEqual({ chosen: null, options: [] });
  });

  test("a lapsed request and the agreed reason parse", () => {
    const request = {
      byYou: false,
      at: "2026-10-30T11:22:00.000Z",
      status: "lapsed" as const,
      answeredAt: null,
    };
    const parsed = view.parse({
      ...before,
      status: "cancelled",
      cancelReason: "agreed",
      cancelRequests: [request],
    });
    expect(parsed.cancelRequests).toEqual([request]);
    expect(parsed.cancelReason).toBe("agreed");
  });
});

describe("listedAsAny", () => {
  const anyItem = (overrides: Partial<CandidateItem>): CandidateItem => ({
    collectionSlug: "divine01-jiwoo-312z",
    objektId: null,
    serial: null,
    serialEstimated: false,
    transferable: true,
    reserved: false,
    inOpenOffer: [],
    listSlug: "doubles",
    copies: 3,
    bySerial: false,
    ...overrides,
  });

  test("a whole entry on a list that shows serials is listed", () => {
    expect(listedAsAny(anyItem({ bySerial: true, hidden: 0 }))).toBe(true);
  });

  test("copies only Any serial reaches are listed", () => {
    expect(listedAsAny(anyItem({ hidden: 2 }))).toBe(true);
  });

  test("an any item that exists only because entries name shown copies is not", () => {
    expect(listedAsAny(anyItem({ hidden: 0, bySerial: false }))).toBe(false);
  });

  test("a server from before `hidden` is read as listed", () => {
    expect(listedAsAny(anyItem({}))).toBe(true);
  });

  test("a copy is never an any copy", () => {
    expect(listedAsAny(anyItem({ objektId: "5745609", hidden: 2 }))).toBe(false);
  });
});

describe("candidatesInputSchema cursor", () => {
  const base = { conversationId: 1, side: "mine" as const };
  const receivedAt = "2026-10-17 00:00:00.123456+00";

  test("today's input parses unchanged", () => {
    const input = { ...base, cursor: { receivedAt, id: "seoyeon-101z" } };
    expect(candidatesInputSchema.parse(input)).toEqual(input);
  });

  test("a Collection No. cursor parses with its slug", () => {
    const cursor = {
      sort: "collectionNo" as const,
      no: "101Z",
      rank: 3,
      receivedAt,
      slug: "atom01-seoyeon-101z",
    };
    expect(candidatesInputSchema.parse({ ...base, sort: "collectionNo", cursor }).cursor).toEqual(
      cursor,
    );
  });

  test("a Collection No. cursor without sort fails", () => {
    const cursor = { no: "101Z", rank: 3, receivedAt, slug: "atom01-seoyeon-101z" };
    expect(candidatesInputSchema.safeParse({ ...base, cursor }).success).toBe(false);
  });

  test("a receivedAt and slug with no id fails", () => {
    expect(
      candidatesInputSchema.safeParse({ ...base, cursor: { receivedAt, slug: "x" } }).success,
    ).toBe(false);
  });

  test("sort and transferableOnly are optional", () => {
    expect(candidatesInputSchema.safeParse({ ...base }).success).toBe(true);
    expect(candidatesInputSchema.safeParse({ ...base, sort: "newest" }).success).toBe(false);
  });
});

describe("offer inputs from a tab of the build before postId", () => {
  const give = [{ collectionSlug: "binary01-seoyeon-101z", objektId: "1001" }];
  const conversationId = 7;

  test("offer.create with post alone parses to the same data", () => {
    const input = { conversationId, give, get: [], post: "doubles" };
    expect(createOfferInputSchema.parse(input)).toEqual(input);
  });

  test("offer.create with wantList alone parses to the same data", () => {
    const input = { conversationId, give, get: [], wantList: "looking" };
    expect(createOfferInputSchema.parse(input)).toEqual(input);
  });

  test("offer.suggest with partnerId, post and lead parses to the same data", () => {
    const input = { partnerId: "u1", post: "doubles", lead: "doubles" };
    expect(suggestInputSchema.parse(input)).toEqual(input);
  });

  test("postId is read beside the legacy slug", () => {
    expect(
      createOfferInputSchema.parse({
        conversationId,
        give,
        get: [],
        postId: 1000123,
        post: "doubles",
      }),
    ).toMatchObject({ postId: 1000123, post: "doubles" });
    expect(suggestInputSchema.parse({ partnerId: "u1", postId: 1000123 })).toEqual({
      partnerId: "u1",
      postId: 1000123,
    });
  });
});
