import { describe, expect, test } from "bun:test";

import { Addresses } from "@repo/lib";

import {
  type PoolObjekt,
  type SourceTransfer,
  type TokenInput,
  addToSummary,
  currentSlug,
  dumpsDisagree,
  majorityWallets,
  mapAddress,
  parseMapLine,
  parseObjektLine,
  parseTransferLine,
  planToken,
  transferId,
} from "./polygon-spin-restore";

const addr = (n: number) => `0x${n.toString(16).padStart(40, "0")}`;
const POLYGON = addr(0xa1);
const ABSTRACT = addr(0xb1);
const BASE = addr(0xc1);
const COLLECTION = "0192bc36-1d20-7344-b896-50f2eb1fec9e";

describe("parsing", () => {
  test("an objekt line", () => {
    expect(
      parseObjektLine(
        "162217\t70\t2022-08-08T12:19:05.000Z\t2025-04-03T07:49:56.000Z\tatom01-seoyeon-104z",
      ),
    ).toEqual({
      id: "162217",
      serial: 70,
      mintedAt: "2022-08-08T12:19:05.000Z",
      receivedAt: "2025-04-03T07:49:56.000Z",
      slug: "atom01-seoyeon-104z",
    });
    expect(parseObjektLine("162217\t\\N\t2022-08-08T12:19:05.000Z\tx\tslug")).toBeNull();
  });

  test("a transfer line needs lowercase addresses", () => {
    const line = `162217\t2022-08-08T12:19:05.000Z\t0xabc\t${Addresses.NULL}\t${POLYGON}`;
    expect(parseTransferLine(line)?.to).toBe(POLYGON);
    expect(parseTransferLine(line.replace(POLYGON, POLYGON.toUpperCase()))).toBeNull();
  });

  test("a map line", () => {
    expect(parseMapLine(`${POLYGON}\t${ABSTRACT}`)).toEqual([POLYGON, ABSTRACT]);
    expect(parseMapLine(`${POLYGON}\t`)).toBeNull();
  });
});

describe("majorityWallets", () => {
  test("the wallet most tokens went to wins, a tie goes to the lower address", () => {
    const counts = new Map([
      [
        POLYGON,
        new Map([
          [addr(3), 2],
          [addr(2), 5],
        ]),
      ],
      [
        addr(0xa2),
        new Map([
          [addr(9), 1],
          [addr(8), 1],
        ]),
      ],
    ]);
    expect([...majorityWallets(counts)]).toEqual([
      [POLYGON, addr(2)],
      [addr(0xa2), addr(8)],
    ]);
  });
});

describe("mapAddress", () => {
  const abstractOf = new Map([[POLYGON, ABSTRACT]]);
  const baseOf = new Map([[ABSTRACT, BASE]]);

  test("a wallet that moved twice is its Base wallet", () => {
    expect(mapAddress(POLYGON.toUpperCase().replace("0X", "0x"), abstractOf, baseOf)).toEqual({
      address: BASE,
      step: "base",
    });
  });

  test("a wallet with no Base wallet is its Abstract wallet", () => {
    expect(mapAddress(POLYGON, abstractOf, new Map())).toEqual({
      address: ABSTRACT,
      step: "abstract",
    });
  });

  test("a wallet Cosmo never moved stays the Polygon address", () => {
    expect(mapAddress(addr(0xdd), abstractOf, baseOf)).toEqual({
      address: addr(0xdd),
      step: "polygon",
    });
  });

  test("spin and null are left alone", () => {
    const maps = new Map([
      [Addresses.SPIN, BASE],
      [Addresses.NULL, BASE],
    ]);
    expect(mapAddress(Addresses.SPIN, maps, maps).address).toBe(Addresses.SPIN);
    expect(mapAddress(Addresses.NULL, maps, maps).address).toBe(Addresses.NULL);
  });
});

test("currentSlug renames the möbius collections", () => {
  expect(currentSlug("cream01-möbius-club-318z")).toBe("cream01-mobius-club-318z");
  expect(currentSlug("atom01-seoyeon-104z")).toBe("atom01-seoyeon-104z");
});

const transfer = (timestamp: string, from: string, to: string, hash = "0xh"): SourceTransfer => ({
  tokenId: "162217",
  timestamp,
  hash,
  from,
  to,
});

describe("transferId", () => {
  const early = transfer("2022-08-08T12:19:05.000Z", Addresses.NULL, POLYGON);
  const late = transfer("2025-04-03T07:49:56.000Z", POLYGON, Addresses.SPIN);

  test("is a version 7 uuid that sorts by time", () => {
    expect(transferId(early)).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(transferId(early) < transferId(late)).toBe(true);
    expect(transferId(late) < "019a0000-0000-7000-8000-000000000000").toBe(true);
  });

  test("the same row gets the same id, another row another", () => {
    expect(transferId(early)).toBe(transferId({ ...early }));
    expect(transferId(early)).not.toBe(transferId({ ...early, hash: "0xother" }));
  });
});

describe("dumpsDisagree", () => {
  const summary = () => {
    let s = addToSummary(undefined, 200, POLYGON);
    s = addToSummary(s, 100, POLYGON);
    return addToSummary(s, 300, Addresses.SPIN);
  };

  test("a summary keeps the count, the ends and the last receiver", () => {
    expect(summary()).toEqual({ count: 3, first: 100, last: 300, lastTo: Addresses.SPIN });
  });

  test("equal summaries agree", () => {
    expect(dumpsDisagree(summary(), summary())).toBeNull();
  });

  test("each difference is named", () => {
    expect(dumpsDisagree(summary(), undefined)).toBe("missing in one dump");
    expect(dumpsDisagree(summary(), addToSummary(summary(), 300, Addresses.SPIN))).toBe(
      "transfer count 3 and 4",
    );
    expect(dumpsDisagree(summary(), { ...summary(), lastTo: POLYGON })).toBe("last receiver");
  });
});

describe("planToken", () => {
  const objekt: PoolObjekt = {
    id: "162217",
    serial: 70,
    mintedAt: "2022-08-08T12:19:05.000Z",
    receivedAt: "2025-04-03T07:49:56.000Z",
    slug: "atom01-seoyeon-104z",
  };
  const history = [
    transfer("2025-04-03T07:49:56.000Z", POLYGON, Addresses.SPIN, "0x2"),
    transfer("2022-08-08T12:19:05.000Z", Addresses.NULL, POLYGON, "0x1"),
  ].toSorted((a, b) => a.timestamp.localeCompare(b.timestamp));
  const input = (over: Partial<TokenInput> = {}): TokenInput => ({
    objekt,
    transfers: history,
    disagreement: undefined,
    collectionId: COLLECTION,
    existing: undefined,
    existingTransfers: [],
    ...over,
  });
  const mapSide = (polygon: string) => (polygon === POLYGON ? BASE : polygon);

  test("an unknown token is inserted, held by spin and not transferable", () => {
    const plan = planToken(input(), mapSide);
    if (plan.kind !== "insert") throw new Error(plan.kind);
    expect(plan.objekt).toEqual({
      id: "162217",
      owner: Addresses.SPIN,
      mintedAt: objekt.mintedAt,
      receivedAt: objekt.receivedAt,
      serial: 70,
      transferable: false,
      collectionId: COLLECTION,
    });
    expect(plan.transfers.map((t) => [t.from, t.to, t.hash])).toEqual([
      [Addresses.NULL, BASE, "0x1"],
      [BASE, Addresses.SPIN, "0x2"],
    ]);
    expect(
      plan.transfers.every((t) => t.collectionId === COLLECTION && t.tokenId === "162217"),
    ).toBe(true);
  });

  const won = {
    owner: addr(0xee),
    serial: 70,
    mintedAt: "2026-12-08T19:00:33.000Z",
    collectionId: "0192bc39-5940-7b3c-9466-f966230f21bf",
  };
  const baseRows = [
    { id: "base-mint", from: Addresses.NULL, timestamp: "2026-12-08T19:00:33.000Z" },
    { id: "base-send", from: addr(0xee), timestamp: "2026-12-09T10:00:00.000Z" },
  ];

  test("a won token keeps its row and its Base mint becomes a transfer from spin", () => {
    const plan = planToken(input({ existing: won, existingTransfers: baseRows }), mapSide);
    if (plan.kind !== "join") throw new Error(plan.kind);
    expect(plan.mintedAt).toBe(objekt.mintedAt);
    expect(plan.baseMintId).toBe("base-mint");
    expect(plan.serialDiffers).toBe(false);
    expect(plan.transfers).toHaveLength(2);
    expect(plan.transfers[0]!.collectionId).toBe(won.collectionId);
  });

  test("a won token with another serial is flagged", () => {
    const plan = planToken(
      input({ existing: { ...won, serial: 71 }, existingTransfers: baseRows }),
      mapSide,
    );
    expect(plan.kind === "join" && plan.serialDiffers).toBe(true);
  });

  test("a Base row that is no mint is left alone", () => {
    const plan = planToken(
      input({ existing: won, existingTransfers: [{ ...baseRows[0]!, from: Addresses.SPIN }] }),
      mapSide,
    );
    expect(plan.kind === "join" && plan.baseMintId).toBeNull();
  });

  test("a token that already has its Polygon mint time is done", () => {
    expect(
      planToken(input({ existing: { ...won, mintedAt: "2022-08-08T12:19:05Z" } }), mapSide),
    ).toEqual({ kind: "done" });
  });

  test("a token the dumps disagree on is skipped", () => {
    expect(planToken(input({ disagreement: "last receiver" }), mapSide)).toEqual({
      kind: "skip",
      reason: "dumps disagree: last receiver",
    });
  });

  test("a token with no collection or no transfers is skipped", () => {
    expect(planToken(input({ collectionId: undefined }), mapSide)).toEqual({
      kind: "skip",
      reason: "no collection atom01-seoyeon-104z",
    });
    expect(planToken(input({ transfers: [] }), mapSide)).toEqual({
      kind: "skip",
      reason: "no transfers",
    });
  });
});
