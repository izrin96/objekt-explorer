import { describe, expect, test } from "bun:test";

import { canBeReprint } from "@repo/lib/reprint";

import {
  type Decision,
  decideReprints,
  type Facts,
  type Lock,
  planAnswers,
  planWrites,
  REPRINT_SALES,
  REPRINT_SEASONS,
  type ReprintMint,
  type ReprintSpin,
  type Stored,
  unexplained,
} from "./reprint-rule";

const RIN = "0x1111111111111111111111111111111111111111";
const MIA = "0x2222222222222222222222222222222222222222";
const OPENING = REPRINT_SALES[0]!.from;
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const DAY = 24 * 60 * MINUTE;

let ids = 0;
const nextId = () => `id-${String(++ids).padStart(5, "0")}`;

function mint(tokenId: string, at: number, extra: Partial<ReprintMint> = {}): ReprintMint {
  const id = nextId();
  return {
    id,
    tokenId,
    at: OPENING + at,
    address: RIN,
    tx: `tx-${id}`,
    artist: "triples",
    season: "Atom01",
    member: "JiWoo",
    class: "First",
    collectionNo: "107Z",
    onOffline: "online",
    ...extra,
  };
}

const together = (tx: string, mints: ReprintMint[]) => mints.map((m) => ({ ...m, tx }));

const spin = (tokenId: string, at: number, extra: Partial<ReprintSpin> = {}): ReprintSpin => ({
  id: nextId(),
  tokenId,
  at: OPENING + at,
  address: RIN,
  artist: "triples",
  season: "Atom01",
  ...extra,
});

const grid = (
  tx: string,
  tokenIds: string[],
  at: number,
  extra: Partial<Lock> = {},
  firstNo = 101,
): Lock[] =>
  tokenIds.map((tokenId, i) => ({
    tokenId,
    tx,
    at: OPENING + at,
    owner: RIN,
    artist: "triples",
    season: "Atom01",
    member: "JiWoo",
    class: "First",
    collectionNo: `${firstNo + i}Z`,
    onOffline: "online",
    ...extra,
  }));

const special = (tokenId: string, at: number, extra: Partial<ReprintMint> = {}) =>
  mint(tokenId, at, { class: "Special", collectionNo: "201Z", ...extra });

function decide(facts: Partial<Facts>, from = 0, to = 30 * DAY) {
  const decisions = decideReprints(
    {
      mints: [],
      spins: [],
      locks: [],
      paid: new Map(facts.mints?.map((m) => [m.tokenId, false])),
      knownReprints: new Set(),
      cosmo: new Map(),
      ...facts,
    },
    OPENING + from,
    OPENING + to,
  );
  return Object.fromEntries(decisions.map((d) => [d.mint.tokenId, d.reprint]));
}

describe("bought in the sale", () => {
  test("several bought at once", () => {
    const mints = together("bundle", [mint("1", MINUTE), mint("2", MINUTE), mint("3", MINUTE)]);
    expect(decide({ mints })).toEqual({ "1": true, "2": true, "3": true });
  });

  test("one bought, with no spin before it", () => {
    expect(decide({ mints: [mint("1", MINUTE)] })).toEqual({ "1": true });
  });

  test("a Double bought", () => {
    const mints = [mint("1", MINUTE, { class: "Double", collectionNo: "301Z", season: "Ever01" })];
    expect(decide({ mints })).toEqual({ "1": true });
  });

  test("ARTMS sells on the same days", () => {
    const artms = { artist: "artms" as const, member: "Choerry" };
    const mints = [
      mint("1", MINUTE, { ...artms, class: "Double", collectionNo: "316Z", season: "Binary01" }),
      mint("2", MINUTE, artms),
      mint("3", MINUTE, { ...artms, season: "Binary01" }),
      mint("4", DAY + 2 * MINUTE, { ...artms, season: "Binary01" }),
    ];
    expect(decide({ mints })).toEqual({ "1": true, "2": true, "3": false, "4": true });
  });

  test("a physical objekt scanned during the sale is not decided", () => {
    const mints = [mint("1", MINUTE, { class: "Double", onOffline: "offline" })];
    expect(decide({ mints })).toEqual({});
  });

  test("another season or artist is not decided", () => {
    const mints = [
      mint("1", MINUTE, { season: "Divine02" }),
      mint("2", MINUTE, { artist: "idntt" }),
    ];
    expect(decide({ mints })).toEqual({});
  });

  test("a class the sale does not sell is not a reprint", () => {
    const mints = [mint("1", MINUTE, { class: "Premier", collectionNo: "401Z" })];
    expect(decide({ mints })).toEqual({ "1": false });
  });

  const edges = (from: number, until: number, extra: Partial<ReprintMint>) =>
    Object.values(
      decide(
        {
          mints: [from - SECOND, from, until - SECOND, until].map((at, i) =>
            mint(`${i}`, at, extra),
          ),
        },
        -DAY,
      ),
    );

  test("each season's First sells on its own day, with an hour for late deliveries", () => {
    const days = ["Atom01", "Binary01", "Cream01", "Divine01", "Ever01"];
    for (const [day, season] of days.entries()) {
      const until = (day + 1) * DAY + 60 * MINUTE;
      expect(edges(day * DAY, until, { season })).toEqual([false, true, true, false]);
    }
  });

  test("every season's Double sells from the opening to an hour after the close", () => {
    const extra = { class: "Double" as const, collectionNo: "319Z" };
    for (const season of ["Atom01", "Ever01"]) {
      const sold = edges(0, 5 * DAY + 60 * MINUTE, { ...extra, season });
      expect(sold).toEqual([false, true, true, false]);
    }
  });
});

describe("spun from a reprint", () => {
  test("a reprint spun gives a reprint", () => {
    const mints = [mint("2", MINUTE + 15 * SECOND)];
    expect(decide({ mints, spins: [spin("1", MINUTE)], knownReprints: new Set(["1"]) })).toEqual({
      "2": true,
    });
  });

  test("an original spun during the sale gives an original", () => {
    const mints = [mint("2", MINUTE + 15 * SECOND)];
    expect(decide({ mints, spins: [spin("1", MINUTE)] })).toEqual({ "2": false });
  });

  test("a reprint spun after the sale still gives one", () => {
    const mints = [mint("2", 20 * DAY + 15 * SECOND)];
    expect(decide({ mints, spins: [spin("1", 20 * DAY)], knownReprints: new Set(["1"]) })).toEqual({
      "2": true,
    });
  });

  test("a bundle bought a minute after a spin is not its result", () => {
    const bundle = Array.from({ length: 8 }, (_, i) => mint(`${10 + i}`, 2 * MINUTE));
    const result = decide({ mints: together("bundle", bundle), spins: [spin("1", MINUTE)] });
    expect(Object.values(result)).toEqual(Array(8).fill(true));
  });

  test("a batch of results minted within 10 minutes of their spins", () => {
    const mints = together("batch", [mint("11", 3 * MINUTE), mint("12", 3 * MINUTE)]);
    const spins = [spin("1", MINUTE), spin("2", 2 * MINUTE)];
    expect(decide({ mints, spins })).toEqual({ "11": false, "12": false });
  });

  test("an earlier mint outside the span takes the spin that is its own", () => {
    const mints = [mint("11", MINUTE + 15 * SECOND), mint("12", 5 * MINUTE)];
    expect(decide({ mints, spins: [spin("1", MINUTE)] }, 4 * MINUTE)).toEqual({ "12": true });
  });
});

describe("a Double", () => {
  const double = (tokenId: string, at: number) =>
    mint(tokenId, at, { class: "Double", collectionNo: "326Z" });

  test("bought after a spin that broke is not its result", () => {
    expect(decide({ mints: [double("2", 2 * MINUTE)], spins: [spin("1", MINUTE)] })).toEqual({
      "2": true,
    });
  });

  test("leaves the spin to the First that came from it", () => {
    const mints = [double("2", 2 * MINUTE), mint("3", 3 * MINUTE)];
    expect(decide({ mints, spins: [spin("1", MINUTE)] })).toEqual({ "2": true, "3": false });
  });

  test("bought together with a First keeps that First from the spin", () => {
    const mints = together("bundle", [double("2", 2 * MINUTE), mint("3", 2 * MINUTE)]);
    expect(decide({ mints, spins: [spin("1", MINUTE)] })).toEqual({ "2": true, "3": true });
  });
});

describe("a First or Double with no explanation", () => {
  const LATE = DAY + 11 * 60 * MINUTE;
  const FOUR_HOURS = 4 * 60 * MINUTE;
  const paid = (...tokenIds: string[]) => new Map(tokenIds.map((tokenId) => [tokenId, true]));
  const unpaid = (...tokenIds: string[]) => new Map(tokenIds.map((tokenId) => [tokenId, false]));

  test("is asked about, and nothing else is", () => {
    const mints = [
      mint("in-sale", MINUTE),
      mint("late", LATE),
      mint("late-double", 6 * DAY, { class: "Double", collectionNo: "326Z" }),
      mint("spun", LATE + MINUTE, { address: MIA }),
      special("no-lock", LATE),
      mint("premier", LATE, { class: "Premier", collectionNo: "401Z" }),
      mint("scan", LATE, { onOffline: "offline" }),
      mint("other-season", LATE, { season: "Divine02" }),
      mint("after-span", 8 * DAY),
    ];
    const spins = [spin("1", LATE, { address: MIA })];
    const asked = unexplained({ mints, spins, locks: [] }, OPENING, OPENING + 7 * DAY);
    expect(asked.map((m) => m.tokenId)).toEqual(["late", "late-double"]);
  });

  test("paid after its own sale opened, up to a week after the whole sale, was bought", () => {
    const week = 12 * DAY;
    const late = (at: number, extra?: Partial<ReprintMint>) =>
      decide({ mints: [mint("1", at, extra)], paid: paid("1") }, -DAY);
    expect(late(LATE)).toEqual({ "1": true });
    expect(late(week - SECOND)).toEqual({ "1": true });
    expect(late(week)).toEqual({ "1": false });
    expect(late(-SECOND)).toEqual({ "1": false });
    expect(late(MINUTE, { season: "Ever01" })).toEqual({ "1": false });
    expect(late(6 * DAY, { class: "Double", collectionNo: "326Z" })).toEqual({ "1": true });
  });

  test("not paid takes the mark of the latest spin in the hour before", () => {
    const mints = [mint("9", LATE)];
    const spins = [spin("1", LATE - 40 * MINUTE), spin("2", LATE - 30 * MINUTE)];
    const facts = { mints, spins, paid: unpaid("9") };
    expect(decide({ ...facts, knownReprints: new Set(["2"]) })).toEqual({ "9": true });
    expect(decide({ ...facts, knownReprints: new Set(["1"]) })).toEqual({ "9": false });
  });

  test("not paid passes over spins that have a result, early or late", () => {
    const mints = [
      mint("7", LATE - 30 * MINUTE + SECOND),
      mint("8", LATE - MINUTE),
      mint("9", LATE),
    ];
    const spins = [
      spin("1", LATE - 50 * MINUTE),
      spin("2", LATE - 40 * MINUTE),
      spin("3", LATE - 30 * MINUTE),
    ];
    expect(
      decide({ mints, spins, paid: unpaid("8", "9"), knownReprints: new Set(["1", "3"]) }),
    ).toEqual({ "7": true, "8": false, "9": true });
  });

  test("not paid, with no spin of its own in the hour before, has no mark", () => {
    const mints = [mint("9", LATE)];
    for (const spins of [
      [],
      [spin("1", LATE - 60 * MINUTE - SECOND)],
      [spin("1", LATE + SECOND)],
      [spin("1", LATE - 20 * MINUTE, { season: "Binary01" })],
      [spin("1", LATE - 20 * MINUTE, { artist: "artms" })],
      [spin("1", LATE - 20 * MINUTE, { address: MIA })],
    ]) {
      expect(decide({ mints, spins, paid: unpaid("9"), knownReprints: new Set(["1"]) })).toEqual({
        "9": false,
      });
    }
  });

  test("whose receipt was not read stays undecided", () => {
    const facts = { mints: [mint("9", LATE)], spins: [spin("1", LATE - 20 * MINUTE)] };
    expect(decide({ ...facts, paid: new Map(), knownReprints: new Set(["1"]) })).toEqual({
      "9": null,
    });
  });

  test("a paid Special goes by its lock alone", () => {
    const mints = [special("8", LATE), special("9", LATE + FOUR_HOURS)];
    const locks = grid("g", ["1", "2", "3", "4"], LATE);
    expect(decide({ mints, locks, paid: paid("8", "9") })).toEqual({ "8": false, "9": null });
  });
});

describe("made in a grid", () => {
  const FOUR = ["1", "2", "3", "4"];

  test("one reprint among the objekts makes the Special one", () => {
    const facts = { mints: [special("9", MINUTE + 5 * SECOND)], locks: grid("g", FOUR, MINUTE) };
    expect(decide({ ...facts, knownReprints: new Set(["3"]) })).toEqual({ "9": true });
    expect(decide(facts)).toEqual({ "9": false });
  });

  test("the lock may come after the Special", () => {
    const locks = grid("g", FOUR, MINUTE + 30 * SECOND);
    expect(decide({ mints: [special("9", MINUTE)], locks, knownReprints: new Set(["1"]) })).toEqual(
      {
        "9": true,
      },
    );
  });

  test("two grids in a row are matched in time order", () => {
    const mints = [special("8", MINUTE + 5 * SECOND), special("9", MINUTE + 45 * SECOND)];
    const locks = [
      ...grid("second", ["5", "6", "7"], MINUTE + 40 * SECOND),
      ...grid("first", FOUR, MINUTE),
    ];
    expect(decide({ mints, locks, knownReprints: new Set(["5", "6", "7"]) })).toEqual({
      "8": false,
      "9": true,
    });
  });

  test("two editions in a row", () => {
    const mints = [
      special("8", MINUTE + SECOND, { collectionNo: "216Z" }),
      special("9", MINUTE + 6 * SECOND, { collectionNo: "218Z" }),
    ];
    const locks = [
      ...grid("second", ["1", "2"], MINUTE, {}, 109),
      ...grid("third", ["3", "4"], MINUTE + 5 * SECOND, {}, 117),
    ];
    expect(decide({ mints, locks, knownReprints: new Set(["2"]) })).toEqual({
      "8": true,
      "9": false,
    });
  });

  test("a grid minutes after a spin goes by its lock, and leaves the spin its own result", () => {
    const mints = [special("8", 3 * MINUTE), mint("9", 4 * MINUTE)];
    const facts = { mints, spins: [spin("7", MINUTE)], locks: grid("lock", FOUR, 3 * MINUTE) };
    expect(decide({ ...facts, knownReprints: new Set(["7"]) })).toEqual({ "8": false, "9": true });
    expect(decide({ ...facts, knownReprints: new Set(["1"]) })).toEqual({ "8": true, "9": false });
  });

  test("one transaction that locks two people's grids keeps them apart", () => {
    const mints = [special("8", MINUTE), special("9", MINUTE, { address: MIA })];
    const locks = [...grid("g", ["1"], MINUTE), ...grid("g", ["2"], MINUTE, { owner: MIA })];
    expect(decide({ mints, locks, knownReprints: new Set(["2"]) })).toEqual({
      "8": false,
      "9": true,
    });
  });

  test("a grid whose Special came over a minute late leaves the next grids their own", () => {
    const mints = [special("7", 3 * MINUTE), special("8", 3 * MINUTE + 30 * SECOND)];
    const locks = [
      ...grid("first", ["1"], 3 * MINUTE - 72 * SECOND),
      ...grid("second", ["2"], 3 * MINUTE + 29 * SECOND),
    ];
    expect(decide({ mints, locks, knownReprints: new Set(["1"]) })).toEqual({
      "7": true,
      "8": false,
    });
  });

  test("a Special from a spin leaves the lock to the grid beside it", () => {
    const mints = [special("7", MINUTE + 10 * SECOND), special("8", 2 * MINUTE)];
    const facts = { mints, spins: [spin("6", MINUTE)], locks: grid("g", FOUR, 2 * MINUTE) };
    expect(decide({ ...facts, knownReprints: new Set(["6"]) })).toEqual({ "7": true, "8": false });
  });

  test("a Special older than a copy in the grid leaves the lock to the grid's own", () => {
    const mints = [
      special("7", MINUTE),
      mint("1", MINUTE + 10 * SECOND, { collectionNo: "101Z" }),
      special("8", MINUTE + 90 * SECOND),
    ];
    const facts = {
      mints,
      spins: [spin("6", MINUTE - 15 * SECOND)],
      locks: grid("g", FOUR, MINUTE + 25 * SECOND),
    };
    expect(decide({ ...facts, knownReprints: new Set(["6"]) })).toEqual({
      "1": true,
      "7": true,
      "8": true,
    });
    expect(decide(facts)).toEqual({ "1": true, "7": false, "8": true });
  });

  describe("several grids locked in one transaction", () => {
    const third = (tokenId: string, at: number) => special(tokenId, at, { collectionNo: "218Z" });
    const two = [
      ...grid("g", ["1", "2", "3", "4"], MINUTE, {}, 117),
      ...grid("g", ["5", "6", "7", "8"], MINUTE, {}, 117),
    ];
    const mints = [third("90", MINUTE + SECOND), third("91", MINUTE + 10 * SECOND)];
    const marks = (locks: Lock[], ...known: string[]) =>
      decide({ mints, locks, knownReprints: new Set(known) });

    test("give each Special its own", () => {
      expect(marks(two)).toEqual({ "90": false, "91": false });
      expect(marks(two, "2", "5")).toEqual({ "90": true, "91": true });
    });

    test("leave the Specials undecided when only some hold a reprint", () => {
      expect(marks(two, "1", "2")).toEqual({ "90": null, "91": null });
    });

    test("leave out a grid with a copy minted after the Special, on a second pass too", () => {
      const bought = mint("5", MINUTE + 5 * SECOND, { collectionNo: "117Z" });
      const facts = { mints: [...mints, bought], locks: two };
      const once = { "5": true, "90": false, "91": null };
      expect(decide(facts)).toEqual(once);
      expect(decide({ ...facts, knownReprints: new Set(["5"]) })).toEqual(once);
    });

    test("leave them undecided when a copy is missing and the rest are mixed", () => {
      const missing = two.filter((lock) => lock.tokenId !== "4");
      expect(marks(missing, "2", "5")).toEqual({ "90": null, "91": null });
      expect(marks(missing)).toEqual({ "90": false, "91": false });
      expect(marks(missing, "1", "2", "3", "5", "6", "7", "8")).toEqual({ "90": true, "91": true });
    });

    test("count once for each, and the next transaction stays the next Special's", () => {
      const next = grid("next", ["11", "12", "13", "14"], MINUTE + 20 * SECOND, {}, 117);
      const after = third("92", MINUTE + 21 * SECOND);
      const facts = { mints: [...mints, after], locks: [...two, ...next] };
      expect(decide({ ...facts, knownReprints: new Set(["11"]) })).toEqual({
        "90": false,
        "91": false,
        "92": true,
      });
    });
  });

  test("no lock within two minutes, or another member's or season's, leaves it undecided", () => {
    const mints = [special("9", 5 * MINUTE)];
    for (const locks of [
      [],
      grid("g", FOUR, 3 * MINUTE),
      grid("g", FOUR, 5 * MINUTE, { member: "Yeonji" }),
      grid("g", FOUR, 5 * MINUTE, { season: "Ever01" }),
      grid("g", FOUR, 5 * MINUTE, { owner: MIA }),
    ]) {
      expect(decide({ mints, locks, knownReprints: new Set(FOUR) })).toEqual({ "9": null });
    }
  });
});

test("bought, gridded, spun and spun again, in one pass", () => {
  const mints = [
    mint("1", MINUTE),
    special("2", 10 * MINUTE),
    special("3", 20 * MINUTE + SECOND, { collectionNo: "202Z" }),
    mint("4", 30 * MINUTE + SECOND),
  ];
  const facts = {
    mints: mints.toReversed(),
    locks: grid("g", ["1", "77"], 10 * MINUTE),
    spins: [spin("2", 20 * MINUTE), spin("3", 30 * MINUTE)],
  };
  const once = decide(facts);
  expect(once).toEqual({ "1": true, "2": true, "3": true, "4": true });
  expect(decide(facts)).toEqual(once);
});

describe("Cosmo's answer", () => {
  test("marks a Special the site left undecided", () => {
    const [decision] = decideReprints(
      {
        mints: [special("9", MINUTE)],
        spins: [],
        locks: [],
        paid: new Map(),
        knownReprints: new Set(),
        cosmo: new Map([["9", true]]),
      },
      OPENING,
      OPENING + DAY,
    );
    expect(decision).toMatchObject({ reprint: null, cosmo: true });
  });

  test("an objekt spun from the one it corrects follows it", () => {
    const facts = {
      mints: [mint("1", MINUTE), mint("2", 20 * MINUTE + SECOND)],
      spins: [spin("1", 20 * MINUTE)],
    };
    expect(decide(facts)).toEqual({ "1": true, "2": true });
    expect(decide({ ...facts, cosmo: new Map([["1", false]]) })).toEqual({ "1": true, "2": false });
  });
});

describe("planWrites", () => {
  const decided = (reprint: boolean | null, cosmo: boolean | null) => [
    { mint: mint("1", MINUTE), reprint, way: reprint ? ("sale" as const) : null, cosmo },
  ];
  const stored = (variant: "reprint" | "original", source: "sale" | "spin" | "grid" | "cosmo") =>
    new Map([["1", { variant, source }]]);
  const none = new Map();
  const plan = (
    decisions: Decision[],
    rows: ReadonlyMap<string, Stored>,
    answeredNow = new Set<string>(),
  ) => planWrites(decisions, rows, answeredNow);
  const empty = { upserts: [], deletes: [], disagreed: 0 };

  test("writes a new reprint once", () => {
    const row = { tokenId: "1", variant: "reprint" as const, source: "sale" as const };
    expect(plan(decided(true, null), none)).toEqual({ ...empty, upserts: [row] });
    expect(plan(decided(true, null), stored("reprint", "sale"))).toEqual(empty);
  });

  test("an original gets no row, and loses a mark its parent no longer gives", () => {
    expect(plan(decided(false, null), none)).toEqual(empty);
    expect(plan(decided(false, null), stored("reprint", "spin"))).toEqual({
      ...empty,
      deletes: ["1"],
    });
  });

  test("Cosmo says original: the mark goes and it counts as a disagreement", () => {
    expect(plan(decided(true, false), stored("reprint", "sale"))).toEqual({
      upserts: [{ tokenId: "1", variant: "original", source: "cosmo" }],
      deletes: [],
      disagreed: 1,
    });
  });

  test("Cosmo says reprint: marked, and a disagreement only where the site said original", () => {
    const upserts = [{ tokenId: "1", variant: "reprint" as const, source: "cosmo" as const }];
    expect(plan(decided(null, true), none)).toEqual({ ...empty, upserts });
    expect(plan(decided(false, true), none)).toEqual({ ...empty, upserts, disagreed: 1 });
  });

  test("never replaces a row Cosmo decided", () => {
    expect(plan(decided(true, null), stored("original", "cosmo"))).toEqual(empty);
    expect(plan(decided(false, null), stored("reprint", "cosmo"))).toEqual(empty);
  });

  test("a disagreement counts once: when Cosmo answers, not each time the pass goes by", () => {
    const rows = stored("original", "cosmo");
    expect(plan(decided(true, false), rows)).toEqual(empty);
    expect(plan(decided(true, false), rows, new Set(["1"]))).toEqual({ ...empty, disagreed: 1 });
  });
});

describe("planAnswers", () => {
  const answer = (reprint: boolean, row?: Stored) =>
    planAnswers(new Map([["1", reprint]]), new Map(row ? [["1", row]] : []));
  const nothing = { upserts: [], changed: [] };
  const reprint = { tokenId: "1", variant: "reprint", source: "cosmo" } as const;
  const original = { tokenId: "1", variant: "original", source: "cosmo" } as const;

  test("a reprint the site had not marked is marked, and the pass goes back for it", () => {
    expect(answer(true)).toEqual({ upserts: [reprint], changed: ["1"] });
  });

  test("a mark Cosmo confirms becomes Cosmo's, with nothing to go back for", () => {
    expect(answer(true, { variant: "reprint", source: "sale" })).toEqual({
      upserts: [reprint],
      changed: [],
    });
    expect(answer(true, { variant: "reprint", source: "cosmo" })).toEqual(nothing);
  });

  test("a mark Cosmo denies is taken off, its own earlier one included", () => {
    for (const source of ["spin", "cosmo"] as const) {
      expect(answer(false, { variant: "reprint", source })).toEqual({
        upserts: [original],
        changed: ["1"],
      });
    }
  });

  test("an original the site never marked needs no row", () => {
    expect(answer(false)).toEqual(nothing);
    expect(answer(false, { variant: "original", source: "cosmo" })).toEqual(nothing);
  });
});

describe("the sale's seasons", () => {
  test("are all collections a list can mark RS", () => {
    const refused = REPRINT_SEASONS.filter(
      ({ artist, season }) => !canBeReprint({ artist, season, onOffline: "online" }),
    );
    expect(refused).toEqual([]);
  });
});
