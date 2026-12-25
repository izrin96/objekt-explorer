import { describe, expect, test } from "bun:test";

import {
  hasSplitChoice,
  type Split,
  type SplitObjekt,
  splitByMember,
  startWay,
} from "./split-sets";

const Z = ["101Z", "102Z", "103Z", "104Z"];

let nextId = 0;
const objekt = (
  member: string,
  collectionNo: string,
  extra: Partial<SplitObjekt> = {},
): SplitObjekt => ({
  entryId: ++nextId,
  artist: "tripleS",
  member,
  season: "Atom01",
  collectionNo,
  ...extra,
});

const each = (
  member: string,
  numbers: readonly string[],
  extra: Partial<SplitObjekt> = {},
): SplitObjekt[] => numbers.map((collectionNo) => objekt(member, collectionNo, extra));

const idsOf = (objekts: readonly SplitObjekt[]) => objekts.map((o) => o.entryId);

const sizesOf = (split: Split) => split.sets.map((set) => set.entryIds.length);

const summary = (objekts: readonly SplitObjekt[]) => {
  const split = splitByMember(objekts);
  return { sets: sizesOf(split), loose: split.loose.length };
};

const binary = { season: "Binary01" };

const strayTick = () => {
  const six = ["101Z", "102Z", "103Z", "104Z", "105Z", "106Z"];
  const members = Array.from({ length: 24 }, (_, i) => `M${i}`);
  return [...members.flatMap((member) => each(member, six)), objekt("M0", "201A")];
};

describe("splitByMember", () => {
  test("1: one member's four numbers make one set", () => {
    const lynn = each("Lynn", Z);

    expect(splitByMember(lynn)).toEqual({
      sets: [{ entryIds: idsOf(lynn) }],
      loose: [],
      drop: null,
    });
  });

  test("2: two members make two sets", () => {
    const lynn = each("Lynn", Z);
    const mayu = each("Mayu", Z);

    expect(splitByMember([...lynn, ...mayu]).sets).toEqual([
      { entryIds: idsOf(lynn) },
      { entryIds: idsOf(mayu) },
    ]);
  });

  test("3: a member short of one number stays loose", () => {
    const lynn = each("Lynn", Z);
    const mayu = each("Mayu", Z.slice(0, 3));
    const split = splitByMember([...lynn, ...mayu]);

    expect(split.sets).toEqual([{ entryIds: idsOf(lynn) }]);
    expect(split.loose).toEqual(mayu);
  });

  test("4: two copies of each make two sets, lower serials first", () => {
    const high = each("Lynn", Z, { serial: 900 });
    const low = each("Lynn", Z, { serial: 7 });
    const split = splitByMember([...high, ...low]);

    expect(split.sets).toEqual([{ entryIds: idsOf(low) }, { entryIds: idsOf(high) }]);
    expect(split.loose).toEqual([]);
  });

  test("5: a second copy of one number stays loose", () => {
    const lynn = each("Lynn", Z);
    const second = objekt("Lynn", "101Z");
    const split = splitByMember([...lynn, second]);

    expect(split.sets).toEqual([{ entryIds: idsOf(lynn) }]);
    expect(split.loose).toEqual([second]);
  });

  test("6: one number makes no set", () => {
    expect(summary(each("Lynn", Array(5).fill("101Z")))).toEqual({ sets: [], loose: 5 });
  });

  test("7: no member has all four", () => {
    const ticked = [...each("Lynn", Z.slice(0, 2)), ...each("Mayu", Z.slice(2))];
    expect(summary(ticked)).toEqual({ sets: [], loose: 4 });
  });

  test("8: online and offline are two numbers", () => {
    expect(summary(each("Lynn", ["101Z", "101A"]))).toEqual({ sets: [2], loose: 0 });
  });

  test("9: the same number of two seasons is one number in each, so no set", () => {
    const ticked = [objekt("Lynn", "101Z"), objekt("Lynn", "101Z", binary)];
    expect(summary(ticked)).toEqual({ sets: [], loose: 2 });
  });

  test("10: hidden or equal serials go by entry id", () => {
    for (const extra of [{}, { serial: 5 }]) {
      const first = each("Lynn", Z, extra);
      const second = each("Lynn", Z, extra);

      expect(splitByMember([...second, ...first]).sets).toEqual([
        { entryIds: idsOf(first) },
        { entryIds: idsOf(second) },
      ]);
    }
  });

  test("11: an objekt already in a set is neither used nor counted", () => {
    const taken = objekt("Lynn", "101Z", { serial: 1, set: { id: 3 } });
    const lynn = each("Lynn", Z);
    const split = splitByMember([taken, ...lynn]);

    expect(split.sets).toEqual([{ entryIds: idsOf(lynn) }]);
    expect(split.loose).toEqual([]);
  });

  test("12: one stray tick turns 24 sets into one, and says so", () => {
    const split = splitByMember(strayTick());

    expect(sizesOf(split)).toEqual([7]);
    expect(split.loose).toHaveLength(138);
    expect(split.drop).toEqual({ number: "201A", members: 1, sets: 24 });
  });

  test("13: three members' four numbers in two seasons make six sets", () => {
    const ticked = ["Lynn", "Mayu", "Kaede"].flatMap((member) =>
      each(member, Z).concat(each(member, Z, binary)),
    );
    expect(summary(ticked)).toEqual({ sets: [4, 4, 4, 4, 4, 4], loose: 0 });
  });

  test("14: two artists' members make two sets", () => {
    const lynn = each("Lynn", Z);
    const heejin = each("HeeJin", Z, { artist: "artms" });

    expect(splitByMember([...lynn, ...heejin]).sets).toEqual([
      { entryIds: idsOf(lynn) },
      { entryIds: idsOf(heejin) },
    ]);
  });

  test("15: each artist's numbers are its own", () => {
    const ticked = [
      ...each("Lynn", Z.slice(0, 2)),
      ...each("HeeJin", Z.slice(2), { artist: "artms" }),
    ];
    const split = splitByMember(ticked);

    expect(sizesOf(split)).toEqual([2, 2]);
    expect(split.loose).toEqual([]);
    expect(split.drop).toBeNull();
  });

  test("16: a member with fewer numbers stays loose, not in a smaller set", () => {
    const nine = Array.from({ length: 9 }, (_, i) => `10${i + 1}Z`);
    const yeJoon = each("YeJoon", nine);
    const eunSoo = each("EunSoo", Z);
    const split = splitByMember([...yeJoon, ...eunSoo]);

    expect(split.sets).toEqual([{ entryIds: idsOf(yeJoon) }]);
    expect(split.loose).toEqual(eunSoo);
    expect(split.drop).toBeNull();
  });

  test("700 objekts make 175 sets, each of the four numbers once", () => {
    const ticked = Array.from({ length: 25 }, (_, i) => `M${i}`).flatMap((member) =>
      Array.from({ length: 7 }, () => each(member, Z)).flat(),
    );
    const byId = new Map(ticked.map((o) => [o.entryId, o]));
    const split = splitByMember(ticked);

    expect(ticked).toHaveLength(700);
    expect(split.sets).toHaveLength(175);
    expect(split.loose).toEqual([]);
    expect(new Set(split.sets.flatMap((set) => set.entryIds)).size).toBe(700);
    for (const { entryIds } of split.sets) {
      const members = new Set(entryIds.map((id) => byId.get(id)!.member));
      expect(members.size).toBe(1);
      expect(entryIds.map((id) => byId.get(id)!.collectionNo)).toEqual(Z);
    }
  });

  test("more than 200 numbers make no set", () => {
    const numbers = Array.from({ length: 201 }, (_, i) => `${100 + i}Z`);
    expect(summary(each("Lynn", numbers))).toEqual({ sets: [], loose: 201 });
  });
});

describe("splitByMember's drop", () => {
  test("names the number one member lacks", () => {
    const ticked = [...each("Lynn", Z), ...each("Mayu", Z.slice(0, 3))];
    expect(splitByMember(ticked).drop).toEqual({ number: "104Z", members: 1, sets: 2 });
  });

  test("is absent when leaving a number out makes no more sets", () => {
    expect(splitByMember([...each("Lynn", Z), ...each("Mayu", Z)]).drop).toBeNull();
  });

  test("on a tie takes the number whose removal makes the most sets", () => {
    const ticked = [
      ...each("Lynn", ["101Z", "102Z", "103Z"]),
      ...each("Lynn", ["101Z", "102Z", "103Z"]),
      ...each("Mayu", ["101Z", "102Z", "104Z"]),
    ];
    expect(splitByMember(ticked).drop).toEqual({ number: "104Z", members: 1, sets: 2 });
  });

  test("then the lowest", () => {
    const ticked = [
      ...each("Lynn", ["101Z", "102Z", "104Z"]),
      ...each("Mayu", ["101Z", "102Z", "103Z"]),
    ];
    expect(splitByMember(ticked).drop).toEqual({ number: "103Z", members: 1, sets: 1 });
  });

  test("shows where no set can be made as ticked", () => {
    const ticked = [
      ...each("Lynn", ["101Z", "102Z"]),
      ...each("Mayu", ["101Z", "102Z"]),
      objekt("Kaede", "103Z"),
    ];
    const split = splitByMember(ticked);

    expect(split.sets).toEqual([]);
    expect(split.drop).toEqual({ number: "103Z", members: 1, sets: 2 });
  });

  test("counts the sets of the other parts, and names the season of a shared number", () => {
    const ticked = [
      ...each("Lynn", Z),
      ...each("Lynn", Z, binary),
      ...each("Mayu", Z.slice(0, 3), binary),
    ];
    const split = splitByMember(ticked);

    expect(sizesOf(split)).toEqual([4, 4]);
    expect(split.drop).toEqual({ number: "Binary01 104Z", members: 1, sets: 3 });
  });

  test("is for the one part where it makes the most sets", () => {
    const short = Z.slice(0, 3);
    const ticked = [
      ...each("Lynn", Z),
      ...each("Mayu", short),
      ...each("Lynn", ["201Z", "202Z", "203Z"], binary),
      ...each("Mayu", ["201Z", "202Z"], binary),
      ...each("Kaede", ["201Z", "202Z"], binary),
    ];
    expect(splitByMember(ticked).drop).toEqual({ number: "203Z", members: 1, sets: 4 });
  });

  test("takes the lowest number when two parts gain as much", () => {
    const ticked = [
      ...each("Lynn", ["201Z", "202Z", "203Z"], binary),
      ...each("Mayu", ["201Z", "202Z"], binary),
      ...each("Lynn", Z),
      ...each("Mayu", Z.slice(0, 3)),
    ];
    expect(splitByMember(ticked).drop).toEqual({ number: "104Z", members: 1, sets: 3 });
  });

  test("names the artist of a number two artists share", () => {
    const artms = { artist: "artms" };
    const ticked = [
      ...each("Lynn", Z),
      ...each("HeeJin", Z, artms),
      ...each("HaSeul", Z.slice(0, 3), artms),
    ];
    expect(splitByMember(ticked).drop).toEqual({
      number: "104Z",
      artist: "artms",
      members: 1,
      sets: 3,
    });
  });

  test("nothing ticked has nothing to drop", () => {
    expect(splitByMember([])).toEqual({ sets: [], loose: [], drop: null });
  });
});

describe("startWay", () => {
  const some = { sets: [{ entryIds: [1, 2] }] };
  const none = { sets: [] };

  test("one set, up to the most a set holds", () => {
    expect(startWay(200, some)).toBe("one");
    expect(startWay(200, none)).toBe("one");
  });

  test("past that, one per member only when it makes any", () => {
    expect(startWay(201, some)).toBe("member");
    expect(startWay(201, none)).toBeNull();
  });
});

describe("hasSplitChoice", () => {
  const choice = (ticked: readonly SplitObjekt[]) => hasSplitChoice(splitByMember(ticked));

  test("not for one set of all the ticks, nor for no set at all", () => {
    expect(choice(each("Lynn", Z))).toBe(false);
    expect(choice([objekt("Lynn", "101Z"), objekt("Lynn", "101Z")])).toBe(false);
  });

  test("for several sets, or one that leaves some loose", () => {
    expect(choice([...each("Lynn", Z), ...each("Mayu", Z)])).toBe(true);
    expect(choice([...each("Lynn", Z), objekt("Lynn", "101Z")])).toBe(true);
  });

  test("for no set, when a number fewer would make one", () => {
    expect(choice([...each("Lynn", ["101Z", "102Z"]), objekt("Mayu", "103Z")])).toBe(true);
  });
});
