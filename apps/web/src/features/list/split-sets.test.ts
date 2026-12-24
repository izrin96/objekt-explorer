import { describe, expect, test } from "bun:test";

import { type SplitObjekt, splitByMember } from "./split-sets";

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

const each = (member: string, numbers: readonly string[]) =>
  numbers.map((collectionNo) => objekt(member, collectionNo));

const idsOf = (objekts: readonly SplitObjekt[]) => objekts.map((o) => o.entryId);

const summary = (objekts: readonly SplitObjekt[]) => {
  const { sets, size, loose } = splitByMember(objekts);
  return { sets: sets.length, size, loose };
};

/** 24 members with the same six numbers, and one 201A */
const strayTick = () => {
  const six = ["101Z", "102Z", "103Z", "104Z", "105Z", "106Z"];
  const members = Array.from({ length: 24 }, (_, i) => `M${i}`);
  return [...members.flatMap((member) => each(member, six)), objekt("M0", "201A")];
};

describe("splitByMember", () => {
  test("1: one member's four numbers make one set", () => {
    const lynn = each("Lynn", Z);
    const split = splitByMember(lynn);

    expect(split.sets).toEqual([{ entryIds: idsOf(lynn) }]);
    expect(split.size).toBe(4);
    expect(split.loose).toBe(0);
    expect(split.numbers).toEqual(Z);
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
    expect(split.loose).toBe(3);
  });

  test("4: two copies of each make two sets, lower serials first", () => {
    const high = Z.map((collectionNo) => objekt("Lynn", collectionNo, { serial: 900 }));
    const low = Z.map((collectionNo) => objekt("Lynn", collectionNo, { serial: 7 }));
    const split = splitByMember([...high, ...low]);

    expect(split.sets).toEqual([{ entryIds: idsOf(low) }, { entryIds: idsOf(high) }]);
    expect(split.loose).toBe(0);
  });

  test("5: a second copy of one number stays loose", () => {
    expect(summary([...each("Lynn", Z), objekt("Lynn", "101Z")])).toEqual({
      sets: 1,
      size: 4,
      loose: 1,
    });
  });

  test("6: one number makes no set", () => {
    expect(summary(each("Lynn", Array(5).fill("101Z")))).toEqual({ sets: 0, size: 1, loose: 5 });
  });

  test("7: no member has all four", () => {
    const ticked = [...each("Lynn", Z.slice(0, 2)), ...each("Mayu", Z.slice(2))];
    expect(summary(ticked)).toEqual({ sets: 0, size: 4, loose: 4 });
  });

  test("8: online and offline are two numbers", () => {
    const split = splitByMember(each("Lynn", ["101Z", "101A"]));

    expect(split.size).toBe(2);
    expect(split.numbers).toEqual(["101A", "101Z"]);
    expect(split.sets).toHaveLength(1);
  });

  test("9: the same number of two seasons is two, each with its season", () => {
    const split = splitByMember([
      objekt("Lynn", "101Z"),
      objekt("Lynn", "101Z", { season: "Binary01" }),
      objekt("Lynn", "102Z"),
    ]);

    expect(split.size).toBe(3);
    expect(split.numbers).toEqual(["Atom01 101Z", "Binary01 101Z", "102Z"]);
  });

  test("10: hidden or equal serials go by entry id", () => {
    for (const extra of [{}, { serial: 5 }]) {
      const first = Z.map((collectionNo) => objekt("Lynn", collectionNo, extra));
      const second = Z.map((collectionNo) => objekt("Lynn", collectionNo, extra));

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
    expect(split.loose).toBe(0);
  });

  test("12: one stray tick turns 24 sets into one, and says so", () => {
    const split = splitByMember(strayTick());

    expect(split.sets).toHaveLength(1);
    expect(split.size).toBe(7);
    expect(split.loose).toBe(138);
    expect(split.numbers).toHaveLength(7);
    expect(split.drop).toEqual({ number: "201A", members: 1, sets: 24 });
  });

  test("700 objekts make 175 sets, each of the four numbers once", () => {
    const ticked = Array.from({ length: 25 }, (_, i) => `M${i}`).flatMap((member) =>
      Array.from({ length: 7 }, () => each(member, Z)).flat(),
    );
    const byId = new Map(ticked.map((o) => [o.entryId, o]));
    const split = splitByMember(ticked);

    expect(ticked).toHaveLength(700);
    expect(split.sets).toHaveLength(175);
    expect(split.loose).toBe(0);
    expect(new Set(split.sets.flatMap((set) => set.entryIds)).size).toBe(700);
    for (const { entryIds } of split.sets) {
      const members = new Set(entryIds.map((id) => byId.get(id)!.member));
      expect(members.size).toBe(1);
      expect(entryIds.map((id) => byId.get(id)!.collectionNo)).toEqual(Z);
    }
  });

  test("more than 200 numbers make no set", () => {
    const numbers = Array.from({ length: 201 }, (_, i) => `${100 + i}Z`);
    expect(summary(each("Lynn", numbers))).toEqual({ sets: 0, size: 201, loose: 201 });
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

  test("nothing ticked has nothing to drop", () => {
    expect(splitByMember([])).toEqual({ sets: [], size: 0, loose: 0, numbers: [], drop: null });
  });
});
