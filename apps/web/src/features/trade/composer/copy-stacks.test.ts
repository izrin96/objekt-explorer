import { describe, expect, test } from "bun:test";

import {
  applyStack,
  canSelectAll,
  confirmOf,
  type CopyStack,
  draftOf,
  pickedOf,
  rowOf,
  selectAll,
  type StackCopy,
  stacksOf,
  tileOf,
} from "./copy-stacks";

const copy = (serial: number, over: Partial<StackCopy> = {}): StackCopy => ({
  objektId: `seoyeon-204z-${serial}`,
  collectionSlug: "seoyeon-204z",
  serial,
  serialEstimated: false,
  transferable: true,
  onList: false,
  ...over,
});

const stack = (...copies: StackCopy[]): CopyStack => ({ slug: "seoyeon-204z", copies });

const five = stack(copy(537), copy(612), copy(812), copy(904), copy(1200));

const none = new Set<string>();
const ids = (...serials: number[]) => new Set(serials.map((serial) => `seoyeon-204z-${serial}`));

describe("stacksOf", () => {
  test("groups by collection in first-seen order, lowest serial first", () => {
    const heejin = (serial: number) =>
      copy(serial, { objektId: `heejin-101z-${serial}`, collectionSlug: "heejin-101z" });
    const stacks = stacksOf([copy(904), heejin(12), copy(537), heejin(3), copy(812)]);
    expect(stacks.map((s) => [s.slug, s.copies.map((c) => c.serial)])).toEqual([
      ["seoyeon-204z", [537, 812, 904]],
      ["heejin-101z", [3, 12]],
    ]);
  });

  test("puts copies with no serial yet last, in page order", () => {
    const unnumbered = (id: string) => copy(0, { objektId: id, serial: null });
    const [seoyeon] = stacksOf([unnumbered("a"), copy(904), unnumbered("b"), copy(537)]);
    expect(seoyeon?.copies.map((c) => c.serial ?? c.objektId)).toEqual([537, 904, "a", "b"]);
  });
});

describe("tileOf", () => {
  test("a single plain copy toggles, ticked or not", () => {
    const single = stack(copy(1203));
    expect(tileOf(single, none)).toEqual({
      kind: "toggle",
      copy: copy(1203),
      ticked: false,
      block: null,
    });
    expect(tileOf(single, ids(1203))).toMatchObject({ kind: "toggle", ticked: true });
  });

  test("a single copy on the list reads On this list", () => {
    expect(tileOf(stack(copy(1203, { onList: true })), none)).toMatchObject({
      kind: "toggle",
      block: "onList",
    });
  });

  test("a single copy that can't be transferred reads Not transferable", () => {
    expect(tileOf(stack(copy(7, { transferable: false })), none)).toMatchObject({
      kind: "toggle",
      block: "untransferable",
    });
  });

  test("a copy on the list that can't be transferred reads On this list", () => {
    expect(tileOf(stack(copy(7, { onList: true, transferable: false })), none)).toMatchObject({
      kind: "toggle",
      block: "onList",
    });
  });

  test("several with none ticked read Choose from {count} serials", () => {
    expect(tileOf(five, none)).toEqual({
      kind: "dialog",
      picked: 0,
      lines: [{ kind: "choose", count: 5 }],
    });
  });

  test("several with some ticked read {picked} of {count} picked", () => {
    expect(tileOf(five, ids(537, 812))).toEqual({
      kind: "dialog",
      picked: 2,
      lines: [{ kind: "picked", picked: 2, count: 5 }],
    });
  });

  test("several with all ticked read All {count} picked", () => {
    expect(tileOf(five, ids(537, 612, 812, 904, 1200))).toEqual({
      kind: "dialog",
      picked: 5,
      lines: [{ kind: "all", count: 5 }],
    });
  });

  test("blocked copies get count lines after the choose line", () => {
    const mixed = stack(
      copy(7, { transferable: false }),
      copy(31),
      copy(90),
      copy(537, { onList: true }),
    );
    expect(tileOf(mixed, none)).toEqual({
      kind: "dialog",
      picked: 0,
      lines: [
        { kind: "choose", count: 2 },
        { kind: "onList", count: 1 },
        { kind: "untransferable", count: 1 },
      ],
    });
  });

  test("a blocked copy never counts as picked", () => {
    const mixed = stack(copy(537, { onList: true }), copy(812));
    expect(tileOf(mixed, ids(537))).toEqual({
      kind: "dialog",
      picked: 0,
      lines: [
        { kind: "choose", count: 1 },
        { kind: "onList", count: 1 },
      ],
    });
  });

  test("every copy on the list reads On this list", () => {
    const kaede = stack(
      copy(9, { onList: true }),
      copy(40, { onList: true }),
      copy(77, { onList: true }),
    );
    expect(tileOf(kaede, none)).toEqual({
      kind: "blocked",
      lines: [{ kind: "block", block: "onList" }],
    });
  });

  test("every copy not transferable reads Not transferable", () => {
    const gridded = stack(copy(7, { transferable: false }), copy(8, { transferable: false }));
    expect(tileOf(gridded, none)).toEqual({
      kind: "blocked",
      lines: [{ kind: "block", block: "untransferable" }],
    });
  });

  test("nothing addable for both reasons reads both counts", () => {
    const both = stack(
      copy(7, { transferable: false }),
      copy(8, { transferable: false }),
      copy(9, { onList: true }),
    );
    expect(tileOf(both, none)).toEqual({
      kind: "blocked",
      lines: [
        { kind: "onList", count: 1 },
        { kind: "untransferable", count: 2 },
      ],
    });
  });
});

describe("serial dialog", () => {
  const withOneListed = stack(copy(537, { onList: true }), copy(612), copy(812), copy(904));

  test("opens with the sheet's ticks of the stack checked", () => {
    const ticked = new Set([...ids(537, 904), "hyerin-301z-1203"]);
    const draft = draftOf(five, ticked);
    expect(five.copies.map((c) => rowOf(c, draft).checked)).toEqual([
      true,
      false,
      false,
      true,
      false,
    ]);
  });

  test("a blocked row is never checked and names its reason", () => {
    expect(rowOf(copy(537, { onList: true }), ids(537))).toEqual({
      checked: false,
      block: "onList",
    });
    expect(rowOf(copy(7, { transferable: false }), none)).toEqual({
      checked: false,
      block: "untransferable",
    });
  });

  test("Select all checks every row but the blocked ones, then is disabled", () => {
    expect(canSelectAll(withOneListed, none)).toBe(true);
    const draft = selectAll(withOneListed);
    expect(withOneListed.copies.map((c) => rowOf(c, draft))).toEqual([
      { checked: false, block: "onList" },
      { checked: true, block: null },
      { checked: true, block: null },
      { checked: true, block: null },
    ]);
    expect(canSelectAll(withOneListed, draft)).toBe(false);
  });

  test("the footer counts checked rows out of the rows that can be checked", () => {
    expect(pickedOf(withOneListed, ids(612, 812))).toEqual({ picked: 2, count: 3 });
    expect(pickedOf(withOneListed, none)).toEqual({ picked: 0, count: 3 });
  });

  test("confirm picks what is checked", () => {
    expect(confirmOf(five, ids(537), none)).toEqual({ kind: "pick", count: 1 });
    expect(confirmOf(five, ids(537, 812), ids(904))).toEqual({ kind: "pick", count: 2 });
  });

  test("confirm removes all once every tick of the stack is unchecked", () => {
    expect(confirmOf(five, none, ids(537, 812))).toEqual({ kind: "remove" });
  });

  test("confirm is idle with nothing checked and nothing ticked", () => {
    expect(confirmOf(five, none, new Set(["hyerin-301z-1203"]))).toEqual({ kind: "idle" });
  });

  test("applyStack replaces exactly that stack's ticks", () => {
    const ticked = new Map([
      ["hyerin-301z-1203", "hyerin"],
      ["seoyeon-204z-537", "kept"],
      ["seoyeon-204z-612", "dropped"],
    ]);
    const next = applyStack(ticked, five, ids(537, 904), (c) => `new ${c.serial}`);
    expect([...next]).toEqual([
      ["hyerin-301z-1203", "hyerin"],
      ["seoyeon-204z-537", "kept"],
      ["seoyeon-204z-904", "new 904"],
    ]);
  });

  test("applyStack never ticks a blocked copy", () => {
    const next = applyStack(new Map(), withOneListed, ids(537, 612), (c) => c.serial);
    expect([...next.keys()]).toEqual(["seoyeon-204z-612"]);
  });
});
