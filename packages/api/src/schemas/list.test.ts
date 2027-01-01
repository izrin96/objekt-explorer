import { describe, expect, test } from "bun:test";

import {
  copyListInputSchema,
  createListInputSchema,
  editListInputSchema,
  listEntriesOutputSchema,
  listPreviewsInputSchema,
  listTypeSchema,
  needsTradeHandle,
  setCountInputSchema,
  setNoteInputSchema,
  setVersionInputSchema,
  slugPreviewInputSchema,
  takesVersion,
} from "./list";

const base = {
  name: "x",
  linkedListId: null,
  profileAddress: null,
  description: null,
  currency: null,
};

const editBase = {
  slug: "abc",
  name: "x",
  gridColumns: null,
  profileAddress: null,
  description: null,
  currency: null,
  hideSerial: false,
};

describe("createListInputSchema", () => {
  test("no listType is a general list", () => {
    expect(createListInputSchema.parse(base).listType).toBe("general");
  });

  test("a want list that leaves Open to out is open to swaps and buying", () => {
    expect(createListInputSchema.parse({ ...base, listType: "want" })).toMatchObject({
      matchSale: true,
      matchHave: true,
    });
  });
});

describe("list description", () => {
  test("is cleaned on create, copy and edit", () => {
    const description = "\n  WTT only\r\n\n\n\ndm me  \n";
    expect(createListInputSchema.parse({ ...base, description }).description).toBe(
      "  WTT only\n\n\n\ndm me",
    );
    expect(copyListInputSchema.parse({ ...base, sourceSlug: "abc", description }).description).toBe(
      "  WTT only\n\n\n\ndm me",
    );
    const edited = editListInputSchema.parse({ ...editBase, description });
    expect(edited.description).toBe("  WTT only\n\n\n\ndm me");
  });

  test("blank text is no description, and null stays null", () => {
    expect(createListInputSchema.parse({ ...base, description: " \n " }).description).toBeNull();
    expect(createListInputSchema.parse(base).description).toBeNull();
  });

  test("the 5000 limit still applies to what is sent", () => {
    const long = "a".repeat(5001);
    expect(createListInputSchema.safeParse({ ...base, description: long }).success).toBe(false);
  });
});

describe("copyListInputSchema", () => {
  test("takes the source slug beside the new list's fields", () => {
    const input = { ...base, sourceSlug: "abc", listType: "sale" };
    expect(copyListInputSchema.parse(input)).toMatchObject({ sourceSlug: "abc", listType: "sale" });
  });
});

describe("listPreviewsInputSchema", () => {
  test("takes the array /rpc sends", () => {
    expect(listPreviewsInputSchema.parse({ slugs: ["a", "b"] })).toEqual({ slugs: ["a", "b"] });
  });

  test("takes one query-string value as a one-slug array", () => {
    expect(listPreviewsInputSchema.parse({ slugs: "a" })).toEqual({ slugs: ["a"] });
  });
});

describe("slugPreviewInputSchema", () => {
  test("takes a name the edit form would save", () => {
    expect(slugPreviewInputSchema.parse({ slug: "abc", name: "My List" }).name).toBe("My List");
  });

  test("refuses an empty name and one longer than a list name may be", () => {
    expect(slugPreviewInputSchema.safeParse({ slug: "abc", name: "" }).success).toBe(false);
    expect(slugPreviewInputSchema.safeParse({ slug: "abc", name: "a".repeat(257) }).success).toBe(
      false,
    );
  });
});

describe("needsTradeHandle", () => {
  const ADDRESS = "0xabc0000000000000000000000000000000000001";
  const unboundWant = {
    listType: "want" as const,
    isProfileBind: false,
    discoverable: true,
    profileAddress: null,
    linkedList: null,
  };

  test("an unbound want list on Trade needs its owner's handle", () => {
    expect(needsTradeHandle(unboundWant)).toBe(true);
    expect(needsTradeHandle({ ...unboundWant, linkedList: { profileAddress: null } })).toBe(true);
  });

  test("a list with an address of its own does not", () => {
    expect(
      needsTradeHandle({
        ...unboundWant,
        listType: "have",
        isProfileBind: true,
        profileAddress: ADDRESS,
      }),
    ).toBe(false);
  });

  test("a want list linked to a list with an address does not", () => {
    expect(needsTradeHandle({ ...unboundWant, linkedList: { profileAddress: ADDRESS } })).toBe(
      false,
    );
  });

  test("a list off Trade does not", () => {
    expect(needsTradeHandle({ ...unboundWant, discoverable: false })).toBe(false);
    expect(needsTradeHandle({ ...unboundWant, discoverable: null })).toBe(false);
  });

  test("a list that can't be on Trade does not, whatever its switch says", () => {
    expect(needsTradeHandle({ ...unboundWant, listType: "have" })).toBe(false);
    expect(needsTradeHandle({ ...unboundWant, listType: "general" })).toBe(false);
  });
});

describe("setCountInputSchema", () => {
  const base = { slug: "abc", collectionSlugs: ["a"], count: 3 };
  const takes = (over: object) => setCountInputSchema.safeParse({ ...base, ...over }).success;
  const slugs = (n: number) => Array.from({ length: n }, (_, i) => `c${i}`);

  test("a count is 1 to 20", () => {
    expect([0, 1, 20, 21, 1.5].map((count) => takes({ count }))).toEqual([
      false,
      true,
      true,
      false,
      false,
    ]);
  });

  test("takes 1 to 500 collections", () => {
    expect([0, 1, 500, 501].map((n) => takes({ collectionSlugs: slugs(n) }))).toEqual([
      false,
      true,
      true,
      false,
    ]);
  });

  test("a tab from before versions sends Any tiles alone", () => {
    expect(setCountInputSchema.parse(base)).toMatchObject({ original: [], reprint: [] });
  });

  test("takes tiles of one version with no Any tile", () => {
    expect(takes({ collectionSlugs: [], reprint: ["a"] })).toBe(true);
  });

  test("500 is for the collections, not the tiles", () => {
    expect(takes({ original: ["a"], reprint: ["a"] })).toBe(true);
    expect(takes({ collectionSlugs: slugs(500), original: ["x"] })).toBe(false);
  });

  test("can turn the switch on, never off", () => {
    expect(takes({ removeOnReceive: true })).toBe(true);
    expect(takes({ removeOnReceive: false })).toBe(false);
  });
});

describe("setNoteInputSchema", () => {
  const parse = (note: string) =>
    setNoteInputSchema.safeParse({ slug: "abc", entryIds: [1], note });

  test("a note is trimmed, and a blank one is none", () => {
    expect(parse(" small dent ").data?.note).toBe("small dent");
    expect(parse("  ").data?.note).toBeNull();
    expect(parse("").data?.note).toBeNull();
  });

  test("takes 255 characters after trimming, not 256", () => {
    expect(parse(` ${"a".repeat(255)} `).success).toBe(true);
    expect(parse("a".repeat(256)).success).toBe(false);
  });

  test("takes no NUL", () => {
    expect(parse("a\0b").success).toBe(false);
  });
});

describe("listEntriesOutputSchema", () => {
  test("a hidden-serial entry says it is a reprint and still has no serial", () => {
    const entry = {
      id: "1",
      createdAt: "2026-01-01T00:00:00.000Z",
      slug: "atom01-jiwoo-107z",
      collectionId: "Atom01 JiWoo 107Z",
      season: "Atom01",
      member: "JiWoo",
      members: ["JiWoo"],
      artist: "triples",
      collectionNo: "107Z",
      class: "First",
      thumbnailImage: "thumb",
      frontImage: "front",
      backImage: "back",
      backgroundColor: "#ffffff",
      textColor: "#000000",
      onOffline: "online",
      bandImageUrl: null,
      frontMedia: null,
      hasAudio: false,
      entryId: 1,
      price: null,
      isQyop: false,
      note: null,
      ratio: null,
      transferable: true,
      reprint: true,
    };
    const [hidden] = listEntriesOutputSchema.parse([entry]);
    expect(hidden?.reprint).toBe(true);
    expect(hidden).not.toHaveProperty("serial");

    const [wanted] = listEntriesOutputSchema.parse([{ ...entry, version: "original" }]);
    expect(wanted?.version).toBe("original");
    expect(hidden).not.toHaveProperty("version");
  });
});

describe("setVersionInputSchema", () => {
  const base = { slug: "abc", collectionSlugs: ["a"] };
  const takes = (over: object) => setVersionInputSchema.safeParse({ ...base, ...over }).success;

  test("takes one version, null being Any, or a count of each", () => {
    expect(setVersionInputSchema.parse({ ...base, version: null })).toEqual({
      ...base,
      version: null,
    });
    expect(setVersionInputSchema.parse({ ...base, original: 1, reprint: 2 })).toEqual({
      ...base,
      original: 1,
      reprint: 2,
    });
    expect([{}, { original: 1 }, { original: 0, reprint: 1 }].map(takes)).toEqual([
      false,
      false,
      false,
    ]);
  });
});

describe("takesVersion", () => {
  test("is true only for a sale list not bound to a profile", () => {
    const taking = listTypeSchema.options.flatMap((type) =>
      [true, false].filter((bound) => takesVersion(type, bound)).map((bound) => [type, bound]),
    );
    expect(taking).toEqual([["sale", false]]);
  });
});
