import { describe, expect, test } from "bun:test";

import type { IndexedObjekt } from "@repo/lib/types/objekt";

import { shapeArtistRows, shapeRows } from "./collection-shape";

const row = (): IndexedObjekt =>
  ({
    id: "019a-uuid",
    slug: "atom02-haseul-360z",
    originalFrontImage: "https://cosmo/front",
    originalBackImage: "https://cosmo/back",
    frontImage: "https://media/front",
  }) as unknown as IndexedObjekt;

describe("shapeRows", () => {
  test("keeps every field when both are asked for", () => {
    const rows = [row()];
    expect(shapeRows(rows, { originals: true, ids: true }).collections).toEqual([row()]);
  });

  test("drops the Cosmo URLs for originals: false", () => {
    const [shaped] = shapeRows([row()], { originals: false, ids: true }).collections;
    expect(shaped).not.toHaveProperty("originalFrontImage");
    expect(shaped).not.toHaveProperty("originalBackImage");
    expect(shaped).toHaveProperty("id", "019a-uuid");
  });

  test("drops the id for ids: false and keeps the slug", () => {
    const [shaped] = shapeRows([row()], { originals: false, ids: false }).collections;
    expect(shaped).not.toHaveProperty("id");
    expect(shaped).toHaveProperty("slug", "atom02-haseul-360z");
    expect(shaped).toHaveProperty("frontImage", "https://media/front");
  });

  test("shapes the rows it is given in place, so a cached list is copied first", () => {
    const rows = [row()];
    shapeRows(rows, { originals: true, ids: false });
    expect(rows[0]).not.toHaveProperty("id");
  });
});

describe("shapeArtistRows", () => {
  const rows = [
    { id: "3", slug: "a", artist: "triples", originalFrontImage: "f" },
    { id: "2", slug: "b", artist: "artms", originalFrontImage: "f" },
    { id: "1", slug: "c", artist: "triples", originalFrontImage: "f" },
    { id: "0", slug: "d", artist: "idntt", originalFrontImage: "f" },
  ] as unknown as IndexedObjekt[];
  const slugs = (list: { collections: { slug: string }[] }) => list.collections.map((r) => r.slug);
  const full = { originals: true, ids: true };

  test("keeps one artist's rows in their order, whatever case the artist came in", () => {
    expect(slugs(shapeArtistRows(rows, ["tripleS"], full))).toEqual(["a", "c"]);
    expect(slugs(shapeArtistRows(rows, ["artms"], full))).toEqual(["b"]);
  });

  test("keeps the rows of two artists in the source order", () => {
    expect(slugs(shapeArtistRows(rows, ["idntt", "tripleS"], full))).toEqual(["a", "c", "d"]);
  });

  test("an artist with no rows gives an empty list", () => {
    expect(shapeArtistRows([rows[0]!], ["artms"], full).collections).toEqual([]);
  });

  test("leaves the source rows whole after shaping", () => {
    const before = structuredClone(rows);
    const shaped = shapeArtistRows(rows, ["tripleS"], { originals: false, ids: false });
    expect(shaped.collections[0]).not.toHaveProperty("id");
    expect(shaped.collections[0]).not.toHaveProperty("originalFrontImage");
    expect(rows).toEqual(before);
  });
});
