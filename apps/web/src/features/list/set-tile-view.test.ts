import { describe, expect, test } from "bun:test";

import type { ListObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { entrySetView } from "./set-tile-view";

const slugOf = (number: number) => `atom02-lynn-${number}z`;
const entry = (
  entryId: number,
  set: Partial<NonNullable<ListObjekt["set"]>>,
  note: string | null = null,
) =>
  fromPartial<ListObjekt>({
    entryId,
    note,
    artist: "triples",
    season: "Atom02",
    member: "Lynn",
    collectionNo: `${entryId}Z`,
    slug: slugOf(entryId),
    set: { size: 2, price: null, asks: null, missing: 0, ...set },
  });

const sale = { kind: "sale", currency: "USD" } as const;
const swap = { kind: "swap", listRatio: null } as const;

describe("entrySetView", () => {
  const members = [103, 101, 102].map((id) => entry(id, { id: 1, size: 3 }));
  const slugs = (view: ReturnType<typeof entrySetView>) => view.objekts.map(({ slug }) => slug);

  test("holds every objekt, in the order of the name", () => {
    const many = Array.from({ length: 60 }, (_, i) => entry(160 - i, { id: 1, size: 60 }));
    const view = entrySetView(many, swap);

    expect(view.objekts).toHaveLength(60);
    expect(view.objekts[0]!.slug).toBe(slugOf(101));
    expect(view).toMatchObject({ rest: 0, matched: 0 });
  });

  test("puts the matches first and counts them, and the name stays", () => {
    const view = entrySetView(members, swap, { matches: new Set([slugOf(103), slugOf(999)]) });

    expect(slugs(view)).toEqual([slugOf(103), slugOf(101), slugOf(102)]);
    expect(view).toMatchObject({ matched: 1, name: "Lynn A2 101Z–103Z" });
  });

  test("marks the one that is gone", () => {
    const short = members.map((member, i) =>
      i === 0 ? entry(103, { id: 1, size: 3, missing: 1, gone: true }) : member,
    );
    expect(entrySetView(short, swap).objekts.map(({ gone }) => gone)).toEqual([
      undefined,
      undefined,
      true,
    ]);
  });

  test("names each different note once, on a sale and a have list", () => {
    const noted = ["PF only", null, "PF only "].map((note, i) =>
      entry(101 + i, { id: 1, size: 3 }, note),
    );

    expect(entrySetView(noted, sale).notes).toEqual(["PF only"]);
    expect(entrySetView(noted, swap).notes).toEqual(["PF only"]);
  });
});
