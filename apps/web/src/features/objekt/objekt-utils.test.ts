import { describe, expect, test } from "bun:test";

import type { ValidObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { getCollectionShortNo, mapObjektWithTag } from "./objekt-utils";

function objekt(extra: Partial<ValidObjekt>): ValidObjekt {
  return fromPartial({
    artist: "triples",
    member: "Kaede",
    members: ["Kaede"],
    season: "Atom01",
    class: "First",
    collectionNo: "201Z",
    ...extra,
  });
}

describe("mapObjektWithTag", () => {
  test("a member carries every alias, in the table's order", () => {
    const { tags } = mapObjektWithTag(objekt({}));
    expect(tags).toContain("kaede");
    expect(tags.filter((tag) => tag === "k" || tag === "kd")).toEqual(["k", "kd"]);
  });

  test("a unit objekt carries the aliases of each member", () => {
    const { tags } = mapObjektWithTag(objekt({ member: "a X b", members: ["SeoYeon", "JiWoo"] }));
    expect(tags).toEqual(expect.arrayContaining(["sy", "ham", "jw"]));
  });

  test("a unit objekt is found by each number, whichever x Cosmo wrote", () => {
    for (const member of ["id1 X id2", "id1 x id2"]) {
      const { tags } = mapObjektWithTag(objekt({ member, members: [member, "DoHun", "HeeJu"] }));
      expect(tags).toEqual(expect.arrayContaining(["id1", "id2", "id1xid2"]));
    }
  });

  test("an idntt season is found by its short and its full name", () => {
    const { tags } = mapObjektWithTag(objekt({ artist: "idntt", season: "Cool27" }));
    expect(tags).toEqual(expect.arrayContaining(["co27", "cool27"]));
  });
});

test("an idntt season is shortened, and one without a short name is written in full", () => {
  expect(getCollectionShortNo(objekt({ artist: "idntt", season: "Cool27" }))).toBe("Co27 201Z");
  expect(getCollectionShortNo(objekt({ artist: "idntt", season: "Warm27" }))).toBe("Warm27 201Z");
});
