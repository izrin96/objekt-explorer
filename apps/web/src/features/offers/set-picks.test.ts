import { describe, expect, test } from "bun:test";

import type { OfferPick } from "./pick";
import { anyKey, toPick } from "./pick";
import { totalOf } from "./quantity";
import { member, partnerSet } from "./set-fixture";
import {
  addSet,
  askedThroughSets,
  objektsIn,
  picksBeside,
  picksOfSet,
  sendablePicks,
  setBroken,
  setPicked,
  takeOutSet,
  withoutLooseInAddedSets,
  withWholeSets,
} from "./set-picks";

const LIMIT = 200;
const shown = partnerSet(7, ["a:1", "b:2", "c:3", "d:4"]);
const hidden = partnerSet(8, ["a", "b", "c", "d"]);
const keysOf = (picks: readonly OfferPick[]) => picks.map((pick) => pick.key);
const loose = (
  slug: string,
  id: string | null = null,
  over: Partial<OfferPick> = {},
): OfferPick => ({
  ...toPick(member(slug, id)),
  ...over,
});

describe("picksOfSet", () => {
  test("where serials are hidden, a pick of both versions is not a reprint", () => {
    const reprint = { reprint: true as const };
    const marksOf = (...items: ReturnType<typeof member>[]) =>
      picksOfSet(partnerSet(9, [], { items })).map((pick) => pick.reprint);
    const [marked, plain] = [member("a", null, reprint), member("a")];
    expect(marksOf(marked, plain)).toEqual([undefined]);
    expect(marksOf(plain, marked)).toEqual([undefined]);
    expect(marksOf(marked, marked)).toEqual([true]);
  });

  test("a member with a token keeps its key, and every pick names the set", () => {
    const picks = picksOfSet(shown);
    expect(keysOf(picks)).toEqual(["1", "2", "3", "4"]);
    expect(picks.every((pick) => pick.setId === 7 && pick.listSlug === "spares")).toBe(true);
  });

  test("where serials are hidden, two copies of a collection make one pick of 2", () => {
    const picks = picksOfSet(partnerSet(9, ["a", "b", "a"]));
    expect(picks.map(({ key, count }) => [key, count])).toEqual([
      ["set:9:a", 2],
      ["set:9:b", undefined],
    ]);
    expect(totalOf(picks)).toBe(3);
  });
});

describe("addSet", () => {
  const added = (picks: OfferPick[], set: typeof shown, limit = LIMIT) =>
    addSet(picks, set, limit)!;

  test("a loose any pick stays beside a set of the same collection", () => {
    const picks = added([loose("a")], hidden);
    expect(keysOf(picks)).toEqual([anyKey("a"), "set:8:a", "set:8:b", "set:8:c", "set:8:d"]);
  });

  test("a pick with the same key is taken over, a kept one included", () => {
    const picks = added([loose("a", "1", { kept: true }), loose("e", "9")], shown);
    expect(keysOf(picks)).toEqual(["9", "1", "2", "3", "4"]);
    expect(picks.find((pick) => pick.key === "1")).toMatchObject({ setId: 7 });
    expect(picks.some((pick) => pick.kept)).toBe(false);
  });

  test("where serials are hidden, kept picks of its collections go and the others stay", () => {
    const kept = (slug: string, id: string) => loose(slug, id, { kept: true });
    const picks = added([kept("a", "1"), kept("b", "2"), kept("e", "9")], hidden);
    expect(keysOf(picks)).toEqual(["9", "set:8:a", "set:8:b", "set:8:c", "set:8:d"]);
  });

  test("no room adds nothing, and a pick it takes over makes room", () => {
    const three = [loose("x", "11"), loose("y", "12"), loose("z", "13")];
    expect(addSet(three, shown, 6)).toBeNull();
    expect(totalOf(added(three, shown, 7))).toBe(7);
    const withOne = [...three, loose("a", "1")];
    expect(totalOf(added(withOne, shown, 7))).toBe(7);
  });

  test("a set already there is not added again", () => {
    expect(addSet(added([], shown), shown, LIMIT)).toBeNull();
  });
});

describe("a picked set that is gone or changed", () => {
  const live = (...sets: (typeof shown)[]) => new Map(sets.map((set) => [set.id, set]));
  const other = loose("e", "9");

  test("broken when it is gone or holds less than was picked", () => {
    expect(setBroken(picksOfSet(shown), 7, shown)).toBe(false);
    expect(setBroken(picksOfSet(shown), 7, undefined)).toBe(true);
    const short = partnerSet(7, ["a:1", "b:2", "c:3"]);
    expect(setBroken(picksOfSet(shown), 7, short)).toBe(true);
    expect(setPicked(picksOfSet(shown), short)).toBe(false);
    expect(setPicked(picksOfSet(shown), shown)).toBe(true);
  });

  test("picking one of its loose objekts takes the whole set out", () => {
    const picks = [other, ...picksOfSet(shown)];
    expect(keysOf(picksBeside(picks, [loose("b", "2")], live()))).toEqual(["9"]);
  });

  test("where serials are hidden, any copy of its collections does", () => {
    const picks = [other, ...picksOfSet(hidden)];
    expect(keysOf(picksBeside(picks, [loose("b")], live()))).toEqual(["9"]);
  });

  test("a pick of anything else leaves it alone", () => {
    const picks = [...picksOfSet(shown), ...picksOfSet(hidden)];
    expect(picksBeside(picks, [loose("e")], live())).toBe(picks);
    expect(picksBeside(picksOfSet(shown), [loose("b", "22")], live())).toHaveLength(4);
    const elsewhere = loose("b", null, { listSlug: "doubles" });
    expect(picksBeside(picks, [elsewhere], live())).toBe(picks);
  });

  test("a set still on the list stays beside any copy of its collections", () => {
    const picks = picksOfSet(hidden);
    expect(picksBeside(picks, [loose("b")], live(hidden))).toBe(picks);
    expect(picksBeside(picks, [loose("b")])).toBe(picks);
  });

  test("a set that shares one objekt takes its place whole", () => {
    const smaller = partnerSet(20, ["a:1", "b:2"]);
    const added = addSet([other, ...picksOfSet(shown)], smaller, LIMIT, live(smaller))!;
    expect(added.map((pick) => [pick.key, pick.setId])).toEqual([
      ["9", undefined],
      ["1", 20],
      ["2", 20],
    ]);
  });

  test("grouped again, the new set takes its place, also where serials are hidden", () => {
    for (const set of [shown, hidden]) {
      const again = { ...set, id: 20, price: 12 };
      const added = addSet(picksOfSet(set), again, LIMIT, live(again))!;
      expect(added.map((pick) => pick.setId)).toEqual([20, 20, 20, 20]);
    }
  });

  test("kept as a smaller set under its own id, it can be picked again", () => {
    const short = partnerSet(7, ["a:1", "b:2", "c:3"]);
    expect(keysOf(addSet(picksOfSet(shown), short, LIMIT, live(short))!)).toEqual(["1", "2", "3"]);
  });

  test("its room counts for what takes its place", () => {
    const again = { ...shown, id: 20 };
    const full = [other, loose("f", "10"), ...picksOfSet(shown)];
    expect(totalOf(addSet(full, again, 6, live(again))!)).toBe(6);
    expect(addSet(full, partnerSet(21, ["x:30", "y:31"]), 6, live(again))).toBeNull();
  });

  test("the ask of a link to a gone set goes when a set brings its collection", () => {
    const ask = loose("a", null, { flags: null, setGone: true });
    expect(keysOf(addSet([ask], shown, LIMIT)!)).toEqual(["1", "2", "3", "4"]);
    expect(keysOf(addSet([ask], partnerSet(9, ["x:30"]), LIMIT)!)).toEqual([anyKey("a"), "30"]);
  });
});

describe("taking a set out", () => {
  const picks = [loose("a"), ...picksOfSet(hidden), ...picksOfSet(shown)];

  test("takeOutSet takes every pick of that set alone", () => {
    expect(keysOf(takeOutSet(picks, 8))).toEqual([anyKey("a"), "1", "2", "3", "4"]);
  });

  test("a key of one member stands for its whole set", () => {
    expect([...withWholeSets(picks, new Set(["3"]))].toSorted()).toEqual(["1", "2", "3", "4"]);
    const keys = new Set([anyKey("a")]);
    expect(withWholeSets(picks, keys)).toBe(keys);
  });
});

describe("withoutLooseInAddedSets", () => {
  const nothingLoose = () => false;
  const ask = loose("a");
  const other = loose("e", "9");

  test("the set added stands for the copy its owner grouped", () => {
    const after = [ask, other, ...picksOfSet(hidden)];
    const left = withoutLooseInAddedSets(after, [ask, other], [hidden], nothingLoose);
    expect(left).toEqual([other, ...picksOfSet(hidden)]);
  });

  test("a loose copy still on that list keeps the pick", () => {
    const after = [ask, ...picksOfSet(hidden)];
    expect(withoutLooseInAddedSets(after, [ask], [hidden], (pick) => pick === ask)).toEqual(after);
  });

  test("a set of another list, or of other collections, leaves it", () => {
    for (const set of [
      partnerSet(9, ["a", "b"], { listSlug: "doubles" }),
      partnerSet(9, ["x", "y"]),
    ]) {
      const after = [ask, ...picksOfSet(set)];
      expect(withoutLooseInAddedSets(after, [ask], [set], nothingLoose)).toEqual(after);
    }
  });

  test("Done with no set added takes nothing out", () => {
    const picks = [ask, ...picksOfSet(hidden)];
    expect(withoutLooseInAddedSets(picks, picks, [hidden], nothingLoose)).toEqual(picks);
  });

  test("a set picked again after it changed counts as added", () => {
    const short = partnerSet(8, ["a", "b", "c"]);
    const after = [ask, ...picksOfSet(short)];
    const left = withoutLooseInAddedSets(
      after,
      [ask, ...picksOfSet(hidden)],
      [short],
      nothingLoose,
    );
    expect(left).toEqual(picksOfSet(short));
  });
});

describe("sendablePicks", () => {
  test("one blocked member leaves its set out, and only its set", () => {
    const picks = [loose("e", "9"), ...picksOfSet(shown), ...picksOfSet(hidden)];
    const able = sendablePicks(picks, (pick) => pick.key !== "4");
    expect(keysOf(able)).toEqual(["9", "set:8:a", "set:8:b", "set:8:c", "set:8:d"]);
  });
});

describe("objektsIn", () => {
  test("a set counts its copies, any other pick counts once", () => {
    const set = picksOfSet(partnerSet(9, ["a", "b", "a"]));
    expect(objektsIn([loose("e", null, { count: 3 }), ...set])).toBe(4);
  });
});

describe("askedThroughSets", () => {
  const ask = (over: Partial<OfferPick> = {}) => loose("a", null, { flags: null, ...over });

  test("a loose copy that can be sent is asked for alone", () => {
    expect(askedThroughSets(ask(), [member("a", "20")], [shown])).toBeNull();
    const any = member("a", null, { copies: 1, hidden: 1 });
    expect(askedThroughSets(ask(), [any], [hidden])).toBeNull();
    const token = ask({ key: "20", objektId: "20" });
    expect(askedThroughSets(token, [member("a", "20", { reserved: true })], [shown])).toBeNull();
  });

  test("a loose copy in a trade leaves the set", () => {
    expect(askedThroughSets(ask(), [member("a", "20", { reserved: true })], [shown])).toBe(shown);
  });

  test("only in a set, by collection and by token", () => {
    expect(askedThroughSets(ask(), [], [shown])).toBe(shown);
    expect(askedThroughSets(ask({ key: "1", objektId: "1" }), [], [hidden, shown])).toBe(shown);
  });

  test("a set that can be asked for comes before one in a trade", () => {
    const taken = partnerSet(5, ["a:21", "b:22"], { open: false });
    expect(askedThroughSets(ask(), [], [taken, shown])).toBe(shown);
    expect(askedThroughSets(ask(), [], [taken])).toBe(taken);
  });

  test("a named set comes first, even beside a loose copy or in a trade", () => {
    const named = partnerSet(5, ["a:21", "b:22"], { open: false });
    expect(askedThroughSets(ask({ setId: 5 }), [member("a", "20")], [shown, named])).toBe(named);
  });

  test("a named set that is gone never becomes another set", () => {
    expect(askedThroughSets(ask({ setId: 5 }), [member("a", "20")], [shown])).toBeNull();
    expect(askedThroughSets(ask({ setId: 5 }), [], [shown])).toBeNull();
  });

  test("a set on another list, or nothing, leaves the ask as it is", () => {
    const elsewhere = partnerSet(7, ["a:1", "b:2"], { listSlug: "doubles" });
    expect(askedThroughSets(ask(), [], [elsewhere])).toBeNull();
    expect(askedThroughSets(ask(), [], [])).toBeNull();
  });
});
