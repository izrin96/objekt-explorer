import { describe, expect, test } from "bun:test";

import { Addresses } from "@repo/lib";

import {
  type CheckedObjekt,
  type Tally,
  addToTally,
  compareWithChain,
  cosmoHold,
  decodeAggregate3,
  OWNER_OF,
  decodeMinted,
  idsToRecheck,
  outcomeLine,
  isSerializationFailure,
  settleMismatches,
  encodeAggregate3,
} from "./transferability-check";

const ABSTRACT_OBJEKT = "0x99bb83ae9bb0c0a6be865cacf67760947f91cb70";

const ENCODED_TWO =
  "0x82ad56cb" +
  "0000000000000000000000000000000000000000000000000000000000000020" +
  "0000000000000000000000000000000000000000000000000000000000000002" +
  "0000000000000000000000000000000000000000000000000000000000000040" +
  "0000000000000000000000000000000000000000000000000000000000000100" +
  "00000000000000000000000099bb83ae9bb0c0a6be865cacf67760947f91cb70" +
  "0000000000000000000000000000000000000000000000000000000000000001" +
  "0000000000000000000000000000000000000000000000000000000000000060" +
  "0000000000000000000000000000000000000000000000000000000000000024" +
  "b2c03a500000000000000000000000000000000000000000000000000000000001d81759" +
  "00000000000000000000000000000000000000000000000000000000" +
  "00000000000000000000000099bb83ae9bb0c0a6be865cacf67760947f91cb70" +
  "0000000000000000000000000000000000000000000000000000000000000001" +
  "0000000000000000000000000000000000000000000000000000000000000060" +
  "0000000000000000000000000000000000000000000000000000000000000024" +
  "b2c03a500000000000000000000000000000000000000000000000000000000001d8175a" +
  "00000000000000000000000000000000000000000000000000000000";

const NODE_RESULT =
  "0x" +
  "0000000000000000000000000000000000000000000000000000000000000020" +
  "0000000000000000000000000000000000000000000000000000000000000002" +
  "0000000000000000000000000000000000000000000000000000000000000040" +
  "00000000000000000000000000000000000000000000000000000000000000c0" +
  "0000000000000000000000000000000000000000000000000000000000000001" +
  "0000000000000000000000000000000000000000000000000000000000000040" +
  "0000000000000000000000000000000000000000000000000000000000000020" +
  "0000000000000000000000000000000000000000000000000000000000000000" +
  "0000000000000000000000000000000000000000000000000000000000000001" +
  "0000000000000000000000000000000000000000000000000000000000000040" +
  "0000000000000000000000000000000000000000000000000000000000000020" +
  "0000000000000000000000000000000000000000000000000000000000000000";

const w = (n: number) => n.toString(16).padStart(64, "0");

function aggregateReturn(entries: [success: boolean, data: string][]) {
  const bodies = entries.map(([success, data]) => {
    const hex = data.slice(2);
    return `${w(success ? 1 : 0)}${w(64)}${w(hex.length / 2)}${hex.padEnd(Math.ceil(hex.length / 64) * 64, "0")}`;
  });
  let offset = entries.length * 32;
  const heads = bodies.map((body) => {
    const head = w(offset);
    offset += body.length / 2;
    return head;
  });
  return `0x${w(32)}${w(entries.length)}${heads.join("")}${bodies.join("")}`;
}

describe("encodeAggregate3", () => {
  test("matches an independently encoded call", () => {
    expect(encodeAggregate3(ABSTRACT_OBJEKT, ["30938969", "30938970"])).toBe(ENCODED_TWO);
  });

  test("a selector replaces the call's first four bytes", () => {
    const encoded = encodeAggregate3(ABSTRACT_OBJEKT, ["30938969", "30938970"], OWNER_OF);
    expect(encoded).toBe(ENCODED_TWO.replaceAll("b2c03a50", "6352211e"));
  });

  test("an empty page is an empty array", () => {
    expect(encodeAggregate3(Addresses.OBJEKT, [])).toBe(`0x82ad56cb${w(32)}${w(0)}`);
  });
});

describe("decodeAggregate3", () => {
  test("reads the node's answer", () => {
    expect(decodeAggregate3(NODE_RESULT, 2)).toEqual([false, false]);
  });

  test("a failed entry or a malformed return is no answer, never false or true", () => {
    const result = aggregateReturn([
      [true, `0x${w(1)}`],
      [false, "0x"],
      [true, `0x${w(0)}`],
      [true, "0x"],
      [true, `0x${w(2)}`],
      [true, `0x${w(1)}${w(1)}`],
    ]);
    expect(decodeAggregate3(result, 6)).toEqual([true, null, false, null, null, null]);
  });

  test("a different entry count throws", () => {
    expect(() => decodeAggregate3(NODE_RESULT, 3)).toThrow("aggregate3 returned 2 entries");
  });

  test("a truncated result throws", () => {
    expect(() => decodeAggregate3(NODE_RESULT.slice(0, 200), 2)).toThrow("ends at byte");
  });
});

const row = (id: string, transferable: boolean, cls: string | null = "First"): CheckedObjekt => ({
  id,
  class: cls,
  transferable,
});

describe("compareWithChain", () => {
  test("splits mismatches by direction and counts no answer as skipped", () => {
    const rows = [row("1", true), row("2", false), row("3", true), row("4", false)];
    const { mismatches, skipped } = compareWithChain(rows, [false, true, true, null]);
    expect(mismatches).toEqual([
      { ...row("1", true), chain: false, direction: "true-in-db" },
      { ...row("2", false), chain: true, direction: "false-in-db" },
    ]);
    expect(skipped).toEqual(["4"]);
  });

  test("a length mismatch throws", () => {
    expect(() => compareWithChain([row("1", true)], [])).toThrow();
  });
});

describe("addToTally", () => {
  test("counts checked rows and mismatches per class", () => {
    const rows = [row("1", true), row("2", true, "Welcome"), row("3", false, null)];
    const { mismatches } = compareWithChain(rows, [false, true, true]);
    const tally: Tally = new Map();
    addToTally(tally, rows, mismatches);
    addToTally(tally, [row("4", true)], []);
    expect(Object.fromEntries(tally)).toEqual({
      First: { checked: 2, "true-in-db": 1, "false-in-db": 0 },
      Welcome: { checked: 1, "true-in-db": 0, "false-in-db": 0 },
      "(no collection)": { checked: 1, "true-in-db": 0, "false-in-db": 1 },
    });
  });
});

describe("cosmoHold", () => {
  const record = (extra: object = {}) => ({
    transferable: false,
    chainHeight: 900,
    supersededAt: null,
    gridded: true,
    ...extra,
  });
  const mismatch = { chain: true };

  test("applies with no record", () => {
    expect(cosmoHold(mismatch, null, 950)).toBe("apply");
    expect(cosmoHold(mismatch, undefined, null)).toBe("apply");
  });

  test("applies when the record agrees with the chain value", () => {
    expect(cosmoHold(mismatch, record({ transferable: true }), null)).toBe("apply");
  });

  test("holds a disagreeing record with no newer update", () => {
    expect(cosmoHold(mismatch, record(), null)).toBe("held");
    expect(cosmoHold(mismatch, record(), 850)).toBe("held");
  });

  test("an update above the record's height supersedes it", () => {
    expect(cosmoHold(mismatch, record(), 901)).toBe("superseded");
  });

  test("an update at exactly the record's height still holds", () => {
    expect(cosmoHold(mismatch, record(), 900)).toBe("held");
  });

  test("a record of an objekt not used in a grid never holds", () => {
    expect(cosmoHold(mismatch, record({ gridded: false }), null)).toBe("apply");
    expect(cosmoHold(mismatch, record({ gridded: false }), 901)).toBe("apply");
  });

  test("applies over a record already superseded", () => {
    const gone = record({ supersededAt: "2026-11-17T00:00:00.000Z" });
    expect(cosmoHold(mismatch, gone, null)).toBe("apply");
  });

  test("a record whose token moved since is still held", () => {
    const moved = { ...record(), receivedAt: "2026-11-10T00:00:00.000Z" };
    expect(cosmoHold(mismatch, moved, null)).toBe("held");
  });
});

describe("decodeMinted", () => {
  test("a failed ownerOf call is a token the chain has not minted", () => {
    const result = aggregateReturn([
      [true, `0x${w(0xabc)}`],
      [false, "0x"],
    ]);
    expect(decodeMinted(result, 2)).toEqual([true, false]);
  });
});

describe("decodeMinted: only a non-zero address is a minted token", () => {
  const owner = `0x${"0".repeat(24)}${"ab".repeat(20)}`;

  test.each([
    ["an owner address", [true, owner], true],
    ["a successful call with no data", [true, "0x"], false],
    ["a two-word return", [true, `0x${w(1)}${w(2)}`], false],
    ["the zero address", [true, `0x${w(0)}`], false],
    ["a word wider than an address", [true, `0x${"f".repeat(64)}`], false],
  ] as const)("%s", (_, entry, minted) => {
    expect(decodeMinted(aggregateReturn([[...entry]]), 1)).toEqual([minted]);
  });

  test("a wrong entry count throws", () => {
    expect(() => decodeMinted(aggregateReturn([[true, owner]]), 2)).toThrow(
      "aggregate3 returned 1 entries",
    );
  });
});

describe("isSerializationFailure", () => {
  test("reads the code on the error or its cause", () => {
    expect(isSerializationFailure({ code: "40001" })).toBe(true);
    expect(isSerializationFailure(new Error("query failed", { cause: { code: "40001" } }))).toBe(
      true,
    );
    expect(isSerializationFailure({ code: "23505" })).toBe(false);
    expect(isSerializationFailure(null)).toBe(false);
  });
});

describe("settleMismatches", () => {
  const closedOnChain = (id: string) =>
    ({ ...row(id, true), chain: false, direction: "true-in-db" }) as const;
  const openOnChain = (id: string) =>
    ({ ...row(id, false), chain: true, direction: "false-in-db" }) as const;

  test("a token the chain has not minted keeps its open value", () => {
    const settled = settleMismatches(
      [closedOnChain("1"), closedOnChain("2")],
      new Set(["1"]),
      new Set(),
    );
    expect(settled.apply.map((m) => m.id)).toEqual(["1"]);
    expect(settled.notMinted.map((m) => m.id)).toEqual(["2"]);
  });

  test("a row whose latest chain change closed it stays closed", () => {
    const settled = settleMismatches(
      [openOnChain("1"), openOnChain("2")],
      new Set(),
      new Set(["2"]),
    );
    expect(settled.apply.map((m) => m.id)).toEqual(["1"]);
    expect(settled.keptClosed.map((m) => m.id)).toEqual(["2"]);
  });

  test("a closing change does not stop the chain closing a minted token", () => {
    const settled = settleMismatches([closedOnChain("1")], new Set(["1"]), new Set(["1"]));
    expect(settled.apply.map((m) => m.id)).toEqual(["1"]);
  });

  test("an unminted id in the closed set is still not minted", () => {
    const settled = settleMismatches([closedOnChain("1")], new Set(), new Set(["1"]));
    expect(settled.notMinted.map((m) => m.id)).toEqual(["1"]);
  });

  test("an open read of a minted token with a closing change stays closed", () => {
    const settled = settleMismatches([openOnChain("1")], new Set(["1"]), new Set(["1"]));
    expect(settled.keptClosed.map((m) => m.id)).toEqual(["1"]);
  });
});

describe("outcome file", () => {
  const mismatch = { ...row("7", true, null), chain: false, direction: "true-in-db" } as const;

  test("a line holds the value the database had", () => {
    expect(outcomeLine(mismatch, "apply")).toBe("7\t-\ttrue\tfalse\tapply");
  });

  test("only lines a write is still owed for are read again", () => {
    const text = [
      "# block 1 0xabc 2026-12-10T00:00:00.000Z",
      outcomeLine(mismatch, "apply"),
      outcomeLine({ ...mismatch, id: "8" }, "not-minted"),
      outcomeLine({ ...mismatch, id: "9" }, "refused"),
      outcomeLine({ ...mismatch, id: "10" }, "updated"),
      outcomeLine({ ...mismatch, id: "11" }, "held"),
      "12",
      "7",
      "",
    ].join("\n");
    expect(idsToRecheck(text)).toEqual(["7", "9", "12"]);
  });
});
