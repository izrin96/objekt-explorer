import { describe, expect, test } from "bun:test";

import { withoutLostProfile } from "./lost-profile";

type List = {
  slug: string;
  profileAddress: string | null;
  profileSlug: string | null;
  userAddress: { userId: string | null; nickname: string } | null;
};

const filed = (holder: string | null): List => ({
  slug: "aB3xY9",
  profileAddress: "0xabc",
  profileSlug: "spares",
  userAddress: { userId: holder, nickname: "rin.t" },
});
const unfiled: List = {
  slug: "aB3xY9",
  profileAddress: null,
  profileSlug: null,
  userAddress: null,
};

describe("withoutLostProfile", () => {
  test("a list stays under a profile its owner holds", () => {
    expect(withoutLostProfile(filed("rin"), "rin")).toEqual(filed("rin"));
  });

  test("a list leaves a profile that is unlinked, or another account's", () => {
    expect(withoutLostProfile(filed(null), "rin")).toEqual(unfiled);
    expect(withoutLostProfile(filed("kaede"), "rin")).toEqual(unfiled);
  });

  test("a list on no profile, or on one with no row, is as it was", () => {
    expect(withoutLostProfile(unfiled, "rin")).toEqual(unfiled);
    const gone = { ...filed("rin"), userAddress: null };
    expect(withoutLostProfile(gone, "rin")).toEqual(gone);
  });
});
