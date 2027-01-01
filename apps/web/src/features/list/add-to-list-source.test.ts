import { describe, expect, test } from "bun:test";

import { addToListInputSchema, type AddSource, type PublicList } from "@repo/api/schemas/list";
import type { OwnedObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import {
  type AddableObjekt,
  addToListInput,
  currencyChanges,
  groupLists,
  isListDisabled,
  pickableCopies,
  pickedCopyCount,
  pickerLists,
  previewRows,
  toggleUnpicked,
  toSource,
  wantVersionOffer,
} from "./add-to-list-source";

const collection = (slug: string) => fromPartial<AddableObjekt>({ id: slug, slug });
const token = (slug: string, serial: number) =>
  fromPartial<OwnedObjekt>({
    id: `${slug}-${serial}`,
    slug,
    serial,
    tokenId: `${slug}-${serial}`,
  });
const entry = (slug: string, entryId: number) =>
  fromPartial<AddableObjekt>({ id: String(entryId), slug, entryId });

const HERE = "0xAbC";
const bound = { isProfileBind: true, profileAddress: "0xabc", listType: "have" as const };
const boundElsewhere = { isProfileBind: true, profileAddress: "0xdef", listType: "have" as const };
const unbound = { isProfileBind: false, profileAddress: null, listType: "have" as const };

const a1 = token("a", 1);
const a7 = token("a", 7);
const b3 = token("b", 3);

describe("toSource", () => {
  test("an unbound list takes collections", () => {
    expect(toSource(unbound, { objekts: [a1, collection("b")] }, { address: HERE })).toEqual({
      from: { type: "collections", slugs: ["a", "b"] },
      dropped: 0,
      untransferable: 0,
    });
  });

  test("an unbound list that still names this profile takes collections", () => {
    const named = {
      isProfileBind: false,
      profileAddress: "0xabc",
      listType: "have" as const,
    };
    expect(toSource(named, { objekts: [a1] }, { address: HERE })).toEqual({
      from: { type: "collections", slugs: ["a"] },
      dropped: 0,
      untransferable: 0,
    });
  });

  test("a list bound to another profile takes collections, its owner's copies", () => {
    const expected = {
      from: { type: "collections" as const, slugs: ["a", "b"] },
      dropped: 0,
      untransferable: 0,
    };
    expect(toSource(boundElsewhere, { objekts: [a1, b3] }, { address: HERE })).toEqual(expected);
    expect(toSource(bound, { objekts: [a1, b3] }, {})).toEqual(expected);
  });

  test("a combined card with every copy loaded sends the copies shown", () => {
    const target = { objekts: [a1, collection("c")], combined: true, copies: [a1, a7, b3] };
    expect(toSource(bound, target, { address: HERE })).toEqual({
      from: { type: "objekts", tokenIds: [a1.tokenId, a7.tokenId] },
      dropped: 1,
      untransferable: 0,
    });
  });

  test("a combined card with copies still to load sends its collection", () => {
    const partial = { objekts: [a1], combined: true, copies: [a1, a7], copiesPartial: true };
    const expected = {
      from: { type: "collections" as const, slugs: ["a"] },
      dropped: 0,
      untransferable: 0,
    };
    expect(toSource(bound, partial, { address: HERE })).toEqual(expected);
    expect(toSource(bound, { objekts: [a1], combined: true }, { address: HERE })).toEqual(expected);
    expect(toSource(bound, partial, { address: HERE, unpicked: new Set(["gone"]) })).toEqual(
      expected,
    );
  });

  test("a combined card narrowed to one version sends only that version's copies, still loading or not", () => {
    const reprints = [a7, token("a", 1270)];
    for (const copiesPartial of [false, true]) {
      const target = {
        objekts: [a7],
        combined: true,
        copies: reprints,
        copiesPartial,
        oneVersion: true,
      };
      expect(toSource(bound, target, { address: HERE })).toEqual({
        from: { type: "objekts", tokenIds: ["a-7", "a-1270"] },
        dropped: 0,
        untransferable: 0,
      });
    }
  });

  test("a bound target leaves untransferable copies out of tokenIds", () => {
    const gridded = fromPartial<OwnedObjekt>({ ...a7, transferable: false });
    const target = { objekts: [a1, gridded, b3], combined: true, copies: [a1, gridded, b3] };
    expect(toSource(bound, target, { address: HERE })).toEqual({
      from: { type: "objekts", tokenIds: [a1.tokenId, b3.tokenId] },
      dropped: 0,
      untransferable: 1,
    });
  });

  test("only untransferable copies picked sends nothing", () => {
    const gridded = fromPartial<OwnedObjekt>({ ...a7, transferable: false });
    expect(toSource(bound, { objekts: [gridded] }, { address: HERE })).toBeNull();
  });

  test("a combined card with a serial unticked sends the rest of its copies", () => {
    const target = { objekts: [a1], combined: true, copies: [a1, a7, b3], copiesPartial: true };
    expect(toSource(bound, target, { address: HERE, unpicked: new Set([a1.tokenId]) })).toEqual({
      from: { type: "objekts", tokenIds: [a7.tokenId] },
      dropped: 0,
      untransferable: 0,
    });
  });

  test("single tokens with nothing unticked send each token", () => {
    expect(toSource(bound, { objekts: [a1, a7, collection("c")] }, { address: HERE })).toEqual({
      from: { type: "objekts", tokenIds: [a1.tokenId, a7.tokenId] },
      dropped: 1,
      untransferable: 0,
    });
  });

  test("single tokens drop the unowned and the unticked", () => {
    const target = { objekts: [a1, a7, collection("c")] };
    expect(toSource(bound, target, { address: HERE, unpicked: new Set([a7.tokenId]) })).toEqual({
      from: { type: "objekts", tokenIds: [a1.tokenId] },
      dropped: 1,
      untransferable: 0,
    });
  });

  test("a list hiding serials hands out its entries", () => {
    const target = { objekts: [entry("a", 4), collection("b")] };
    expect(toSource(bound, target, { address: HERE, sourceList: "hidden" })).toEqual({
      from: { type: "list", slug: "hidden", entryIds: [4] },
      dropped: 1,
      untransferable: 0,
    });
  });

  test("nothing left to add", () => {
    expect(
      toSource(bound, { objekts: [a1] }, { address: HERE, unpicked: new Set([a1.tokenId]) }),
    ).toBeNull();
    expect(
      toSource(bound, { objekts: [collection("b")] }, { address: HERE, sourceList: "hidden" }),
    ).toBeNull();
  });
});

describe("toSource versions", () => {
  const sale = { isProfileBind: false, profileAddress: null, listType: "sale" as const };
  const sold = { artist: "triples", season: "Atom01", onOffline: "online" } as const;
  const copy = (serial: number, reprint = false, over: object = {}) =>
    fromPartial<OwnedObjekt>({
      ...token("a", serial),
      ...sold,
      transferable: true,
      ...(reprint && { reprint: true as const }),
      ...over,
    });
  const versions = (
    target: Parameters<typeof toSource>[1],
    list: Parameters<typeof toSource>[0] = sale,
  ) => {
    const from = toSource(list, target, { address: HERE })?.from;
    return from?.type === "collections" ? from.versions : undefined;
  };

  test("a reprint adds RS, an original and a collection add none", () => {
    const whole = fromPartial<AddableObjekt>({ id: "a", slug: "a", ...sold });
    expect(versions({ objekts: [copy(1270, true), copy(12), whole] })).toEqual([
      "reprint",
      null,
      null,
    ]);
  });

  test("an RS entry adds RS", () => {
    const rs = fromPartial<AddableObjekt>({ slug: "a", entryId: 1, version: "reprint", ...sold });
    expect(versions({ objekts: [rs] })).toEqual(["reprint"]);
  });

  test("a season never sold again adds none", () => {
    expect(versions({ objekts: [copy(1, true, { season: "Cream02" })] })).toEqual([null]);
  });

  test("a combined tile adds RS only when every copy is a reprint", () => {
    const front = copy(1270, true);
    const tile = (copies: OwnedObjekt[]) => ({ objekts: [front], combined: true, copies });
    expect(versions(tile([front, copy(1271, true)]))).toEqual(["reprint"]);
    expect(versions(tile([front, copy(12)]))).toEqual([null]);
  });

  test("copies still to load leave a combined tile unsaid, unless the filter narrowed them", () => {
    const front = copy(1270, true);
    const target = { objekts: [front], combined: true, copies: [front], copiesPartial: true };
    expect(versions(target)).toEqual([null]);
    expect(versions({ ...target, oneVersion: true })).toEqual(["reprint"]);
  });

  test("a combined tile with no copies loaded goes by the objekt it passes", () => {
    expect(versions({ objekts: [copy(1270, true)], combined: true })).toEqual(["reprint"]);
    expect(versions({ objekts: [copy(12)], combined: true })).toEqual([null]);
  });

  test("want, have, general and bound lists are sent no versions", () => {
    const target = { objekts: [copy(1270, true)] };
    for (const listType of ["want", "have", "general"] as const) {
      expect(versions(target, { ...sale, listType })).toBeUndefined();
    }
    const elsewhere = toSource({ ...boundElsewhere, listType: "sale" }, target, { address: HERE });
    expect(elsewhere?.from).toEqual({ type: "collections", slugs: ["a"] });
  });
});

describe("groupLists", () => {
  const list = (slug: string, profileAddress: string | null, isProfileBind = true) => ({
    slug,
    isProfileBind: isProfileBind && profileAddress !== null,
    profileAddress,
  });

  test("unbound first, then a group per profile, this page's profile leading", () => {
    const lists = [
      list("other-have", "0xDEF"),
      list("want", null),
      list("named-general", "0xabc", false),
      { slug: "bound-nowhere", isProfileBind: true, profileAddress: null },
      list("here-have", "0xabc"),
      list("other-sale", "0xdef"),
      list("here-sale", "0xABC"),
    ];
    const { unbound, bound } = groupLists(lists, HERE);
    expect(unbound.map((l) => l.slug)).toEqual(["want", "named-general", "bound-nowhere"]);
    expect(bound.map((g) => [g.address, g.lists.map((l) => l.slug)])).toEqual([
      ["0xabc", ["here-have", "here-sale"]],
      ["0xdef", ["other-have", "other-sale"]],
    ]);
  });
});

type PickerList = Pick<PublicList, "slug" | "listType" | "isProfileBind" | "profileAddress">;
const pickerList = (
  slug: string,
  listType: PublicList["listType"],
  profileAddress: string | null,
): PickerList => ({ slug, listType, isProfileBind: profileAddress !== null, profileAddress });

describe("pickerLists", () => {
  const lists = [
    pickerList("sale-a", "sale", "0xAAA"),
    pickerList("sale-b", "sale", "0xbbb"),
    pickerList("sale-unbound", "sale", null),
    pickerList("have-a", "have", "0xaaa"),
    pickerList("want-b", "want", "0xbbb"),
  ];
  const slugs = (picked: PickerList[]) => picked.map((l) => l.slug);

  test("without saleOnly every list stays, the same array", () => {
    expect(pickerLists(lists, undefined)).toBe(lists);
  });

  test("saleOnly with no profiles keeps only bound sale lists", () => {
    expect(slugs(pickerLists(lists, { profiles: null }))).toEqual(["sale-a", "sale-b"]);
  });

  test("saleOnly with profiles keeps the sale lists bound to them, in any letter case", () => {
    expect(slugs(pickerLists(lists, { profiles: ["0xaaa"] }))).toEqual(["sale-a"]);
    expect(slugs(pickerLists(lists, { profiles: ["0xBBB", "0xAaA"] }))).toEqual([
      "sale-a",
      "sale-b",
    ]);
  });

  test("a bound sale list with no address is dropped when profiles are set", () => {
    const noAddress = { ...pickerList("sale-x", "sale", null), isProfileBind: true };
    expect(slugs(pickerLists([noAddress], { profiles: ["0xaaa"] }))).toEqual([]);
    expect(slugs(pickerLists([noAddress], { profiles: null }))).toEqual(["sale-x"]);
  });
});

describe("isListDisabled", () => {
  const unowned = { objekts: [collection("c")] };
  const owned = { objekts: [collection("c"), a1] };

  test("an unbound list is never disabled", () => {
    expect(isListDisabled(unbound, unowned, { address: HERE, sourceList: undefined })).toBe(false);
  });

  test("a list bound to another profile is never disabled", () => {
    expect(isListDisabled(boundElsewhere, unowned, { address: HERE, sourceList: undefined })).toBe(
      false,
    );
  });

  test("a list bound here is disabled when nothing is owned and there is no source list", () => {
    expect(isListDisabled(bound, unowned, { address: HERE, sourceList: undefined })).toBe(true);
  });

  test("a source list or one owned objekt keeps it enabled", () => {
    expect(isListDisabled(bound, unowned, { address: HERE, sourceList: "hidden" })).toBe(false);
    expect(isListDisabled(bound, owned, { address: HERE, sourceList: undefined })).toBe(false);
  });
});

describe("currencyChanges", () => {
  const list = (slug: string, currency: string | null) => ({ slug, currency });
  const krw = list("krw", "KRW");
  const lists = [krw, list("krw-2", "KRW"), list("usd", "USD"), list("plain", null)];

  test("the same currency does not change", () => {
    expect(currencyChanges(lists, krw, "krw-2")).toBe(false);
  });

  test("a different currency changes", () => {
    expect(currencyChanges(lists, krw, "usd")).toBe(true);
  });

  test("nothing selected: an unpriced next does not change, a priced one does", () => {
    expect(currencyChanges(lists, undefined, "plain")).toBe(false);
    expect(currencyChanges(lists, undefined, "usd")).toBe(true);
  });

  test("an unknown or null next counts as no currency", () => {
    expect(currencyChanges(lists, undefined, "missing")).toBe(false);
    expect(currencyChanges(lists, undefined, null)).toBe(false);
    expect(currencyChanges(lists, krw, "missing")).toBe(true);
    expect(currencyChanges(lists, krw, null)).toBe(true);
  });
});

describe("toggleUnpicked", () => {
  test("adds a missing id and removes a present one", () => {
    expect([...toggleUnpicked(new Set(["a"]), "b")]).toEqual(["a", "b"]);
    expect([...toggleUnpicked(new Set(["a", "b"]), "a")]).toEqual(["b"]);
  });

  test("never changes the set it was given", () => {
    const given = new Set(["a"]);
    toggleUnpicked(given, "b");
    toggleUnpicked(given, "a");
    expect([...given]).toEqual(["a"]);
  });
});

describe("pickableCopies", () => {
  test("a combined card offers its loaded copies; a list hiding serials offers none", () => {
    const target = { objekts: [a1], combined: true, copies: [a1, a7, b3] };
    expect(pickableCopies(target, undefined)).toEqual([a1, a7]);
    expect(pickableCopies(target, "hidden")).toEqual([]);
  });
});

describe("previewRows", () => {
  test("one row per collection, copies by serial", () => {
    expect(previewRows([a7, a1, b3], [a7, a1, b3])).toEqual([
      { objekt: a7, copies: [a1, a7] },
      { objekt: b3, copies: [b3] },
    ]);
  });
});

describe("addToListInput", () => {
  const base = {
    slug: "my-list",
    skipDups: true,
    from: fromPartial<AddSource>({ type: "collections", slugs: ["a"] }),
    isSale: true,
    isQyop: false,
    price: null as number | null,
    note: "",
  };
  const build = (over: Partial<typeof base> = {}) => {
    const input = addToListInput({ ...base, ...over });
    addToListInputSchema.parse(input);
    return input;
  };

  test("a non-sale body has no sale keys, whatever was typed", () => {
    const input = build({ isSale: false, isQyop: true, price: 5, note: "hi" });
    expect(input).not.toHaveProperty("isQyop");
    expect(input).not.toHaveProperty("price");
    expect(input).not.toHaveProperty("note");
  });

  test("two copies of a ticked card are one collection, unless duplicates are wanted", () => {
    const from = fromPartial<AddSource>({ type: "collections", slugs: ["a", "b", "a"] });
    expect(build({ from }).from).toEqual({ type: "collections", slugs: ["a", "b"] });
    expect(build({ from, skipDups: false }).from).toEqual(from);
  });

  test("Skip duplicates drops a repeat of the same version only", () => {
    const from = fromPartial<AddSource>({
      type: "collections",
      slugs: ["a", "a", "a", "b"],
      versions: [null, "reprint", "reprint", null],
    });
    expect(build({ from }).from).toEqual({
      type: "collections",
      slugs: ["a", "a", "b"],
      versions: [null, "reprint", null],
    });
    expect(build({ from, skipDups: false }).from).toEqual(from);
  });

  test("a sale price goes as typed", () => {
    expect(build({ price: 12.5 })).toMatchObject({ price: 12.5, isQyop: false });
  });

  test("a price of 0 or none goes as null", () => {
    expect(build({ price: 0 }).price).toBeNull();
    expect(build({ price: null }).price).toBeNull();
  });

  test("QYOP drops the price", () => {
    expect(build({ isQyop: true, price: 12.5 })).toMatchObject({ price: null, isQyop: true });
  });

  test("the note is trimmed, and null when only spaces", () => {
    expect(build({ note: "  hi " }).note).toBe("hi");
    expect(build({ note: "   " }).note).toBeNull();
  });

  test("from passes through for each kind", () => {
    const sources: AddSource[] = [
      { type: "objekts", tokenIds: ["1", "2"] },
      { type: "collections", slugs: ["a", "b"] },
      { type: "list", slug: "other", entryIds: [3, 4] },
    ];
    for (const from of sources) expect(build({ from }).from).toEqual(from);
  });

  test("slug and skipDups pass through", () => {
    expect(build({ slug: "x", skipDups: false })).toMatchObject({ slug: "x", skipDups: false });
  });
});

describe("pickedCopyCount", () => {
  const gridded = fromPartial<OwnedObjekt>({ ...a7, transferable: false });

  test("counts the copies still ticked", () => {
    expect(pickedCopyCount([a1, a7, b3], new Set([a7.tokenId]))).toBe(2);
  });

  test("leaves a refused copy out, ticked or not", () => {
    expect(pickedCopyCount([a1, gridded, b3], new Set())).toBe(2);
    expect(pickedCopyCount([gridded], new Set())).toBe(0);
  });
});

describe("adding to a want list", () => {
  const want = { isProfileBind: false, profileAddress: null, listType: "want" as const };
  const jiwoo = fromPartial<AddableObjekt>({
    slug: "a",
    artist: "triples",
    season: "Atom01",
    onOffline: "online",
  });
  const lynn = fromPartial<AddableObjekt>({ ...jiwoo, slug: "b", season: "Cream02" });
  const from = (version?: "original" | "reprint" | null) =>
    toSource(want, { objekts: [jiwoo, lynn] }, { version })?.from;

  test("an exact version goes to the objekts that can be a reprint, null to the rest", () => {
    expect(from("original")).toMatchObject({ versions: ["original", null] });
  });

  test("Any sends no versions, also from an RS copy", () => {
    const rs = { ...jiwoo, reprint: true as const };
    expect(toSource(want, { objekts: [rs] }, {})?.from).toEqual({
      type: "collections",
      slugs: ["a"],
    });
  });

  test("the choice shows only on a want list with an objekt that can be a reprint", () => {
    expect(wantVersionOffer(want, [jiwoo, lynn, lynn])).toEqual({ addedAsAny: 1 });
    expect(wantVersionOffer(want, [lynn])).toBeNull();
    expect(wantVersionOffer({ listType: "general" }, [jiwoo])).toBeNull();
    expect(wantVersionOffer(undefined, [jiwoo])).toBeNull();
  });
});

describe("wants only", () => {
  const want = { isProfileBind: false, profileAddress: null, listType: "want" as const };
  const cream = fromPartial<AddableObjekt>({
    slug: "a",
    artist: "triples",
    season: "Cream01",
    onOffline: "online",
  });
  const atom = fromPartial<AddableObjekt>({ ...cream, slug: "b", season: "Atom02" });
  const counts = new Map([
    ["a", 2],
    ["b", 1],
  ]);
  const target = { objekts: [cream, atom], wantOnly: { counts, version: "original" as const } };

  test("only want lists are offered", () => {
    const lists = [
      pickerList("sale", "sale", "0xaaa"),
      pickerList("want", "want", null),
      pickerList("general", "general", null),
    ];
    expect(pickerLists(lists, undefined, target.wantOnly).map((l) => l.slug)).toEqual(["want"]);
  });

  test("each collection is sent as often as it is needed, with topUp", () => {
    const from = toSource(want, target, {})!.from;
    expect(from).toEqual({ type: "collections", slugs: ["a", "a", "b"] });
    const input = addToListInput({
      slug: "w",
      skipDups: true,
      topUp: true,
      from,
      isSale: false,
      isQyop: false,
      price: null,
      note: "",
    });
    expect(addToListInputSchema.parse(input)).toMatchObject({ topUp: true, from });
  });

  test("a starting version goes to a collection with reprints, none to one without", () => {
    expect(toSource(want, target, { version: "original" })!.from).toMatchObject({
      versions: ["original", "original", null],
    });
    expect(wantVersionOffer(want, [atom])).toBeNull();
    expect(toSource(want, target, {})!.from).not.toHaveProperty("versions");
  });
});
