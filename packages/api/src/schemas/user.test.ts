import { describe, expect, test } from "bun:test";

import { offerRulesInputSchema, updateAccountInputSchema } from "./user";

describe("offerRulesInputSchema", () => {
  test("a tab from before the switch went still parses, and the retired field is dropped", () => {
    // setOfferRules returns without a write on an all-undefined input; a stored key would reach .set()
    expect(offerRulesInputSchema.parse({ multiPostAsks: false })).toEqual({});
  });

  test("keeps the switch an open tab sends, and strips the retired collection asks", () => {
    expect(
      offerRulesInputSchema.parse({ onlyWantedOffers: true, allowCollectionAsks: false }),
    ).toEqual({ onlyWantedOffers: true });
  });

  test("a tab sending only the retired collection asks writes nothing", () => {
    expect(offerRulesInputSchema.parse({ allowCollectionAsks: true })).toEqual({});
  });

  test("the General page from before the rules left still validates", () => {
    expect(
      updateAccountInputSchema.parse({
        name: "rin",
        showSocial: true,
        removePic: false,
        onlyWantedOffers: false,
        allowCollectionAsks: true,
      }),
    ).toEqual({ name: "rin", showSocial: true, removePic: false, onlyWantedOffers: false });
  });
});
