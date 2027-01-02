import { describe, expect, setSystemTime, test } from "bun:test";

import { GRID_NUMBERS } from "@repo/lib/grid";

import {
  buildGrids,
  type GridCopy,
  type GridLegs,
  legWent,
  listGrids,
  mergeLegs,
  pickSpares,
  planGrid,
} from "./shape-grids";

const NOW = Date.parse("2027-01-01T00:00:00Z");
const OLD = "2026-01-01T00:00:00Z";
const FRESH = new Date(NOW - 5 * 60_000).toISOString();

type Of = Partial<{ artist: "triples" | "artms" | "idntt"; season: string; member: string }>;

function collection(collectionNo: string, of: Of = {}, cls = "First") {
  const { artist = "triples", season = "Cream01", member = "SeoYeon" } = of;
  const offline = !collectionNo.endsWith("Z");
  return {
    slug: `${season}-${member}-${collectionNo}`.toLowerCase(),
    artist,
    season,
    member,
    collectionNo,
    class: cls,
    onOffline: offline ? ("offline" as const) : ("online" as const),
  };
}

type Collection = ReturnType<typeof collection>;

const edition = (of: Of = {}, numbers = GRID_NUMBERS[1]) =>
  numbers.map((n) => collection(`${n}Z`, of, of.artist === "idntt" ? "Basic" : "First"));

let serial = 0;
const copy = (objekt: Collection, fields: Partial<GridCopy> = {}): GridCopy => ({
  slug: objekt.slug,
  tokenId: String(++serial),
  serial,
  transferable: true,
  mintedAt: OLD,
  ...fields,
});

const held = (objekts: Collection[], counts: number[]) =>
  objekts.flatMap((objekt, i) => Array.from({ length: counts[i] ?? 0 }, () => copy(objekt)));

const legs = (
  giving: Partial<GridLegs["giving"]> = {},
  coming: GridLegs["coming"] = [],
): GridLegs => ({ giving: { tokenIds: [], anyCopy: [], ...giving }, coming });

const first = edition();
const ONE_EACH = Array<number>(8).fill(1);
const SPREAD = [3, 1, 2, 0, 1, 4, 0, 1];

function build(
  copies: GridCopy[],
  {
    catalogue = first,
    locks = [] as string[],
    open = legs(),
  }: { catalogue?: Collection[]; locks?: string[]; open?: GridLegs } = {},
) {
  return buildGrids(catalogue, copies, new Set(locks), open, NOW);
}

function one(copies: GridCopy[], options: Parameters<typeof build>[1] = {}) {
  const [grid] = build(copies, options);
  return grid!;
}

const at = (number: number) => number - 101;

describe("the grids of a catalogue", () => {
  test("splits a member's First objekts into editions of 8, 8 and 4", () => {
    const catalogue = [...first, ...edition({}, GRID_NUMBERS[2]), ...edition({}, GRID_NUMBERS[3])];
    const grids = build([], { catalogue });
    expect(grids.map((g) => [g.edition, g.numbers.length])).toEqual([
      [1, 8],
      [2, 8],
      [3, 4],
    ]);
  });

  test("names no edition for idntt", () => {
    const grids = build([], { catalogue: edition({ artist: "idntt", season: "Summer26" }) });
    expect(grids.map((g) => [g.edition, g.numbers.length])).toEqual([[null, 8]]);
  });

  test("leaves out a grid with a number that does not exist", () => {
    const catalogue = [...first, ...edition({}, GRID_NUMBERS[3].slice(0, 3))];
    expect(build([], { catalogue }).map((g) => g.edition)).toEqual([1]);
  });

  test("takes a physical card as existing, with no online collection to want", () => {
    const catalogue = [...first.slice(0, 7), collection("108A")];
    const number = one([], { catalogue }).numbers[at(108)]!;
    expect(number.online).toBeUndefined();
    expect(number.physical?.collectionNo).toBe("108A");
  });

  test("gives the two Specials and counts every copy held", () => {
    const specials = [collection("202Z", {}, "Special"), collection("201Z", {}, "Special")];
    const copies = [copy(specials[1]!, { transferable: false })];
    const grid = one(copies, { catalogue: [...first, ...specials] });
    expect(grid.specials.map((s) => [s.objekt.collectionNo, s.held])).toEqual([
      ["201Z", 1],
      ["202Z", 0],
    ]);
  });
});

describe("copies that count", () => {
  test("leaves out one that can't be transferred", () => {
    const copies = [...held(first, [2]), copy(first[0]!, { transferable: false })];
    expect(one(copies).numbers[0]!.usable).toBe(2);
  });

  test("counts online and physical together", () => {
    const physical = collection("104A");
    const number = one([copy(physical)], { catalogue: [...first, physical] }).numbers[at(104)]!;
    expect(number).toMatchObject({ usable: 1, physicalCount: 1, online: first[3] });
    expect(number.physical).toBe(physical);
  });

  test("counts only the copies it is given, one profile's", () => {
    for (const half of [
      [1, 1, 1, 1],
      [0, 0, 0, 0, 1, 1, 1, 1],
    ]) {
      const plan = planGrid(one(held(first, half)), false);
      expect(plan.ready).toBe(0);
      expect(plan.numbers.filter((n) => n.missing > 0)).toHaveLength(4);
    }
  });
});

describe("promised copies", () => {
  const two = () => held(first, [0, 0, 2]);

  test("takes a named copy out", () => {
    const copies = two();
    const open = legs({ tokenIds: [copies[0]!.tokenId] });
    expect(one(copies, { open }).numbers[2]!).toMatchObject({ usable: 1, inTrade: 1 });
  });

  test("takes one out for any copy, and counts both again once cancelled", () => {
    const copies = two();
    const open = legs({ anyCopy: [{ slug: first[2]!.slug, count: 1 }] });
    expect(one(copies, { open }).numbers[2]!).toMatchObject({ usable: 1, inTrade: 1 });
    expect(one(copies).numbers[2]!).toMatchObject({ usable: 2, inTrade: 0 });
  });

  test("never counts under 0 or over what is held", () => {
    const open = legs({ anyCopy: [{ slug: first[2]!.slug, count: 5 }] });
    expect(one(two(), { open }).numbers[2]!).toMatchObject({
      usable: 0,
      originals: 0,
      inTrade: 2,
    });
    expect(one([], { open }).numbers[2]!).toMatchObject({ usable: 0, originals: 0, inTrade: 0 });
  });

  test("takes any copy off the collection it names, not off the physical card", () => {
    const physical = collection("103A");
    const open = legs({ anyCopy: [{ slug: first[2]!.slug, count: 2 }] });
    const number = one([copy(first[2]!), copy(physical)], {
      catalogue: [...first, physical],
      open,
    }).numbers[2]!;
    expect(number).toMatchObject({ usable: 1, physicalCount: 1, inTrade: 1 });
  });

  test("takes any copy off the originals in full", () => {
    const copies = [copy(first[2]!), copy(first[2]!, { reprint: true })];
    const open = legs({ anyCopy: [{ slug: first[2]!.slug, count: 1 }] });
    expect(one(copies, { open }).numbers[2]!).toMatchObject({
      usable: 1,
      originals: 0,
      reprints: 1,
    });
  });
});

describe("locked copies", () => {
  test("fill the planned grid first", () => {
    const copies = held(first, [3]);
    const plan = planGrid(one(copies, { locks: [copies[0]!.tokenId] }), false, 1);
    expect(plan.numbers[0]!.spare).toBe(2);
  });

  test("are never spare, and still count", () => {
    const copies = held(first, [3]);
    const plan = planGrid(one(copies, { locks: copies.map((c) => c.tokenId) }), false, 1);
    expect(plan.numbers[0]!).toMatchObject({ spare: 0, count: 3 });
  });

  test("do not hide a spare original when they are RS left out", () => {
    const copies = [copy(first[0]!, { reprint: true }), ...held(first, [2])];
    const grid = one(copies, { locks: [copies[0]!.tokenId] });
    expect(planGrid(grid, true, 1).numbers[0]!.spare).toBe(1);
  });

  test("are at most what a promise leaves", () => {
    const copies = held(first, [2]);
    const open = legs({ anyCopy: [{ slug: first[0]!.slug, count: 1 }] });
    const grid = one(copies, { locks: copies.map((c) => c.tokenId), open });
    expect(grid.numbers[0]!).toMatchObject({ usable: 1, locked: 1, originalsLocked: 1 });
  });
});

describe("ready, plan, missing and spare", () => {
  test("is ready as often as its scarcest number", () => {
    expect(planGrid(one(held(first, [3, 3, 3, 2, 3, 3, 3, 3])), false).ready).toBe(2);
    expect(planGrid(one(held(first, SPREAD)), false).ready).toBe(0);
  });

  test("plans one more than ready, from 1 to 20 more", () => {
    const grid = one(held(first, Array<number>(8).fill(2)));
    expect(planGrid(grid, false)).toMatchObject({ plan: 3, maxPlan: 22 });
    expect(planGrid(grid, false, 0).plan).toBe(1);
    expect(planGrid(grid, false, 99).plan).toBe(22);
    const low = planGrid(grid, false, 1).numbers;
    expect(low.map((n) => [n.missing, n.spare])).toEqual(Array(8).fill([0, 1]));
  });

  test("marks what each plan misses", () => {
    const grid = one(held(first, SPREAD));
    const missing = (plan: number) => planGrid(grid, false, plan).numbers.map((n) => n.missing);
    expect(missing(1)).toEqual([0, 0, 0, 1, 0, 0, 1, 0]);
    expect(missing(2)).toEqual([0, 1, 0, 2, 1, 0, 2, 1]);
  });

  test("counts what is left over", () => {
    const plan = planGrid(one(held(first, SPREAD)), false, 1);
    expect(plan.numbers.map((n) => n.spare)).toEqual([2, 0, 1, 0, 0, 3, 0, 0]);
  });

  test("has no spare of a pair with one promised", () => {
    const copies = held(first, [0, 0, 0, 0, 2]);
    const open = legs({ tokenIds: [copies[0]!.tokenId] });
    expect(planGrid(one(copies, { open }), false, 1).numbers[at(105)]!.spare).toBe(0);
  });
});

describe("RS copies", () => {
  const rs = (objekt: Collection) => copy(objekt, { reprint: true });
  const without107 = () => held(first, [1, 1, 1, 1, 1, 1, 0, 1]);

  test("are needed when a number has no other copy", () => {
    const grid = one([...without107(), rs(first[6]!)]);
    expect(planGrid(grid, false)).toMatchObject({ ready: 1, originalsReady: 0 });
    expect(grid.numbers[6]!.reprints).toBe(1);
  });

  test("leave some grids that originals alone complete", () => {
    const copies = [...held(first, [3, 3, 3, 3, 3, 3, 1, 3]), rs(first[6]!), rs(first[6]!)];
    expect(planGrid(one(copies), false)).toMatchObject({ ready: 3, originalsReady: 1 });
  });

  test("give no warning where originals fill every grid", () => {
    const grid = one([...held(first, ONE_EACH), rs(first[6]!)]);
    expect(planGrid(grid, false)).toMatchObject({ ready: 1, originalsReady: 1 });
    expect(grid.numbers[6]!.reprints).toBe(1);
  });

  test("count for nothing when left out", () => {
    const grid = one([...without107(), rs(first[6]!)]);
    const plan = planGrid(grid, true);
    expect(plan).toMatchObject({ ready: 0, plan: 1 });
    expect(plan.numbers[6]!).toMatchObject({ count: 0, missing: 1, spare: 0, reprints: 1 });
  });

  test("change nothing where no copy can be one", () => {
    for (const of of [{ season: "Atom02" }, { artist: "idntt", season: "Summer26" }] as const) {
      const objekts = edition(of);
      const copies = objekts.map((objekt) => copy(objekt, { mintedAt: FRESH }));
      const grid = one(copies, { catalogue: objekts });
      expect(planGrid(grid, true)).toEqual(planGrid(grid, false));
      expect(planGrid(grid, true).ready).toBe(1);
    }
  });

  test("are not said to be needed for a copy that is only too new to be marked", () => {
    const grid = one([...without107(), copy(first[6]!, { mintedAt: FRESH })]);
    expect(planGrid(grid, false)).toMatchObject({ ready: 1, originalsReady: 0, needsRs: false });
  });

  test("are said to be needed only while they count", () => {
    const grid = one([...without107(), rs(first[6]!)]);
    expect(planGrid(grid, false).needsRs).toBe(true);
    expect(planGrid(grid, true).needsRs).toBe(false);
  });

  test("includes a copy too new to be marked only while RS counts", () => {
    const copies = [...without107(), copy(first[6]!, { mintedAt: FRESH })];
    const grid = one(copies);
    expect(planGrid(grid, false).ready).toBe(1);
    expect(planGrid(grid, true).ready).toBe(0);
  });
});

describe("old rows counted later", () => {
  test("a copy too new to be marked when read stays out of the originals", () => {
    const copies = [copy(first[6]!, { mintedAt: FRESH })];
    setSystemTime(NOW + 60 * 60_000);
    try {
      expect(one(copies).numbers[at(107)]!.originals).toBe(0);
    } finally {
      setSystemTime();
    }
  });
});

describe("a leg that went", () => {
  const coming = (slug: string, version: "original" | null = null) => ({ slug, version });
  const before = legs({ tokenIds: ["1"], anyCopy: [{ slug: "a", count: 2 }] }, [
    coming("b"),
    coming("b"),
  ]);

  test("is a named, an any-copy or a coming one", () => {
    const { giving } = before;
    expect(legWent(before, legs({ anyCopy: giving.anyCopy }, before.coming))).toBe(true);
    const fewer = legs({ ...giving, anyCopy: [{ slug: "a", count: 1 }] }, before.coming);
    expect(legWent(before, fewer)).toBe(true);
    expect(legWent(before, legs(giving, [coming("b")]))).toBe(true);
  });

  test("is not one added, nor a mark reaching a coming copy", () => {
    const after = legs({ tokenIds: ["1", "2"], anyCopy: [{ slug: "a", count: 3 }] }, [
      coming("b", "original"),
      coming("b"),
      coming("c"),
    ]);
    expect(legWent(before, after)).toBe(false);
    expect(legWent(before, before)).toBe(false);
  });
});

describe("legs while the copies are read again", () => {
  test("give what either gives, and bring only what is still coming", () => {
    const before = legs({ tokenIds: ["1"], anyCopy: [{ slug: "a", count: 2 }] }, [
      { slug: "b", version: null },
    ]);
    const after = legs(
      {
        tokenIds: ["2"],
        anyCopy: [
          { slug: "a", count: 1 },
          { slug: "c", count: 1 },
        ],
      },
      [{ slug: "d", version: null }],
    );
    expect(mergeLegs(before, after)).toEqual(
      legs(
        {
          tokenIds: ["1", "2"],
          anyCopy: [
            { slug: "a", count: 2 },
            { slug: "c", count: 1 },
          ],
        },
        [{ slug: "d", version: null }],
      ),
    );
  });
});

describe("on the way", () => {
  const coming = (version: GridLegs["coming"][number]["version"], objekt = first[3]!) =>
    legs({}, [{ slug: objekt.slug, version }]);

  test("still counts as missing, and is not asked for", () => {
    const grid = one(held(first, SPREAD), { open: coming(null) });
    expect(planGrid(grid, false, 1).numbers[3]!).toMatchObject({ missing: 1, coming: 1, ask: 0 });
    expect(planGrid(grid, false, 2).numbers[3]!).toMatchObject({ missing: 2, ask: 1 });
  });

  test("shows only a known original with RS left out", () => {
    const shown = (version: "original" | "reprint" | null) =>
      planGrid(one([], { open: coming(version) }), true).numbers[3]!.coming;
    expect([shown("original"), shown("reprint"), shown(null)]).toEqual([1, 0, 0]);
  });

  test("shows any copy of a collection that can't be a reprint", () => {
    const atom02 = edition({ season: "Atom02" });
    const grid = one([], { catalogue: atom02, open: coming(null, atom02[3]) });
    expect(planGrid(grid, true).numbers[3]!.coming).toBe(1);
  });
});

describe("the list", () => {
  const seasons = ["Atom02", "Cream01"];
  const members = ["SeoYeon", "HyeRin"];
  const compare = {
    compareNewestSeason: (a: string, b: string) => seasons.indexOf(a) - seasons.indexOf(b),
    compareMember: (a: string, b: string) => members.indexOf(a) - members.indexOf(b),
  };
  function list(specs: [string, string, number[]][], leaveRsOut = false) {
    const objekts = specs.map(([season, member]) => edition({ season, member }));
    const copies = specs.flatMap(([, , counts], i) => held(objekts[i]!, counts));
    return listGrids(build(copies, { catalogue: objekts.flat() }), leaveRsOut, compare);
  }
  const names = (rows: ReturnType<typeof list>["ready"]) =>
    rows.map((row) => `${row.grid.season} ${row.grid.member}`);
  const lacking = (count: number) => ONE_EACH.map((n, i) => (i < count ? 0 : n));

  test("puts the most times ready first, then the fewest missing", () => {
    const parts = list([
      ["Cream01", "A", lacking(5)],
      ["Cream01", "B", ONE_EACH],
      ["Cream01", "C", lacking(1)],
      ["Cream01", "D", Array<number>(8).fill(2)],
    ]);
    expect(parts.ready.map((row) => [row.grid.member, row.ready])).toEqual([
      ["D", 2],
      ["B", 1],
    ]);
    expect(parts.notReady.map((row) => [row.grid.member, row.missing])).toEqual([
      ["C", 1],
      ["A", 5],
    ]);
  });

  test("breaks a tie by newest season, then member order", () => {
    const parts = list([
      ["Cream01", "HyeRin", ONE_EACH],
      ["Cream01", "SeoYeon", ONE_EACH],
      ["Atom02", "HyeRin", ONE_EACH],
    ]);
    expect(names(parts.ready)).toEqual(["Atom02 HyeRin", "Cream01 SeoYeon", "Cream01 HyeRin"]);
  });

  test("says how many numbers the next one lacks", () => {
    const [row] = list([["Cream01", "SeoYeon", [3, 3, 3, 2, 3, 3, 2, 3]]]).ready;
    expect(row).toMatchObject({ ready: 2, missing: 2 });
  });

  test("keeps grids with nothing usable apart", () => {
    const parts = list([
      ["Cream01", "SeoYeon", [1]],
      ["Cream01", "HyeRin", []],
      ["Atom02", "HyeRin", []],
    ]);
    expect(names(parts.notReady)).toEqual(["Cream01 SeoYeon"]);
    expect(names(parts.unused)).toEqual(["Atom02 HyeRin", "Cream01 HyeRin"]);
  });

  test("keeps its order after a plan", () => {
    const grids = build([...held(first, SPREAD)], {
      catalogue: [...first, ...edition({ member: "HyeRin" })],
    });
    const order = () => listGrids(grids, false, compare).unused.map((row) => row.grid.key);
    const notReady = () => listGrids(grids, false, compare).notReady.map((row) => row.grid.key);
    const before = [order(), notReady()];
    for (const grid of grids) planGrid(grid, false, 20);
    expect([order(), notReady()]).toEqual(before);
  });

  test("moves a grid of only RS copies there when RS is left out", () => {
    const copies = [copy(first[0]!, { reprint: true })];
    expect(listGrids(build(copies), false, compare).unused).toHaveLength(0);
    expect(listGrids(build(copies), true, compare).unused).toHaveLength(1);
  });
});

const numbered = (objekt: Collection, serials: number[], fields: Partial<GridCopy> = {}) =>
  serials.map((serial) => copy(objekt, { ...fields, serial }));

function spares(
  copies: GridCopy[],
  number: number,
  { leaveRsOut = false, ...options }: Parameters<typeof build>[1] & { leaveRsOut?: boolean } = {},
) {
  const planned = planGrid(one(copies, options), leaveRsOut, 1).numbers[at(number)]!;
  const serials = new Map(copies.map((c) => [c.tokenId, c]));
  return pickSpares(planned, leaveRsOut).map((id) => {
    const held = serials.get(id)!;
    return `${held.slug.split("-").at(-1)!.toUpperCase()} #${held.serial}`;
  });
}

describe("the copies a draft offers", () => {
  test("are as many as each number's spares", () => {
    const grid = one(held(first, SPREAD));
    const picked = planGrid(grid, false, 1).numbers.map((n) => pickSpares(n, false).length);
    expect(picked).toEqual([2, 0, 1, 0, 0, 3, 0, 0]);
  });

  test("have the highest serials", () => {
    expect(spares(numbered(first[0]!, [12, 340, 7]), 101)).toEqual(["101Z #340", "101Z #12"]);
  });

  test("put RS first", () => {
    const copies = [...numbered(first[6]!, [900]), ...numbered(first[6]!, [4], { reprint: true })];
    expect(spares(copies, 107)).toEqual(["107Z #4"]);
  });

  test("are originals only with RS left out", () => {
    const copies = [
      ...numbered(first[6]!, [900, 30]),
      ...numbered(first[6]!, [4], { reprint: true }),
    ];
    expect(spares(copies, 107, { leaveRsOut: true })).toEqual(["107Z #900"]);
  });

  test("put a copy too new to have a mark last", () => {
    const copies = [
      ...numbered(first[6]!, [30]),
      ...numbered(first[6]!, [2000], { mintedAt: FRESH }),
    ];
    expect(spares(copies, 107)).toEqual(["107Z #30"]);
  });

  test("are never locked", () => {
    const copies = numbered(first[0]!, [7, 12, 340]);
    const locks = [copies[2]!.tokenId];
    expect(spares(copies, 101, { locks })).toEqual(["101Z #12", "101Z #7"]);
    expect(spares(copies, 101, { locks, leaveRsOut: true })).toEqual(["101Z #12", "101Z #7"]);
  });
});

describe("any-copy promises and a draft", () => {
  const promised = (count: number) => legs({ anyCopy: [{ slug: first[2]!.slug, count }] });
  const physical = collection("103A");

  test("keep as many copies back", () => {
    const copies = numbered(first[2]!, [10, 20, 30]);
    const open = promised(1);
    expect(spares(copies, 103, { open })).toEqual(["103Z #30"]);
    expect(spares(copies, 103, { open, leaveRsOut: true })).toEqual(["103Z #30"]);
  });

  test("keep them back from their own collection", () => {
    const copies = [...numbered(first[2]!, [900, 800]), ...numbered(physical, [20, 10])];
    const options = { catalogue: [...first, physical], open: promised(1) };
    expect(spares(copies, 103, options)).toEqual(["103Z #900", "103A #20"]);
    expect(spares(copies, 103, { ...options, leaveRsOut: true })).toEqual([
      "103Z #900",
      "103A #20",
    ]);
  });

  test("larger than what is held take nothing from another collection", () => {
    const copies = [...numbered(first[2]!, [900]), ...numbered(physical, [20, 10])];
    const options = { catalogue: [...first, physical], open: promised(5) };
    expect(spares(copies, 103, options)).toEqual(["103A #20"]);
  });
});

test("a draft offers exactly the spares, whatever is locked, promised or planned", () => {
  const physical = collection("101A");
  const kinds: Partial<GridCopy>[] = [{}, { reprint: true }, { mintedAt: FRESH }];
  const online = Array.from({ length: 6 }, (_, i) => copy(first[0]!, kinds[i % 3]));
  const cards = Array.from({ length: 3 }, () => copy(physical));
  const catalogue = [...first, physical];

  for (let onlineHeld = 0; onlineHeld <= 6; onlineHeld++) {
    for (let cardsHeld = 0; cardsHeld <= 3; cardsHeld++) {
      const copies = [...online.slice(0, onlineHeld), ...cards.slice(0, cardsHeld)];
      for (let lockMask = 0; lockMask < 1 << copies.length; lockMask++) {
        const locks = copies.filter((_, i) => lockMask & (1 << i)).map((c) => c.tokenId);
        for (const [promise, named] of [
          [0, 0],
          [1, 0],
          [2, 1],
          [9, 0],
        ] as const) {
          const namedIds = copies.slice(0, named).map((c) => c.tokenId);
          const open = legs({
            tokenIds: namedIds,
            anyCopy: [{ slug: first[0]!.slug, count: promise }],
          });
          const grid = one(copies, { catalogue, locks, open });
          for (const leaveRsOut of [false, true]) {
            for (let plan = 1; plan <= 4; plan++) {
              const number = planGrid(grid, leaveRsOut, plan).numbers[0]!;
              const ids = pickSpares(number, leaveRsOut);
              expect(ids).toHaveLength(number.spare);
              expect(new Set(ids).size).toBe(ids.length);
              expect(ids.filter((id) => locks.includes(id) || namedIds.includes(id))).toEqual([]);
            }
          }
        }
      }
    }
  }
});
