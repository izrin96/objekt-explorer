import { describe, expect, test } from "bun:test";

import type { ListObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { isUntransferableGroup, untransferableOf, withoutUntransferable } from "./untransferable";

const owned = (slug: string, transferable: boolean) =>
  fromPartial<ListObjekt>({ id: `${slug}-${transferable}`, slug, tokenId: slug, transferable });
const hiddenSerial = (slug: string, transferable?: boolean) =>
  fromPartial<ListObjekt>({
    id: slug,
    slug,
    ...(transferable === undefined ? {} : { transferable }),
  });
const collection = (slug: string) => fromPartial<ListObjekt>({ id: slug, slug });

describe("untransferableOf", () => {
  test("picks owned and hidden-serial entries that can't be transferred", () => {
    const a = owned("a", false);
    const b = hiddenSerial("b", false);
    const out = untransferableOf([a, owned("c", true), b]);
    expect(out).toEqual([a, b]);
  });

  test("a hidden-serial entry without the field, and a collection, are not marked", () => {
    expect(untransferableOf([hiddenSerial("a"), collection("b")])).toEqual([]);
  });
});

describe("isUntransferableGroup", () => {
  test("marks only when every copy can't be transferred", () => {
    expect(isUntransferableGroup([owned("a", false), owned("a", false)])).toBe(true);
    expect(isUntransferableGroup([owned("a", false), owned("a", true)])).toBe(false);
  });

  test("an empty group is not marked", () => {
    expect(isUntransferableGroup([])).toBe(false);
  });
});

describe("withoutUntransferable", () => {
  test("keeps a collection that still has a transferable copy", () => {
    const kept = owned("a", true);
    const out = withoutUntransferable([
      owned("a", false),
      kept,
      hiddenSerial("b"),
      collection("c"),
    ]);
    expect(out).toContain(kept);
    expect(out.map((o) => o.slug)).toEqual(["a", "b", "c"]);
  });
});
