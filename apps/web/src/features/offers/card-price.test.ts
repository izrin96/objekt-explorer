import { describe, expect, test } from "bun:test";

import type { OfferView } from "@repo/api/schemas/offer";
import { fromPartial } from "@total-typescript/shoehorn";

import { noPriceNamed } from "./card-price";

type Offer = Parameters<typeof noPriceNamed>[0];

const item = fromPartial<OfferView["give"][number]>({ collectionSlug: "a201z" });
/** what the owner of the sale list "spares" sees of a buyer's offer that named no price */
const asked: Offer = {
  mine: false,
  topup: null,
  give: [item],
  get: [],
  post: { slug: "spares", name: "Spares" },
};
const shown = (offer: Partial<Offer>, saleSlugs = ["spares"]) =>
  noPriceNamed({ ...asked, ...offer }, saleSlugs);

describe("noPriceNamed", () => {
  test("the seller of a sale post asked for objekts with nothing back", () => {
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

  test("not without a post, or on one that is not the viewer's sale list", () => {
    expect(shown({ post: null })).toBe(false);
    expect(shown({}, ["other"])).toBe(false);
    expect(shown({}, [])).toBe(false);
  });
});
