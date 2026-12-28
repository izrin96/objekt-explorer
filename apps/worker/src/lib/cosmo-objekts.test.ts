import { describe, expect, test } from "bun:test";

import type { SummaryObjekt } from "@repo/cosmo/session-parse";

import { type IndexerObjekt, observationsOf, serialDue, serialEligible } from "./cosmo-objekts";

const ME = "0x1111111111111111111111111111111111111111";
const OTHER = "0x3333333333333333333333333333333333333333";
const POST = "2026-07-01T00:00:00Z";
const PRE = "2026-01-01T00:00:00Z";
const NOW = "2026-11-17T00:00:00.000Z";
const RECEIVED = "2026-08-01T00:00:00.000Z";

const objekt = (tokenId: string, extra: Partial<SummaryObjekt> = {}): SummaryObjekt => ({
  tokenId,
  objektNo: 5,
  collectionId: "Summer26 SeoYeon 101Z",
  transferable: true,
  nonTransferableReason: null,
  usedForGrid: false,
  owner: ME,
  status: "minted",
  variant: "none",
  ...extra,
});

const indexed = (extra: Partial<IndexerObjekt> = {}): IndexerObjekt => ({
  owner: ME,
  mintedAt: POST,
  receivedAt: RECEIVED,
  slug: "summer26-seoyeon-101z",
  onOffline: "offline",
  serial: 5,
  ...extra,
});

const observe = (
  objekts: SummaryObjekt[],
  map: [string, IndexerObjekt][] = [],
  cosmoAddress = ME,
  variantConsented = true,
) => observationsOf(objekts, { cosmoAddress, variantConsented }, new Map(map), 900, NOW);

describe("serialEligible", () => {
  const read = { slug: "summer26-seoyeon-101z", receivedAt: RECEIVED };

  test("null when the indexer lacks the token", () => {
    expect(serialEligible(read, undefined)).toBeNull();
    expect(serialEligible(read, null)).toBeNull();
  });

  test("true for an offline token minted after the cutoff", () => {
    expect(serialEligible(read, indexed())).toBe(true);
  });

  test("false when the indexer files it under another slug", () => {
    expect(serialEligible(read, indexed({ slug: "summer26-seoyeon-102z" }))).toBe(false);
  });

  test("true for an online token minted after the cutoff", () => {
    expect(serialEligible(read, indexed({ onOffline: "online" }))).toBe(true);
  });

  test("false for an online token minted before the cutoff", () => {
    expect(serialEligible(read, indexed({ onOffline: "online", mintedAt: PRE }))).toBe(false);
  });

  test("null for a moved online token", () => {
    const moved = indexed({ onOffline: "online", receivedAt: "2026-11-20T00:00:00.000Z" });
    expect(serialEligible(read, moved)).toBeNull();
  });

  test("true for a pre-assigned online collection", () => {
    const slug = "cream02-jiyeon-315z";
    expect(
      serialEligible({ slug, receivedAt: RECEIVED }, indexed({ slug, onOffline: "online" })),
    ).toBe(true);
  });

  test("false for a mint before the cutoff, accepting a Date", () => {
    expect(serialEligible(read, indexed({ mintedAt: PRE }))).toBe(false);
    expect(serialEligible(read, indexed({ mintedAt: new Date(POST) }))).toBe(true);
  });

  test("null when the read recorded no received_at: never eligible on Cosmo's word alone", () => {
    expect(serialEligible({ ...read, receivedAt: null }, indexed())).toBeNull();
  });

  test("null when the token was received again since the read", () => {
    expect(serialEligible(read, indexed({ receivedAt: "2026-11-20T00:00:00.000Z" }))).toBeNull();
  });

  test("the false rules need no holder check", () => {
    expect(
      serialEligible({ ...read, receivedAt: null }, indexed({ slug: "summer26-seoyeon-102z" })),
    ).toBe(false);
    expect(serialEligible({ ...read, receivedAt: null }, indexed({ mintedAt: PRE }))).toBe(false);
  });

  test("the same instant in another notation matches", () => {
    const other = { ...read, receivedAt: "2026-08-01 09:00:00+09" };
    expect(serialEligible(other, indexed())).toBe(true);
  });
});

describe("serialDue", () => {
  const online = (serial: number) => indexed({ onOffline: "online", serial });

  test("an online read that matches the indexer is settled", () => {
    expect(serialDue(true, 5, online(5))).toBe(false);
  });

  test("an online read that differs is due", () => {
    expect(serialDue(true, 332, online(5))).toBe(true);
  });

  test("an offline read is due whatever the serial", () => {
    expect(serialDue(true, 5, indexed({ serial: 5 }))).toBe(true);
  });

  test("a pre-assigned online collection is due like an offline one", () => {
    expect(serialDue(true, 5, indexed({ slug: "cream02-jiyeon-315z", onOffline: "online" }))).toBe(
      true,
    );
  });

  test("a read not eligible is never due", () => {
    expect(serialDue(false, 9, online(5))).toBe(false);
  });

  test("a read the indexer lacks is due, so it gets judged", () => {
    expect(serialDue(null, 9, undefined)).toBe(true);
  });
});

describe("observationsOf", () => {
  test("keeps an eligible read with every field", () => {
    const { rows, skipped } = observe(
      [objekt("101", { nonTransferableReason: "challenge-reward", usedForGrid: true })],
      [["101", indexed()]],
    );
    expect(skipped).toEqual({ notMinted: 0, otherOwner: 0, holderMismatch: 0, duplicate: 0 });
    expect(rows).toEqual([
      {
        tokenId: "101",
        slug: "summer26-seoyeon-101z",
        objektNo: 5,
        transferable: true,
        nonTransferableReason: "challenge-reward",
        usedForGrid: true,
        variant: "none",
        serialEligible: true,
        serialDue: true,
        chainHeight: 900,
        observedAt: NOW,
        receivedAt: RECEIVED,
      },
    ]);
  });

  test("keeps no variant for an account that did not agree to it", () => {
    const { rows } = observe([objekt("1", { variant: "REPRINT" })], [], ME, false);
    expect(rows.map((row) => row.variant)).toEqual([null]);
    expect(observe([objekt("1", { variant: "REPRINT" })]).rows[0]?.variant).toBe("REPRINT");
  });

  test("skips an entry that is not minted", () => {
    const { rows, skipped } = observe([objekt("1", { status: "pending" })]);
    expect(rows).toEqual([]);
    expect(skipped.notMinted).toBe(1);
  });

  test("skips another owner's entry", () => {
    const { rows, skipped } = observe([objekt("1", { owner: OTHER })]);
    expect(rows).toEqual([]);
    expect(skipped.otherOwner).toBe(1);
  });

  test("skips a token the indexer holds under another owner", () => {
    const { rows, skipped } = observe([objekt("1")], [["1", indexed({ owner: OTHER })]]);
    expect(rows).toEqual([]);
    expect(skipped.holderMismatch).toBe(1);
  });

  test("keeps a token the indexer lacks, unjudged", () => {
    const { rows, skipped } = observe([objekt("1")]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.serialEligible).toBeNull();
    expect(rows[0]?.receivedAt).toBeNull();
    expect(skipped.holderMismatch).toBe(0);
  });

  test("of two entries with one token the later wins", () => {
    const { rows, skipped } = observe([
      objekt("1", { objektNo: 5 }),
      objekt("2"),
      objekt("1", { objektNo: 6 }),
    ]);
    expect(skipped.duplicate).toBe(1);
    expect(rows.map((r) => [r.tokenId, r.objektNo])).toEqual([
      ["2", 5],
      ["1", 6],
    ]);
  });

  test("compares addresses in lower case on both sides", () => {
    const upper = `0x${ME.slice(2).toUpperCase()}`;
    const { rows } = observe([objekt("1")], [["1", indexed({ owner: ME })]], upper);
    expect(rows).toHaveLength(1);
  });

  test("an online collection's post-cutoff read is judged eligible", () => {
    const { rows } = observe([objekt("1")], [["1", indexed({ onOffline: "online" })]]);
    expect(rows[0]?.serialEligible).toBe(true);
  });

  test("a read whose collection differs from the indexer's is not eligible", () => {
    const { rows } = observe([objekt("1")], [["1", indexed({ slug: "other-101z" })]]);
    expect(rows[0]?.serialEligible).toBe(false);
  });

  test("maps a real-shaped collectionId to the indexer's slug", () => {
    const { rows } = observe([objekt("1", { collectionId: "Atom02 YooYeon 301Z" })]);
    expect(rows[0]?.slug).toBe("atom02-yooyeon-301z");
  });
});
