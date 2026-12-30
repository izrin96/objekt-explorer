import { describe, expect, test } from "bun:test";

import { type GoneObjekt, offerPayloadSchema } from "../schemas/offer";
import { type GoneItem, offerNotes } from "./offer-notes";

const offers = [{ id: 1, conversationId: 7, fromUserId: "a", toUserId: "b" }];
const name = (userId: string) => ({ userId, name: userId.toUpperCase() });

describe("offerNotes", () => {
  test("notes each party with the other as partner", () => {
    const notes = offerNotes(offers, "expired", null, name);
    expect(notes.map((n) => [n.userId, n.payload.partner.userId])).toEqual([
      ["a", "b"],
      ["b", "a"],
    ]);
    expect(notes[0]!.payload).toMatchObject({ offerId: 1, conversationId: 7, event: "expired" });
  });
});

describe("offerNotes, what ended the offer", () => {
  const item = (id: number, side: GoneItem["side"], offerId = 1): GoneItem => ({
    id,
    offerId,
    side,
    collectionSlug: `slug-${id}`,
    objektId: String(id),
  });
  const copyOf = (id: string) => ({
    serial: Number(id) * 10,
    estimated: id === "2",
    ...(id === "3" && { reprint: true as const }),
  });
  const went = (items: GoneItem[]) =>
    offerNotes(offers, "cancelled", "reserved", name, { items, copyOf }).map(
      ({ payload }) => payload.gone,
    );
  const named = (id: number, byYou: boolean, more = 0): GoneObjekt => ({
    byYou,
    collectionSlug: `slug-${id}`,
    serial: id * 10,
    serialEstimated: id === 2,
    ...(id === 3 && { reprint: true as const }),
    more,
  });

  test("one objekt, from each reader's side", () => {
    expect(went([item(1, "give")])).toEqual([[named(1, true)], [named(1, false)]]);
    expect(went([item(3, "get")])).toEqual([[named(3, false)], [named(3, true)]]);
  });

  test("three of one person's: the first in the offer's order and how many more", () => {
    const items = [item(5, "get"), item(2, "get"), item(4, "get")];
    expect(went(items)).toEqual([[named(2, false, 2)], [named(2, true, 2)]]);
  });

  test("both people's, the reader's own first", () => {
    expect(went([item(1, "give"), item(2, "get")])).toEqual([
      [named(1, true), named(2, false)],
      [named(2, true), named(1, false)],
    ]);
  });

  test("none, or another offer's, leaves the payload as it was", () => {
    for (const { payload } of offerNotes(offers, "cancelled", "reserved", name, {
      items: [item(1, "give", 2)],
      copyOf,
    })) {
      expect("gone" in payload).toBe(false);
    }
  });

  test("payloads parse with it and without it", () => {
    const [withGone] = offerNotes(offers, "cancelled", "reserved", name, {
      items: [item(1, "give"), item(2, "get")],
      copyOf,
    });
    const [without] = offerNotes(offers, "cancelled", "reserved", name);
    expect(offerPayloadSchema.parse(withGone!.payload)).toEqual(withGone!.payload);
    expect(offerPayloadSchema.parse(without!.payload)).toEqual(without!.payload);
  });
});
