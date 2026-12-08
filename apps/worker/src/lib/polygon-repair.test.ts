import { describe, expect, test } from "bun:test";

import {
  type BlankSide,
  type ChangedPerson,
  parseBlankSides,
  parseChangedPersons,
  planBlankSides,
  planChangedPersons,
  rowKey,
} from "./polygon-repair";

const a = (n: number) => `0x${String(n).padStart(40, "0")}`;
const h = (n: number) => `0x${String(n).padStart(64, "0")}`;
const TIME = "2023-05-01T10:00:00.000000Z";

const side = (fields: Partial<BlankSide> = {}): BlankSide => ({
  objektId: "100",
  timestamp: TIME,
  hash: h(1),
  side: "from",
  address: a(7),
  ...fields,
});

describe("parseBlankSides", () => {
  test("reads lines, lowercases the address and reports bad lines", () => {
    const text = [
      "# objekt_id\ttimestamp\thash\tside\taddress",
      `100\t${TIME}\t${h(1)}\tfrom\t${a(7).toUpperCase().replace("0X", "0x")}`,
      `100\t${TIME}\t${h(1)}\tsideways\t${a(7)}`,
      `100\t2023-05-01 10:00:00\t${h(1)}\tto\t${a(7)}`,
      "",
    ].join("\n");
    const { sides, bad } = parseBlankSides(text);
    expect(sides).toEqual([side()]);
    expect(bad).toEqual([3, 4]);
  });
});

describe("parseChangedPersons", () => {
  test("reads a token line", () => {
    const { tokens, bad } = parseChangedPersons(
      `513783\t${a(1)}\t${a(11)}\t${a(12)}\t2025-04-18T03:00:00Z\t${h(9)}\n513784\tnope\n`,
    );
    expect(tokens).toEqual([
      {
        tokenId: "513783",
        polygonOwner: a(1),
        wallet: a(11),
        receiver: a(12),
        timestamp: "2025-04-18T03:00:00Z",
        hash: h(9),
      },
    ]);
    expect(bad).toEqual([2]);
  });
});

describe("planBlankSides", () => {
  const row = (from: string, to: string) => ({ id: "r1", from, to });

  test("fills a blank side with the Polygon address", () => {
    // spec: a 2023 transfer stored with an empty sender because P had no Abstract wallet
    const plan = planBlankSides([side()], new Map([[rowKey(side()), [row("", a(8))]]]));
    expect(plan.updates).toEqual([{ id: "r1", side: "from", address: a(7) }]);
  });

  test("a side already filled is left alone, so a second run plans nothing", () => {
    const plan = planBlankSides([side()], new Map([[rowKey(side()), [row(a(7), a(8))]]]));
    expect(plan.updates).toEqual([]);
    expect(plan.alreadyFilled).toBe(1);
  });

  test("a side holding another address is reported, not written", () => {
    const plan = planBlankSides([side()], new Map([[rowKey(side()), [row(a(9), a(8))]]]));
    expect(plan.updates).toEqual([]);
    expect(plan.otherAddress).toEqual([{ side: side(), value: a(9) }]);
  });

  test("both sides of one row are planned on their own", () => {
    const to = side({ side: "to", address: a(8) });
    const plan = planBlankSides([side(), to], new Map([[rowKey(side()), [row("", "")]]]));
    expect(plan.updates).toEqual([
      { id: "r1", side: "from", address: a(7) },
      { id: "r1", side: "to", address: a(8) },
    ]);
  });

  test("no row or two rows are reported", () => {
    const other = side({ objektId: "101" });
    const plan = planBlankSides(
      [side(), other],
      new Map([[rowKey(side()), [row("", a(8)), { id: "r2", from: "", to: a(8) }]]]),
    );
    expect(plan.ambiguous).toEqual([side()]);
    expect(plan.notFound).toEqual([other]);
  });
});

describe("planChangedPersons", () => {
  const token = (fields: Partial<ChangedPerson> = {}): ChangedPerson => ({
    tokenId: "513783",
    polygonOwner: a(1),
    wallet: a(11),
    receiver: a(12),
    timestamp: "2025-04-18T03:00:00Z",
    hash: h(9),
    ...fields,
  });

  test("inserts one transfer from the owner's wallet to the receiver", () => {
    const plan = planChangedPersons(
      [token()],
      new Map([["513783", { collectionId: "c1", hashExists: false }]]),
    );
    expect(plan.inserts).toEqual([{ ...token(), collectionId: "c1" }]);
  });

  test("a token that already has a transfer with that hash is skipped", () => {
    const plan = planChangedPersons(
      [token()],
      new Map([["513783", { collectionId: "c1", hashExists: true }]]),
    );
    expect(plan.inserts).toEqual([]);
    expect(plan.hashExists).toBe(1);
  });

  test("a missing objekt, the owner's own wallet and a repeated token are reported", () => {
    const plan = planChangedPersons(
      [token(), token({ tokenId: "2", receiver: a(11) }), token({ tokenId: "3" })],
      new Map([["3", { collectionId: "c1", hashExists: false }]]),
    );
    expect(plan.missingObjekt).toEqual(["513783"]);
    expect(plan.sameWallet).toEqual(["2"]);
    expect(plan.inserts.map((i) => i.tokenId)).toEqual(["3"]);
    expect(planChangedPersons([token(), token()], new Map()).duplicate).toEqual(["513783"]);
  });
});
