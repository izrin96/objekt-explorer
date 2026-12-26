import { describe, expect, test } from "bun:test";

import { withoutLostProfile, withoutUnheldProfile } from "./lost-profile";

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

  test("a list on no profile, or on one with no row, is on none", () => {
    expect(withoutLostProfile(unfiled, "rin")).toEqual(unfiled);
    const gone: List = { ...filed("rin"), userAddress: null };
    expect(withoutLostProfile(gone, "rin")).toEqual(unfiled);
  });
});

describe("withoutUnheldProfile", () => {
  const list = { slug: "aB3xY9", profileAddress: "0xABC", profileSlug: "spares" };
  const none = { slug: "aB3xY9", profileAddress: null, profileSlug: null };

  test("a list stays under an address its owner holds, in any case", () => {
    expect(withoutUnheldProfile(list, new Set(["0xabc"]))).toEqual(list);
  });

  test("a list leaves an address its owner does not hold", () => {
    expect(withoutUnheldProfile<typeof list | typeof none>(list, new Set(["0xdef"]))).toEqual(none);
    expect(withoutUnheldProfile<typeof list | typeof none>(list, undefined)).toEqual(none);
  });
});
