import { describe, expect, test } from "bun:test";

import { reportInputSchema, reportPostSchema } from "../schemas/moderation";
import { flagsOf } from "../schemas/open-to";
import { namedListVerdict, type SnapshotList, postSnapshot } from "./report-post";

const base = {
  userId: "rin",
  linkedListId: null,
  takesSwaps: false,
  ...flagsOf("both"),
  description: null,
  discoverable: true,
  isProfileBind: true,
} satisfies Partial<SnapshotList>;

const doubles: SnapshotList = {
  ...base,
  id: 10,
  listType: "have",
  name: "doubles",
  slug: "dbl",
  linkedListId: 11,
  description: "  first line\n\n",
};
const wants: SnapshotList = {
  ...base,
  id: 11,
  listType: "want",
  name: "wants",
  slug: "wnt",
  linkedListId: 10,
  isProfileBind: false,
  ...flagsOf("swaps"),
};

describe("postSnapshot", () => {
  test("a WTT pair named by its want half resolves to the post, anchor first", () => {
    expect(postSnapshot([wants, doubles], 11)).toEqual({
      listId: 10,
      linkedListId: 11,
      name: null,
      lists: [
        { id: 10, type: "have", name: "doubles", slug: "dbl", description: "  first line" },
        { id: 11, type: "want", name: "wants", slug: "wnt", description: null },
      ],
      tags: ["wtt"],
      onTrade: true,
    });
  });

  test("a post read from its row keeps the row as postId", () => {
    const snapshot = postSnapshot([doubles, wants], 10, 1000123);
    expect(snapshot?.postId).toBe(1000123);
    expect(snapshot?.listId).toBe(10);
    expect(reportPostSchema.parse(snapshot)).toEqual(snapshot!);
  });

  test("a snapshot filed before posts had ids, with no postId, still parses", () => {
    const old = postSnapshot([doubles, wants], 10)!;
    expect("postId" in old).toBe(false);
    expect(reportPostSchema.parse(old)).toEqual(old);
  });

  test("a snapshot carries its row's name", () => {
    const snapshot = postSnapshot([doubles, wants], 10, 1000123, "Spare SeoYeons");
    expect(snapshot?.name).toBe("Spare SeoYeons");
    expect(reportPostSchema.parse(snapshot)).toEqual(snapshot!);
  });

  test("a snapshot stored before posts had names parses with none", () => {
    const { name: _, ...stored } = postSnapshot([doubles, wants], 10, 1000123)!;
    expect(reportPostSchema.parse(stored).name).toBeNull();
  });

  test("a WTS sale list on its own", () => {
    const spares: SnapshotList = {
      ...base,
      id: 20,
      listType: "sale",
      name: "spares",
      slug: "spr",
      description: "DM me",
    };
    expect(postSnapshot([spares], 20)).toEqual({
      listId: 20,
      linkedListId: null,
      name: null,
      lists: [{ id: 20, type: "sale", name: "spares", slug: "spr", description: "DM me" }],
      tags: ["wts"],
      onTrade: true,
    });
  });

  test("a want-only post open to buying", () => {
    const buying: SnapshotList = {
      ...base,
      id: 30,
      listType: "want",
      name: "buying",
      slug: "buy",
      isProfileBind: false,
      ...flagsOf("buying"),
    };
    const snapshot = postSnapshot([buying], 30);
    expect(snapshot?.tags).toEqual(["wtb"]);
    expect(snapshot?.lists).toHaveLength(1);
    expect(snapshot?.linkedListId).toBeNull();
  });

  test("a post off Trade is kept and marked so", () => {
    const off = { ...doubles, discoverable: false };
    const offWants = { ...wants, discoverable: false };
    const snapshot = postSnapshot([off, offWants], 10);
    expect(snapshot?.onTrade).toBe(false);
    expect(snapshot?.listId).toBe(10);
  });

  test("a blank description becomes null", () => {
    const blank = { ...doubles, linkedListId: null, description: " \n\u200B\n " };
    expect(postSnapshot([blank], 10)?.lists[0]?.description).toBeNull();
  });

  test("a list that is not among the rows names no post", () => {
    expect(postSnapshot([doubles], 99)).toBeNull();
  });
});

describe("reportInputSchema", () => {
  test("an input naming no post parses to the same data as before", () => {
    const old = { userId: "rin", reason: "scam", note: "paid first", tradeId: 4 };
    expect(reportInputSchema.parse(old)).toEqual({
      userId: "rin",
      reason: "scam",
      note: "paid first",
      tradeId: 4,
      share: true,
      alsoBlock: false,
    });
  });

  test("a tab of the build before this one sends { postId, postListId }: it parses to postId alone", () => {
    expect(
      reportInputSchema.parse({ userId: "rin", reason: "spam", postId: 1000123, postListId: 7 }),
    ).toEqual({ userId: "rin", reason: "spam", postId: 1000123, share: true, alsoBlock: false });
  });

  test("a tab from before post ids sends postListId alone: it is stripped, so the report names no post", () => {
    expect(reportInputSchema.parse({ userId: "rin", reason: "spam", postListId: 7 })).toEqual({
      userId: "rin",
      reason: "spam",
      share: true,
      alsoBlock: false,
    });
  });

  test("postId is a positive integer", () => {
    expect(reportInputSchema.safeParse({ userId: "rin", reason: "spam", postId: 0 }).success).toBe(
      false,
    );
  });
});

describe("namedListVerdict", () => {
  test("a list that no longer exists is dropped", () => {
    expect(namedListVerdict(undefined, "u1")).toBe("drop");
  });

  test("another account's list is refused", () => {
    expect(namedListVerdict({ userId: "u2", listType: "have" }, "u1")).toBe("refuse");
  });

  test("a list that isn't a have, want or sale list is refused", () => {
    expect(namedListVerdict({ userId: "u1", listType: "general" }, "u1")).toBe("refuse");
  });

  test("the reported account's trade list is kept", () => {
    for (const listType of ["have", "want", "sale"] as const) {
      expect(namedListVerdict({ userId: "u1", listType }, "u1")).toBe("ok");
    }
  });
});
