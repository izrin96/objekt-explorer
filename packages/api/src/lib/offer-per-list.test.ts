import { describe, expect, test } from "bun:test";

import { anyOnBestList, perListOf } from "./offer-per-list";
import type { HeldCopy } from "./offer-sale-asks";

const SEOYEON = "seoyeon-204z";
const none = () => 0;

const entry = (
  listSlug: string,
  objektId: string | null,
  over: { hideSerial?: boolean; ratio?: number; collectionSlug?: string } = {},
) => ({ listSlug, objektId, collectionSlug: SEOYEON, hideSerial: false, ratio: null, ...over });

const held = (id: string, over: Partial<HeldCopy> = {}): HeldCopy => ({
  id,
  slug: SEOYEON,
  spare: true,
  ...over,
});

const hidden = { hideSerial: true };

describe("perListOf", () => {
  test("a collection on one list is absent, and with none on two there is nothing", () => {
    const other = { collectionSlug: "hyerin-301z" };
    const entries = [entry("doubles", "12"), entry("spares", "12"), entry("spares", "7", other)];
    const copies = [held("12"), held("7", { slug: "hyerin-301z" })];
    const perList = perListOf(entries, copies, none);
    expect(Object.keys(perList!)).toEqual(["doubles", "spares"]);
    expect(Object.keys(perList!.spares!)).toEqual([SEOYEON]);
    expect(perListOf([entry("doubles", "12"), entry("doubles", "40")], copies, none)).toBe(
      undefined,
    );
  });

  test("#12 on both is shown under both, each with its own ratio, in each list's order", () => {
    const perList = perListOf(
      [
        entry("doubles", "40", { ratio: 2 }),
        entry("doubles", "12", { ratio: 2 }),
        entry("spares", "12", { ratio: 3 }),
        entry("spares", "40"),
      ],
      [held("12"), held("40")],
      none,
    )!;
    expect(perList.doubles![SEOYEON]).toEqual({
      shown: [
        { objektId: "40", ratio: 2 },
        { objektId: "12", ratio: 2 },
      ],
      any: { copies: 2, hidden: 0, bySerial: false, ratio: 2 },
    });
    expect(perList.spares![SEOYEON]).toEqual({
      shown: [{ objektId: "12", ratio: 3 }, { objektId: "40" }],
      any: { copies: 2, hidden: 0, bySerial: false, ratioVaries: true },
    });
  });

  test("a copy on a hidden and a shown list: the hidden one has any and no ids", () => {
    const perList = perListOf(
      [entry("quiet", "12", hidden), entry("spares", "12")],
      [held("12"), held("40")],
      none,
    )!;
    expect(perList.quiet![SEOYEON]).toEqual({
      shown: [],
      any: { copies: 1, hidden: 1, bySerial: false },
    });
    expect(JSON.stringify(perList.quiet)).not.toContain('"12"');
    expect(perList.spares![SEOYEON]!.shown).toEqual([{ objektId: "12" }]);
  });

  test("each list's any copy is marked by its own copies", () => {
    const perList = perListOf(
      [entry("quiet", "12", hidden), entry("doubles", "40", hidden)],
      [held("12", { reprint: true }), held("40")],
      none,
    )!;
    expect(perList.quiet![SEOYEON]!.any?.reprint).toBe(true);
    expect(perList.doubles![SEOYEON]!.any?.reprint).toBeUndefined();
  });

  test("a hidden list with the whole collection names no copy either", () => {
    const perList = perListOf(
      [entry("quiet", null, hidden), entry("spares", "12")],
      [held("12"), held("40")],
      none,
    )!;
    expect(perList.quiet![SEOYEON]).toEqual({
      shown: [],
      any: { copies: 2, hidden: 2, bySerial: false },
    });
  });

  test("Any serial counts one post: two copies on one hidden list, a third on another", () => {
    const perList = perListOf(
      [entry("doubles", "1", hidden), entry("doubles", "2", hidden), entry("spares", "3", hidden)],
      [held("1"), held("2"), held("3")],
      none,
    )!;
    expect(perList.doubles![SEOYEON]!.any).toMatchObject({ copies: 2, hidden: 2 });
    expect(perList.spares![SEOYEON]!.any).toMatchObject({ copies: 1, hidden: 1 });
  });

  test("copies promised to other trades come off each list, as its picker takes them off", () => {
    const perList = perListOf(
      [entry("doubles", "1", hidden), entry("doubles", "2", hidden), entry("spares", "3", hidden)],
      [held("1"), held("2"), held("3")],
      (slug) => (slug === SEOYEON ? 1 : 0),
    )!;
    expect(perList.doubles![SEOYEON]!.any).toMatchObject({ copies: 1, hidden: 1 });
    expect(perList.spares![SEOYEON]!.any).toBeNull();
  });

  test("a sold copy leaves its list empty, still beside the other", () => {
    const perList = perListOf([entry("doubles", "1"), entry("spares", "3")], [held("1")], none)!;
    expect(perList.spares![SEOYEON]).toEqual({ shown: [], any: null });
  });

  test("a copy that can't be sent is shown and not counted", () => {
    const perList = perListOf(
      [entry("doubles", "1"), entry("doubles", "2"), entry("spares", "1")],
      [held("1", { spare: false }), held("2")],
      none,
    )!;
    expect(perList.doubles![SEOYEON]).toEqual({
      shown: [{ objektId: "1" }, { objektId: "2" }],
      any: { copies: 1, hidden: 0, bySerial: false },
    });
    expect(perList.spares![SEOYEON]).toEqual({ shown: [{ objektId: "1" }], any: null });
  });

  test("a whole-collection entry shows every copy once, named ones first with their own ratio", () => {
    const perList = perListOf(
      [
        entry("doubles", "2", { ratio: 5 }),
        entry("doubles", null, { ratio: 2 }),
        entry("spares", "1"),
      ],
      [held("1"), held("2")],
      none,
    )!;
    expect(perList.doubles![SEOYEON]).toEqual({
      shown: [
        { objektId: "2", ratio: 5 },
        { objektId: "1", ratio: 2 },
      ],
      any: { copies: 2, hidden: 0, bySerial: true, ratioVaries: true },
    });
  });

  test("an entry naming a copy sets its ratio, even listed after the whole collection", () => {
    const perList = perListOf(
      [
        entry("doubles", null, { ratio: 2 }),
        entry("doubles", "2", { ratio: 5 }),
        entry("spares", "1"),
      ],
      [held("1"), held("2")],
      none,
    )!;
    expect(perList.doubles![SEOYEON]!.shown).toEqual([
      { objektId: "1", ratio: 2 },
      { objektId: "2", ratio: 5 },
    ]);
  });

  test("an own 1 is told apart from one that follows the post", () => {
    const perList = perListOf(
      [entry("doubles", "1", { ratio: 1 }), entry("doubles", "2"), entry("spares", "1")],
      [held("1"), held("2")],
      none,
    )!;
    expect(perList.doubles![SEOYEON]).toEqual({
      shown: [{ objektId: "1", ratio: 1 }, { objektId: "2" }],
      any: { copies: 2, hidden: 0, bySerial: false, ratioVaries: true },
    });
  });

  test("an entry naming a copy of another collection shows nothing", () => {
    const perList = perListOf(
      [entry("doubles", "9"), entry("spares", "1")],
      [held("9", { slug: "hyerin-301z" }), held("1")],
      none,
    )!;
    expect(perList.doubles![SEOYEON]).toEqual({ shown: [], any: null });
  });
});

describe("beside a set", () => {
  const member = (listSlug: string, objektId: string, hideSerial = true) => ({
    ...entry(listSlug, objektId, { hideSerial }),
    setId: 1,
  });
  const besideSet = (kept: number, ...members: ReturnType<typeof member>[]) => ({
    members,
    keptBack: (listSlug: string) => (listSlug === "quiet" ? kept : 0),
  });
  const on = (listSlug: string, ...ids: string[]) => ids.map((id) => entry(listSlug, id, hidden));
  const copies = (...ids: string[]) => ids.map((id) => held(id));

  test("the set keeps one of two copies, sold or not", () => {
    const quiet = on("quiet", "2");
    const both = copies("1", "2");
    const free = { copies: 1, hidden: 1, listSlug: "quiet" };
    expect(anyOnBestList(quiet, both, 0, besideSet(1, member("quiet", "1")))).toEqual(free);
    expect(anyOnBestList(quiet, both, 1, besideSet(0, member("quiet", "1")))).toEqual(free);
    expect(anyOnBestList(quiet, both, 1, besideSet(1, member("quiet", "1")))).toBeNull();
  });

  test("never more than the list holds loose, as Send refuses it", () => {
    const sets = besideSet(0, member("quiet", "1"));
    expect(anyOnBestList(on("quiet", "2"), copies("1", "2"), 0, sets)?.copies).toBe(1);
  });

  test("a shown list's member leaves no copy that only any serial reaches", () => {
    const sets = besideSet(0, member("spares", "1", false));
    expect(anyOnBestList([entry("spares", "2")], copies("1", "2"), 0, sets)).toEqual({
      copies: 1,
      hidden: 0,
      listSlug: "spares",
    });
  });

  test("over two lists, the most that one can spare, and that list", () => {
    const entries = [...on("quiet", "2"), ...on("doubles", "3", "4")];
    const sets = besideSet(1, member("quiet", "1"));
    expect(anyOnBestList(entries, copies("1", "2", "3", "4"), 0, sets)).toEqual({
      copies: 2,
      hidden: 2,
      listSlug: "doubles",
    });
  });

  test("a hidden copy still counts as one only any serial reaches", () => {
    const entries = [...on("quiet", "2"), entry("spares", "3"), entry("spares", "4")];
    const sets = besideSet(1, member("quiet", "1"));
    expect(anyOnBestList(entries, copies("1", "2", "3", "4"), 0, sets)).toEqual({
      copies: 2,
      hidden: 1,
      listSlug: "spares",
    });
  });

  test("hidden serials: the set's own original keeps the mark off the loose reprint", () => {
    const sets = besideSet(1, member("quiet", "1"));
    const reprint = held("2", { reprint: true });
    const quiet = on("quiet", "2");
    expect(anyOnBestList(quiet, [held("1"), reprint], 0, sets)?.reprint).toBeUndefined();
    expect(anyOnBestList(quiet, [held("1", { reprint: true }), reprint], 0, sets)?.reprint).toBe(
      true,
    );
  });

  test("hidden serials: the mark never tells that a copy of the set is reserved", () => {
    const sets = besideSet(0, member("quiet", "1"));
    const quiet = on("quiet", "2", "3");
    const markWith = (reserved: string) =>
      anyOnBestList(
        quiet,
        ["1", "2", "3"].map((id) =>
          held(id, { spare: id !== reserved, ...(id !== "1" && { reprint: true }) }),
        ),
        0,
        sets,
      )?.reprint;
    expect([markWith("none"), markWith("1"), markWith("2")]).toEqual([
      undefined,
      undefined,
      undefined,
    ]);
  });

  test("over two lists, one list's reprints don't mark the other's originals", () => {
    const entries = [...on("quiet", "2"), ...on("doubles", "3", "4")];
    const reprint = { reprint: true } as const;
    const all = [held("2"), held("3", reprint), held("4", reprint)];
    expect(anyOnBestList(entries, all, 0, besideSet(0))).toEqual({
      copies: 2,
      hidden: 2,
      listSlug: "doubles",
    });
  });

  test("each list's own count agrees, and a member is never shown", () => {
    const entries = [...on("quiet", "2"), entry("spares", "3")];
    const sets = besideSet(1, member("quiet", "1"), member("spares", "4", false));
    const perList = perListOf(entries, copies("1", "2", "3", "4"), none, sets)!;
    expect(perList.quiet![SEOYEON]).toEqual({
      shown: [],
      any: { copies: 1, hidden: 1, bySerial: false },
    });
    expect(perList.spares![SEOYEON]).toEqual({
      shown: [{ objektId: "3" }],
      any: { copies: 1, hidden: 0, bySerial: false },
    });
  });
});
