import { describe, expect, test } from "bun:test";

import type { OwnedCopy } from "@repo/api/schemas/objekts";
import type { IndexedObjekt } from "@repo/lib/types/objekt";
import { replaceEqualDeep } from "@tanstack/react-query";

import { joinOwned, joinOwnedPages } from "./owned-join";

const collection = (slug: string) =>
  ({ id: `uuid-${slug}`, slug, collectionId: "201Z" }) as unknown as IndexedObjekt;

const copy = (id: string, slug: string): OwnedCopy => ({
  id,
  slug,
  serial: 7,
  receivedAt: "2026-11-01T00:00:00.000Z",
  mintedAt: "2026-10-01T00:00:00.000Z",
  transferable: true,
});

describe("joinOwned", () => {
  test("gives each copy its collection's fields, with the token id as id", () => {
    const { objekts, missing } = joinOwned([copy("123", "a")], [collection("a")]);
    expect(missing).toEqual([]);
    expect(objekts).toEqual([
      {
        ...collection("a"),
        id: "123",
        tokenId: "123",
        serial: 7,
        receivedAt: "2026-11-01T00:00:00.000Z",
        mintedAt: "2026-10-01T00:00:00.000Z",
        transferable: true,
      },
    ]);
  });

  test("keeps the copies' order and every copy of one collection", () => {
    const { objekts } = joinOwned(
      [copy("3", "b"), copy("2", "a"), copy("1", "b")],
      [collection("a"), collection("b")],
    );
    expect(objekts.map((objekt) => objekt.id)).toEqual(["3", "2", "1"]);
  });

  test("names a slug the catalogue lacks once, and leaves its copies out", () => {
    const { objekts, missing } = joinOwned(
      [copy("1", "new"), copy("2", "a"), copy("3", "new")],
      [collection("a")],
    );
    expect(objekts.map((objekt) => objekt.id)).toEqual(["2"]);
    expect(missing).toEqual(["new"]);
  });

  test("does not change the catalogue entries", () => {
    const entry = collection("a");
    joinOwned([copy("1", "a")], [entry]);
    expect(entry.id).toBe("uuid-a");
  });
});

describe("joinOwnedPages", () => {
  test("joins every page in order and gathers the missing slugs once", () => {
    const catalogue = [collection("a"), collection("b")];
    const { objekts, missing } = joinOwnedPages(
      [{ copies: [copy("3", "a"), copy("2", "x")] }, { copies: [copy("1", "b"), copy("0", "x")] }],
      catalogue,
    );
    expect(objekts.map((objekt) => objekt.id)).toEqual(["3", "1"]);
    expect(missing).toEqual(["x"]);
  });

  test("reuses a page's join while the catalogue is the same, and joins it again for a new one", () => {
    const page = { copies: [copy("1", "a")] };
    const first = [collection("a")];
    const once = joinOwnedPages([page], first).objekts[0];
    expect(joinOwnedPages([page], first).objekts[0]).toBe(once);
    expect(joinOwnedPages([page], [collection("a")]).objekts[0]).not.toBe(once);
  });

  test("reuses it for a new read with the same rows, which the query's sharing keeps", () => {
    const catalogue = [collection("a")];
    const read = (requestedAt: number) => [{ copies: [copy("1", "a")], requestedAt }];
    const before = read(1);
    const after = replaceEqualDeep(before, read(2));
    expect(after[0]).not.toBe(before[0]);
    const once = joinOwnedPages(before, catalogue).objekts[0];
    expect(joinOwnedPages(after, catalogue).objekts[0]).toBe(once);
  });
});
