import { describe, expect, test } from "bun:test";

import { addressChange, cacheableUsers } from "./address-change";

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

describe("cacheableUsers", () => {
  const found = [{ id: 7, nickname: "Mina", address: "0xBBB" }];

  test("keeps a user whose name is on no row", () => {
    expect(cacheableUsers(found, [])).toEqual(found);
  });

  test("keeps a user whose name is on the row at the same address", () => {
    expect(cacheableUsers(found, [{ nickname: "mina", address: "0xbbb", cosmoId: 7 }])).toEqual(
      found,
    );
  });

  test("leaves out the same account at another address", () => {
    expect(cacheableUsers(found, [{ nickname: "mina", address: "0xaaa", cosmoId: 7 }])).toEqual([]);
  });

  test("leaves out a user whose name is on a row with no id at another address", () => {
    expect(cacheableUsers(found, [{ nickname: "mina", address: "0xaaa", cosmoId: null }])).toEqual(
      [],
    );
  });

  test("keeps a user who took the name from another account", () => {
    expect(cacheableUsers(found, [{ nickname: "mina", address: "0xaaa", cosmoId: 9 }])).toEqual(
      found,
    );
  });

  test("judges each user on its own name", () => {
    const two = [...found, { id: 8, nickname: "Sora", address: "0xCCC" }];
    expect(cacheableUsers(two, [{ nickname: "mina", address: "0xaaa", cosmoId: 7 }])).toEqual([
      two[1]!,
    ]);
  });
});
