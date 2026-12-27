import { describe, expect, test } from "bun:test";

import type { OfferView } from "@repo/api/schemas/offer";
import type { PostTag } from "@repo/api/schemas/trade-post";
import { fromPartial } from "@total-typescript/shoehorn";

import { noPriceNamed } from "./card-price";

type Offer = Parameters<typeof noPriceNamed>[0];

const item = fromPartial<OfferView["give"][number]>({ collectionSlug: "a201z" });
const noPriceOffer: Offer = {
  mine: false,
  topup: null,
  give: [item],
  get: [],
  post: { slug: "spares", name: "Spares" },
};
const shown = (offer: Partial<Offer>, saleSlugs = ["spares"]) =>
  noPriceNamed({ ...noPriceOffer, ...offer }, saleSlugs);

describe("noPriceNamed", () => {
  test("the seller of a sale post noPriceOffer for objekts with nothing back", () => {
    expect(shown({})).toBe(true);
  });

  test("not on the buyer's own card", () => {
    expect(shown({ mine: true, give: [], get: [item] })).toBe(false);
    expect(shown({ mine: true })).toBe(false);
  });

  test("not with money, whoever pays", () => {
    for (const payer of ["you", "them"] as const) {
      expect(shown({ topup: { amount: "10.00", currency: "USD", payer } })).toBe(false);
    }
  });

  test("not when the viewer gets an objekt", () => {
    expect(shown({ get: [item] })).toBe(false);
  });

  test("not when the viewer gives nothing", () => {
    expect(shown({ give: [] })).toBe(false);
  });

  describe("objekts for the owner of a post, with nothing asked", () => {
    const sold = (tags?: PostTag[], over: Partial<Offer> = {}) =>
      shown({ give: [], get: [item], post: { slug: "hunting", name: "Hunting", tags }, ...over });

    test("on a post tagged WTB", () => {
      expect(sold(["wtb"])).toBe(true);
      expect(sold(["wtt", "wtb"])).toBe(true);
      expect(sold(["wts", "wtb"])).toBe(true);
    });

    test("not on a post that doesn't pay, or whose tags are gone or not sent", () => {
      expect(sold(["wtt"])).toBe(false);
      expect(sold([])).toBe(false);
      expect(sold()).toBe(false);
    });

    test("not on the seller's own card, with money, or in a swap", () => {
      expect(sold(["wtb"], { mine: true })).toBe(false);
      for (const payer of ["you", "them"] as const) {
        const topup = { amount: "10.00", currency: "USD", payer };
        expect(sold(["wtb"], { topup })).toBe(false);
      }
      expect(sold(["wtb"], { give: [item] })).toBe(false);
    });
  });

  test("not without a post, or on one that is not the viewer's sale list", () => {
    expect(shown({ post: null })).toBe(false);
    expect(shown({}, ["other"])).toBe(false);
    expect(shown({}, [])).toBe(false);
  });
});
