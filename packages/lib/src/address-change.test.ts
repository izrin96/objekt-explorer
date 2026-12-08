import { describe, expect, test } from "bun:test";

import { addressChange } from "./address-change";

describe("addressChange", () => {
  test("moves when both sides name the same account", () => {
    expect(addressChange({ cachedCosmoId: 4411, fetchedCosmoId: 4411 })).toBe("move");
  });

  test("splits when the nickname now belongs to another account", () => {
    expect(addressChange({ cachedCosmoId: 4411, fetchedCosmoId: 9000 })).toBe("split");
  });

  test("splits when the cached profile has no id", () => {
    expect(addressChange({ cachedCosmoId: null, fetchedCosmoId: 4411 })).toBe("split");
    expect(addressChange({ cachedCosmoId: undefined, fetchedCosmoId: 4411 })).toBe("split");
  });

  test("splits when Cosmo gave no id", () => {
    expect(addressChange({ cachedCosmoId: 4411, fetchedCosmoId: null })).toBe("split");
    expect(addressChange({ cachedCosmoId: 4411, fetchedCosmoId: undefined })).toBe("split");
  });

  test("splits when neither side has an id", () => {
    expect(addressChange({ cachedCosmoId: null, fetchedCosmoId: null })).toBe("split");
  });
});
