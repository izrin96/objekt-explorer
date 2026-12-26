import { describe, expect, test } from "bun:test";

import { listOwnerName, lostItsProfile } from "./list-owner";

const address = "0xabcdef0123456789abcdef0123456789abcdef01";
const profile = { address, nickname: "rin.trades" };
const user = { name: "Rin", image: null, discord: null, twitter: null };

describe("lostItsProfile", () => {
  test("a list on a profile that is gone", () => {
    expect(lostItsProfile({ profileAddress: address, profileSlug: "want", profile: null })).toBe(
      true,
    );
  });

  test("a list on a profile that is there, or on none", () => {
    expect(lostItsProfile({ profileAddress: address, profileSlug: "want", profile })).toBe(false);
    expect(lostItsProfile({ profileAddress: null, profileSlug: null, profile: null })).toBe(false);
  });
});

describe("listOwnerName", () => {
  test("a profile's list is under the profile, any other under the account", () => {
    expect(listOwnerName({ profileAddress: address, profile, user })).toBe("rin.trades");
    expect(listOwnerName({ profileAddress: null, profile: null, user })).toBe("Rin");
  });

  test("a profile with no nickname goes by its short address", () => {
    const unnamed = { address, nickname: null };
    expect(listOwnerName({ profileAddress: address, profile: unnamed, user })).toBe("0xabcd…ef01");
  });
});
