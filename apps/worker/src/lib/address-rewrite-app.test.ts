import { describe, expect, test } from "bun:test";

import {
  type Profile,
  planLists,
  planProfiles,
  planTokenRows,
  rewriteAddresses,
  sessionAction,
} from "./address-rewrite-app";

const a = (n: number) => `0x${String(n).padStart(40, "0")}`;
const A = a(1);
const A2 = a(101);

function profile(id: number, address: string, fields: Partial<Profile> = {}): Profile {
  return {
    id,
    address,
    nickname: null,
    userId: null,
    linkedAt: null,
    isDefault: false,
    bannerImgUrl: null,
    bannerImgType: null,
    bannerUpdatedAt: null,
    bio: null,
    gridColumns: null,
    cosmoId: null,
    lastCosmoCheck: null,
    ...fields,
  };
}

describe("planProfiles", () => {
  const map = new Map([[A, A2]]);

  test("moves the old row when the new address has none", () => {
    const plan = planProfiles(map, [profile(1, A, { nickname: "rin" })]);
    expect(plan.moves).toEqual([{ id: 1, address: A2 }]);
    expect(plan.merges).toEqual([]);
    expect([...plan.applied]).toEqual([[A, A2]]);
  });

  test("changes nothing when only the new address has a row", () => {
    const plan = planProfiles(map, [profile(2, A2, { nickname: "rin" })]);
    expect(plan.moves).toEqual([]);
    expect(plan.merges).toEqual([]);
    expect(plan.applied.size).toBe(1);
  });

  test("merges a split profile into the old row", () => {
    // spec: A is linked to rin.trades with no nickname, A2 holds nickname rin with no link
    const old = profile(1, A.toUpperCase().replace("0X", "0x"), {
      userId: "rin.trades",
      linkedAt: "2026-01-01T00:00:00Z",
      isDefault: true,
      bannerImgUrl: "https://b/1.webp",
      bannerImgType: "image",
      bio: "hi",
      gridColumns: 5,
    });
    const split = profile(2, A2, { nickname: "rin", cosmoId: 4411, lastCosmoCheck: "2026-12-08" });
    const plan = planProfiles(map, [old, split]);
    expect(plan.merges).toEqual([
      {
        keepId: 1,
        deleteId: 2,
        set: {
          address: A2,
          nickname: "rin",
          cosmoId: 4411,
          lastCosmoCheck: "2026-12-08",
          userId: "rin.trades",
          linkedAt: "2026-01-01T00:00:00Z",
          isDefault: true,
          bannerImgUrl: "https://b/1.webp",
          bannerImgType: "image",
          bannerUpdatedAt: null,
          bio: "hi",
          gridColumns: 5,
        },
      },
    ]);
  });

  test("keeps a link the new row has when the old row has none", () => {
    const plan = planProfiles(map, [
      profile(1, A, { bio: "old" }),
      profile(2, A2, { userId: "u2", linkedAt: "t", isDefault: true, nickname: "rin" }),
    ]);
    expect(plan.merges[0]!.set).toMatchObject({
      userId: "u2",
      linkedAt: "t",
      isDefault: true,
      bio: "old",
      nickname: "rin",
    });
  });

  test("a row linked on both sides to one account merges", () => {
    const plan = planProfiles(map, [
      profile(1, A, { userId: "u1", isDefault: false }),
      profile(2, A2, { userId: "u1", isDefault: true }),
    ]);
    expect(plan.merges[0]!.set.isDefault).toBe(true);
  });

  test("rows linked to different accounts skip the entry", () => {
    const plan = planProfiles(map, [
      profile(1, A, { userId: "x" }),
      profile(2, A2, { userId: "y" }),
    ]);
    expect(plan.merges).toEqual([]);
    expect(plan.applied.size).toBe(0);
    expect(plan.skipped).toEqual([
      { abstract: A, base: A2, reason: "both-linked", abstractUser: "x", baseUser: "y" },
    ]);
  });

  test("two Abstract addresses on one Base address skip both", () => {
    const plan = planProfiles(
      new Map([
        [A, A2],
        [a(2), A2],
      ]),
      [profile(1, A)],
    );
    expect(plan.applied.size).toBe(0);
    expect(plan.skipped.map((s) => s.reason)).toEqual(["shared-target", "shared-target"]);
  });
});

describe("planTokenRows", () => {
  test("moves old-address rows and drops the new-address twin of a pinned token", () => {
    const map = new Map([[A, A2]]);
    const plan = planTokenRows(map, [
      { id: 1, address: A, tokenId: 10 },
      { id: 2, address: A, tokenId: 11 },
      { id: 3, address: A2, tokenId: 10 },
      { id: 4, address: A2, tokenId: 12 },
    ]);
    expect(plan.deletes).toEqual([3]);
    expect(plan.moves).toEqual([
      { id: 1, address: A2 },
      { id: 2, address: A2 },
    ]);
  });
});

describe("planLists", () => {
  test("moves lists and keeps one whose profile slug the new address already uses", () => {
    const plan = planLists(new Map([[A, A2]]), [
      { id: 1, profileAddress: A, profileSlug: "haves" },
      { id: 2, profileAddress: A, profileSlug: "wants" },
      { id: 3, profileAddress: A, profileSlug: null },
      { id: 4, profileAddress: A2, profileSlug: "haves" },
    ]);
    expect(plan.moves).toEqual([
      { id: 2, address: A2 },
      { id: 3, address: A2 },
    ]);
    expect(plan.conflicts).toEqual([{ id: 1, address: A, slug: "haves" }]);
  });
});

describe("rewriteAddresses", () => {
  test("replaces mapped addresses in place and reports no change as null", () => {
    const map = new Map([[A, A2]]);
    expect(rewriteAddresses(map, [a(5), A])).toEqual([a(5), A2]);
    expect(rewriteAddresses(map, [a(5)])).toBeNull();
  });
});

describe("sessionAction", () => {
  test("covers every case", () => {
    expect(sessionAction({ sealed: true, opened: true, targetTaken: false })).toBe("reseal");
    expect(sessionAction({ sealed: true, opened: false, targetTaken: false })).toBe("dead");
    expect(sessionAction({ sealed: false, opened: false, targetTaken: false })).toBe("move");
    expect(sessionAction({ sealed: true, opened: true, targetTaken: true })).toBe("taken");
  });
});
