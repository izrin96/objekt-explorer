import { describe, expect, test } from "bun:test";

import {
  findWrongSerials,
  KNOWN_REPEATS,
  type SerialCheckInput,
  type WrongSerials,
  wrongSerialsReport,
} from "./serial-check";

const NOW = Date.parse("2026-12-24T20:24:00Z");
const V1 = "2022-08-10T00:00:00Z";
const NEW = "2026-12-22T00:00:00Z";
const BOTH = { anchors: true, onlineAnchors: true };
const NONE: Omit<WrongSerials, "comparedReads"> = {
  unnumbered: [],
  contradicted: [],
  repeated: [],
};
const TRIED = { due: false, checkedAt: NEW, observedAt: NEW };

const check = (shown: Partial<SerialCheckInput>, modes = BOTH) =>
  findWrongSerials(
    {
      zeros: [],
      confirmedReads: [],
      shownOfReads: new Map(),
      repeatHolders: [],
      anchors: [],
      ...shown,
    },
    modes,
    NOW,
  );

describe("objekts at #0", () => {
  const zero = (mintedAt: string) => ({ tokenId: "7", slug: "cream02-soomin-117z", mintedAt });

  test("one minted two days ago is found", () => {
    expect(check({ zeros: [zero(NEW)] }).unnumbered).toEqual([
      { tokenId: "7", slug: "cream02-soomin-117z" },
    ]);
  });

  test("one minted 10 minutes ago is not", () => {
    expect(check({ zeros: [zero("2026-12-24T20:14:00Z")] })).toMatchObject(NONE);
  });

  test("a real #0 from before the cutoff is not; one minted at the cutoff is", () => {
    expect(check({ zeros: [zero(V1), zero("2026-06-04T08:07:01Z")] })).toMatchObject(NONE);
    expect(check({ zeros: [zero("2026-06-04T08:07:02Z")] }).unnumbered).toHaveLength(1);
  });

  test("reads the timestamp format Postgres returns", () => {
    expect(check({ zeros: [zero("2026-12-22 00:00:00+00")] }).unnumbered).toHaveLength(1);
  });
});

describe("Cosmo reads", () => {
  const slug = "atom02-heejin-101z";
  const read = { tokenId: "27735402", slug, objektNo: 1990, ...TRIED };
  const shown = (serial: number, onOffline: "online" | "offline" = "online") =>
    new Map([[read.tokenId, { serial, onOffline }]]);

  test("one that disagrees is found; one that agrees is not", () => {
    expect(check({ confirmedReads: [read], shownOfReads: shown(1663) }).contradicted).toEqual([
      { tokenId: read.tokenId, slug, serial: 1663, objektNo: 1990 },
    ]);
    expect(check({ confirmedReads: [read], shownOfReads: shown(1990) })).toMatchObject(NONE);
  });

  test("one never tried is left out for an hour after it was last seen, then found", () => {
    const untried = (observedAt: string) =>
      check({
        confirmedReads: [{ ...read, due: true, checkedAt: null, observedAt }],
        shownOfReads: shown(1663),
      });
    expect(untried("2026-12-24T20:00:00Z")).toMatchObject({ ...NONE, comparedReads: 0 });
    expect(untried("2026-12-24T19:00:00Z").contradicted).toHaveLength(1);
  });

  test("a refused one that was tried is found, however fresh", () => {
    const refused = { ...read, due: true, observedAt: "2026-12-24T20:20:00Z" };
    expect(
      check({ confirmedReads: [refused], shownOfReads: shown(1663) }).contradicted,
    ).toHaveLength(1);
  });

  test("an objekt still at #0 is not also a disagreement", () => {
    expect(check({ confirmedReads: [read], shownOfReads: shown(0) })).toMatchObject(NONE);
  });

  test("a manual anchor on the token outranks it, unless the token shows neither", () => {
    const anchors = [{ tokenId: 27735402, serial: 38 }];
    expect(check({ confirmedReads: [read], shownOfReads: shown(38), anchors })).toMatchObject(NONE);
    expect(
      check({ confirmedReads: [read], shownOfReads: shown(37), anchors }).contradicted,
    ).toHaveLength(1);
  });

  test("only the enabled kinds are compared; a pre-assigned collection counts as physical", () => {
    const physicalOnly = { anchors: true, onlineAnchors: false };
    const found = (s: string, kind: "online" | "offline", modes: typeof BOTH) =>
      check({ confirmedReads: [{ ...read, slug: s }], shownOfReads: shown(1663, kind) }, modes)
        .contradicted.length;
    expect(found(slug, "online", physicalOnly)).toBe(0);
    expect(found("cream02-hayeon-348a", "offline", physicalOnly)).toBe(1);
    expect(found("cream02-jiyeon-315z", "online", physicalOnly)).toBe(1);
    expect(found("cream02-jiyeon-315z", "online", { anchors: false, onlineAnchors: true })).toBe(0);
  });

  test("a token the indexer does not hold is not", () => {
    expect(check({ confirmedReads: [read] })).toMatchObject(NONE);
  });
});

describe("repeats", () => {
  const slug = "cream02-yubin-375z";
  const holder = (tokenId: string, serial = 68, mintedAt = NEW, s = slug) => ({
    tokenId,
    slug: s,
    serial,
    mintedAt,
  });
  const confirms = (tokenId: string, objektNo = 68) => ({
    tokenId,
    slug,
    objektNo,
    ...TRIED,
  });

  test("the count repeats a confirmed serial", () => {
    const holders = [holder("1"), holder("2")];
    expect(check({ repeatHolders: holders, confirmedReads: [confirms("1")] }).repeated).toEqual([
      { slug, serial: 68, tokenIds: ["1", "2"] },
    ]);
  });

  test("one Cosmo made before the cutoff is not", () => {
    expect(check({ repeatHolders: [holder("1", 1, V1), holder("2", 1, V1)] })).toMatchObject(NONE);
  });

  test("one where a read or a manual anchor gives each holder its serial is not", () => {
    const holders = [holder("1"), holder("2"), holder("3", 68, V1)];
    const reads = [confirms("1")];
    expect(
      check({
        repeatHolders: holders,
        confirmedReads: reads,
        anchors: [{ tokenId: 2, serial: 68 }],
      }),
    ).toMatchObject(NONE);
    expect(
      check({ repeatHolders: holders, confirmedReads: [...reads, confirms("2", 70)] }).repeated,
    ).toHaveLength(1);
  });

  test("one where Cosmo confirms both holders is not", () => {
    const holders = [holder("1"), holder("2")];
    expect(
      check({ repeatHolders: holders, confirmedReads: [confirms("1"), confirms("2")] }),
    ).toMatchObject(NONE);
  });

  test("an objekt that holds its serial alone repeats the count by design", () => {
    const anchors = [{ tokenId: 1, serial: 68, own: true as const }];
    const pair = [holder("1"), holder("2")];
    expect(check({ repeatHolders: pair, anchors })).toMatchObject(NONE);
    expect(check({ repeatHolders: [...pair, holder("3")], anchors }).repeated).toEqual([
      { slug, serial: 68, tokenIds: ["2", "3"] },
    ]);
  });

  test("the same serial in two collections is no repeat", () => {
    const holders = [holder("1"), holder("2", 68, NEW, "cream02-yubin-376z")];
    expect(check({ repeatHolders: holders })).toMatchObject(NONE);
  });

  test("a known repeat is left out, and a new one beside it is found", () => {
    const { slug: s, serial } = KNOWN_REPEATS[0]!;
    const known = [holder("95109", serial, V1, s), holder("95111", serial, NEW, s)];
    expect(check({ repeatHolders: known })).toMatchObject(NONE);
    const fresh = [holder("95200", 4000, V1, s), holder("95201", 4000, NEW, s)];
    expect(check({ repeatHolders: [...known, ...fresh] }).repeated).toEqual([
      { slug: s, serial: 4000, tokenIds: ["95200", "95201"] },
    ]);
  });
});

describe("wrongSerialsReport", () => {
  test("nothing found is no report", () => {
    expect(wrongSerialsReport({ comparedReads: 0, ...NONE })).toBeNull();
  });

  test("gives every kind found its count and at most five examples", () => {
    const report = wrongSerialsReport({
      comparedReads: 8,
      unnumbered: Array.from({ length: 7 }, (_, i) => ({ tokenId: `${i}`, slug: "a" })),
      contradicted: Array.from({ length: 6 }, () => ({
        tokenId: "50",
        slug: "b",
        serial: 1663,
        objektNo: 1990,
      })),
      repeated: [{ slug: "c", serial: 68, tokenIds: ["60", "61"] }],
    });
    expect(report).toBe(
      "wrong serials: 7 objekt(s) still at #0 (a token 0, a token 1, a token 2, a token 3, a token 4, +2 more); " +
        `6 Cosmo read(s) disagree (${"b token 50: shown #1663, Cosmo #1990, ".repeat(5)}+1 more); ` +
        "1 calculated repeat(s) (c #68: tokens 60 61)",
    );
  });
});
