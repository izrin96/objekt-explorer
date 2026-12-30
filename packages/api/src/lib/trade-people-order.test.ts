import { describe, expect, test } from "bun:test";

import {
  buildPeopleOrder,
  nextSlice,
  type OrderEntry,
  orderReader,
  ordersFingerprint,
  readBatches,
  readBudget,
  resumeAt,
  sectionOf,
} from "./trade-people-order";

describe("readBudget", () => {
  test("the first read always runs, later ones spend the budget", () => {
    const reads = readBudget(2);
    expect(reads.allow(false)).toBe(true);
    expect(reads.allow(false)).toBe(true);
    expect(reads.allow(false)).toBe(false);
    expect(reads.allow(true)).toBe(true);
  });
});

describe("readBatches", () => {
  const source = (n: number, kept: (row: number) => boolean) => {
    let at = 0;
    return {
      fetch: async (limit: number) => {
        const rows = Array.from({ length: Math.min(limit, n - at) }, (_, i) => at + i + 1);
        at += rows.length;
        return { rows, exhausted: at >= n };
      },
      load: async (rows: number[]) => rows.filter(kept),
    };
  };

  test("a first batch that all emptied still moves past it", async () => {
    const read = await readBatches({ need: 3, budget: readBudget(0), ...source(10, () => false) });
    expect(read).toEqual({ taken: [], examined: 3, dry: false });
  });

  test("the budget stops a run of sold-out rows without calling them dry", async () => {
    const read = await readBatches({
      need: 2,
      budget: readBudget(2),
      ...source(20, (row) => row > 15),
    });
    expect(read).toEqual({ taken: [], examined: 6, dry: false });
  });

  test("the first read runs on a spent budget", async () => {
    const budget = readBudget(0);
    expect(budget.allow(false)).toBe(false);
    const read = await readBatches({ need: 2, budget, ...source(5, () => true) });
    expect(read).toEqual({ taken: [1, 2], examined: 2, dry: false });
  });

  test("rows running out is dry, and keeps what it found", async () => {
    const read = await readBatches({
      need: 4,
      budget: readBudget(3),
      ...source(3, (row) => row !== 2),
    });
    expect(read).toEqual({ taken: [1, 3], examined: 3, dry: true });
  });
});

const ids = (people: OrderEntry[]) => people.map((entry) => entry.id);
const entries = (...names: string[]) => names.map((id) => ({ id }));

describe("buildPeopleOrder", () => {
  test("keeps the sections in order, each tagged", () => {
    const { people, capped } = buildPeopleOrder(
      [
        { section: "mutual", people: entries("m1", "m2") },
        { section: "oneWay", people: entries("o1") },
        { people: entries("t1", "t2") },
      ],
      undefined,
    );
    expect(people).toEqual([
      { id: "m1", section: "mutual" },
      { id: "m2", section: "mutual" },
      { id: "o1", section: "oneWay" },
      { id: "t1" },
      { id: "t2" },
    ]);
    expect(capped).toBe(false);
  });

  test("a person in two sections keeps the first place", () => {
    const { people } = buildPeopleOrder(
      [
        {
          section: "mutual",
          people: [{ id: "a" }],
        },
        { section: "oneWay", people: entries("b", "a", "c") },
      ],
      undefined,
    );
    expect(people.map((entry) => [entry.id, entry.section])).toEqual([
      ["a", "mutual"],
      ["b", "oneWay"],
      ["c", "oneWay"],
    ]);
  });

  test("leaves out the lead", () => {
    const { people } = buildPeopleOrder(
      [{ section: "oneWay", people: entries("a", "lead") }, { people: entries("lead", "b") }],
      "lead",
    );
    expect(ids(people)).toEqual(["a", "b"]);
  });

  test("stops at the cap and says so", () => {
    const sections = [
      { section: "mutual" as const, people: entries("a", "b") },
      { people: entries("c", "d") },
    ];
    const cut = buildPeopleOrder(sections, undefined, 3);
    expect(ids(cut.people)).toEqual(["a", "b", "c"]);
    expect(cut.capped).toBe(true);
    expect(buildPeopleOrder(sections, undefined, 4).capped).toBe(false);
  });

  test("repeats and the lead don't count toward the cap", () => {
    const { people, capped } = buildPeopleOrder(
      [{ section: "mutual", people: entries("a", "lead") }, { people: entries("a", "b") }],
      "lead",
      2,
    );
    expect(ids(people)).toEqual(["a", "b"]);
    expect(capped).toBe(false);
  });
});

describe("sectionOf", () => {
  const swap = { tags: ["wtt" as const] };
  const sale = { tags: ["wts" as const] };

  test("with every post kept, a person stays where they were ranked", () => {
    expect(sectionOf("mutual", [sale, swap])).toBe("mutual");
    expect(sectionOf("oneWay", [swap])).toBe("oneWay");
    expect(sectionOf(undefined, [sale])).toBe("oneWay");
  });

  test("a filter that empties the swap post leaves One way", () => {
    expect(sectionOf("mutual", [sale])).toBe("oneWay");
    expect(sectionOf("mutual", [{ tags: ["wtb"] }, sale])).toBe("oneWay");
  });

  test("a sale post open to swaps is a swap post", () => {
    expect(sectionOf("mutual", [{ tags: ["wts", "wtt"] }])).toBe("mutual");
  });

  test("no post kept, no section", () => {
    expect(sectionOf("mutual", [])).toBeUndefined();
    expect(sectionOf("oneWay", [])).toBeUndefined();
  });
});

describe("nextSlice", () => {
  const people = entries("a", "b", "c");

  test("reads from the position", () => {
    expect(ids(nextSlice(people, 1, 5))).toEqual(["b", "c"]);
    expect(ids(nextSlice(people, 0, 2))).toEqual(["a", "b"]);
  });

  test("is empty past the end", () => {
    expect(nextSlice(people, 3, 5)).toEqual([]);
    expect(nextSlice(people, 7, 5)).toEqual([]);
  });
});

describe("resumeAt", () => {
  const order: OrderEntry[] = [
    { id: "m1", section: "mutual" },
    { id: "m2", section: "mutual" },
    { id: "o1", section: "oneWay" },
    { id: "t1" },
    { id: "t2" },
  ];

  test("goes on after the cursor's person when they are in the order", () => {
    expect(resumeAt(order, { userId: "o1", at: 1 })).toBe(3);
    expect(resumeAt(order, { userId: "t2", at: 0 })).toBe(5);
  });

  test("else at the cursor's position", () => {
    expect(resumeAt(order, { userId: "gone", at: 2 })).toBe(2);
  });

  test("keeps a position past the end, so a capped order's tail goes on from the cursor's keyset", () => {
    expect(resumeAt(order, { userId: "gone", at: 9 })).toBe(9);
  });
});

describe("ordersFingerprint", () => {
  const base = {
    facets: { artist: ["tripleS", "artms"], member: [], season: ["Atom01"] },
    type: "all" as const,
    slug: null,
    mode: "any" as const,
    listId: 4,
    lead: null,
  };

  test("is the same in any key or value order", () => {
    const shuffled = {
      ...base,
      facets: { season: ["Atom01"], member: [], artist: ["artms", "tripleS"] },
    };
    expect(ordersFingerprint(shuffled)).toBe(ordersFingerprint(base));
  });

  // the value `main` gave before there was a version, so orders stored then still match
  test("is unchanged with no version chosen", () => {
    const stored = "c29be465bf9b3d45e1a2217a0e339cc49be6f7e3";
    expect(ordersFingerprint(base)).toBe(stored);
    expect(ordersFingerprint({ ...base, version: undefined })).toBe(stored);
  });

  test("differs for each version", () => {
    const fingerprints = [undefined, "original", "reprint"].map((version) =>
      ordersFingerprint({ ...base, version: version as "original" | "reprint" | undefined }),
    );
    expect(new Set(fingerprints).size).toBe(3);
  });

  test("differs when a filter, the mode, the Compare with list or the lead does", () => {
    const fingerprint = ordersFingerprint(base);
    for (const other of [
      { ...base, facets: { ...base.facets, member: ["SeoYeon"] } },
      { ...base, type: "wtt" as const },
      { ...base, slug: "atom01-seoyeon-204z" },
      { ...base, mode: "mutual" as const },
      { ...base, listId: null },
      { ...base, lead: "u1" },
    ]) {
      expect(ordersFingerprint(other)).not.toBe(fingerprint);
    }
  });
});

describe("orderReader", () => {
  const keyset = (userId: string, minute: number) => ({
    userId,
    bumpedAt: new Date(Date.UTC(2026, 9, 1, 0, 60 - minute)).toISOString(),
  });
  const past = [keyset("x1", 1), keyset("x2", 2), keyset("x3", 3)];
  const fetchMore =
    (calls: (string | undefined)[]) =>
    async (after: { userId: string } | undefined, limit: number) => {
      calls.push(after?.userId);
      const from = after ? past.findIndex((row) => row.userId === after.userId) + 1 : 0;
      return past.slice(from, from + limit);
    };
  const ids = (rows: { id: string }[]) => rows.map((row) => row.id);

  test("an uncapped order reads its entries and is exhausted at its end", async () => {
    const calls: (string | undefined)[] = [];
    const reader = orderReader({ people: entries("a", "b", "c") }, 1, undefined, fetchMore(calls));
    expect(await reader.fetch(1)).toEqual({ rows: [{ id: "b" }], exhausted: false });
    expect(await reader.fetch(5)).toEqual({ rows: [{ id: "c" }], exhausted: true });
    expect(reader.position()).toBe(3);
    expect(await reader.fetch(5)).toEqual({ rows: [], exhausted: true });
    expect(calls).toEqual([]);
  });

  test("at a capped order's end it goes on by keyset from `more`", async () => {
    const calls: (string | undefined)[] = [];
    const order = { people: entries("a", "b"), more: { after: keyset("b", 0) } };
    const reader = orderReader(order, 0, undefined, fetchMore(calls));
    expect(await reader.fetch(2)).toEqual({ rows: entries("a", "b"), exhausted: false });
    const next = await reader.fetch(2);
    expect(ids(next.rows)).toEqual(["x1", "x2"]);
    expect(next.rows[0]?.bumpedAt).toBe(past[0]?.bumpedAt);
    expect(next.exhausted).toBe(false);
    expect(await reader.fetch(2)).toMatchObject({ rows: [{ id: "x3" }], exhausted: true });
    expect(calls).toEqual(["b", "x2"]);
    expect(reader.position()).toBe(5);
  });

  test("a capped order with no tail kept reads the tail from its top", async () => {
    const calls: (string | undefined)[] = [];
    const reader = orderReader({ people: entries("a"), more: {} }, 1, undefined, fetchMore(calls));
    expect(ids((await reader.fetch(1)).rows)).toEqual(["x1"]);
    expect(calls).toEqual([undefined]);
  });

  test("a cursor resumed at the order's end goes on from `more`, not its own person", async () => {
    const calls: (string | undefined)[] = [];
    const order = { people: entries("a", "b"), more: { after: keyset("b", 0) } };
    const reader = orderReader(order, 2, keyset("x2", 2), fetchMore(calls));
    expect(ids((await reader.fetch(1)).rows)).toEqual(["x1"]);
    expect(calls).toEqual(["b"]);
  });

  test("a cursor already past the order goes on from the cursor's person", async () => {
    const calls: (string | undefined)[] = [];
    const order = { people: entries("a", "b"), more: { after: keyset("b", 0) } };
    const reader = orderReader(order, 3, keyset("x1", 1), fetchMore(calls));
    expect(ids((await reader.fetch(5)).rows)).toEqual(["x2", "x3"]);
    expect(calls).toEqual(["x1"]);
    expect(reader.position()).toBe(5);
  });

  test("one page reads past the order's end into the keyset", async () => {
    const reader = orderReader(
      { people: entries("a", "b"), more: { after: keyset("b", 0) } },
      1,
      undefined,
      fetchMore([]),
    );
    const read = await readBatches({
      need: 3,
      budget: readBudget(3),
      fetch: reader.fetch,
      load: async (rows) => rows.map((row) => row.id),
    });
    expect(read.taken).toEqual(["b", "x1", "x2"]);
    expect(read.examined?.id).toBe("x2");
    expect(read.dry).toBe(false);
    expect(reader.position()).toBe(4);
  });
});

describe("leaving Can swap", () => {
  const order: OrderEntry[] = [
    { id: "m1", section: "mutual", rank: 1 },
    { id: "m2", section: "mutual", rank: 3 },
    { id: "m3", section: "mutual", rank: 0 },
    { id: "o1", section: "oneWay", rank: 2 },
    { id: "o2", section: "oneWay", rank: 4 },
    { id: "t1" },
  ];
  const none = async () => [];
  const read = async (at: number, limit: number, ...left: string[]) => {
    const reader = orderReader({ people: order }, at, undefined, none);
    await reader.fetch(limit);
    const batch = reader.toOneWay(new Set(left));
    return { reader, shown: ids(batch.rows), exhausted: batch.exhausted };
  };

  test("a person whose place is further on is left to a later batch", async () => {
    const { reader, shown } = await read(0, 2, "m2");
    expect(shown).toEqual(["m1"]);
    expect(reader.position()).toBe(1);
    const next = await reader.fetch(9);
    expect(next.rows.map(({ id, section }) => [id, section])).toEqual([
      ["m3", "mutual"],
      ["o1", "oneWay"],
      ["m2", "oneWay"],
      ["o2", "oneWay"],
      ["t1", undefined],
    ]);
    expect(next.exhausted).toBe(true);
  });

  test("a place inside the batch is shown there", async () => {
    const { shown, reader } = await read(0, 5, "m1", "m2");
    expect(shown).toEqual(["m3", "m1", "o1", "m2", "o2"]);
    expect(reader.position()).toBe(5);
  });

  test("a place right after the batch is shown with it", async () => {
    const { shown } = await read(1, 2, "m3");
    expect(shown).toEqual(["m2", "m3"]);
  });

  test("a batch that all leaves goes on from the same place", async () => {
    const { shown, reader, exhausted } = await read(0, 1, "m1");
    expect(shown).toEqual([]);
    expect(exhausted).toBe(false);
    expect(reader.position()).toBe(0);
    expect(ids((await reader.fetch(1)).rows)).toEqual(["m2"]);
  });

  test("a last batch that moves people inside itself is still the end", async () => {
    const people: OrderEntry[] = [
      { id: "m1", section: "mutual", rank: 1 },
      { id: "m2", section: "mutual", rank: 0 },
    ];
    const reader = orderReader({ people }, 0, undefined, none);
    await reader.fetch(2);
    expect(reader.toOneWay(new Set(["m1"]))).toMatchObject({ exhausted: true });
    expect(ids(reader.people())).toEqual(["m2", "m1"]);
  });

  test("pages show everyone once, Can swap first", async () => {
    const left = new Set(["m1", "m3"]);
    for (const size of [1, 2, 3, 4, 6]) {
      const shown: string[] = [];
      let people = order;
      let at = 0;
      for (let page = 0; page < 20 && at < people.length; page++) {
        const reader = orderReader({ people }, at, undefined, none);
        const batch = await reader.fetch(size);
        const leaving = batch.rows.filter((row) => row.section === "mutual" && left.has(row.id));
        const { rows } =
          leaving.length > 0 ? reader.toOneWay(new Set(leaving.map((row) => row.id))) : batch;
        shown.push(...ids(rows));
        people = reader.people();
        at = reader.position();
      }
      expect(shown).toEqual(["m2", "m3", "m1", "o1", "o2", "t1"]);
    }
  });
});
