import { describe, expect, test } from "bun:test";

import { V1_CUTOFF_MS } from "@repo/lib/serial";

import { type Anchor, COSMO_ANCHOR_NOTE, mergeAnchors } from "./cosmo-anchors";
import { computeOfflineSerials } from "./serial-math";

const PRE = "2026-01-01T00:00:00Z";
const POST = "2026-07-01T00:00:00Z";
const OBSERVED = "2026-11-17T00:00:00.000Z";

const row = (id: number, serial = 0, mintedAt = POST) => ({ id: String(id), serial, mintedAt });
const confirmed = (tokenId: number | string, objektNo: number) => ({
  tokenId,
  objektNo,
  observedAt: OBSERVED,
});
const manualAt = (tokenId: number, serial: number): Anchor => ({
  tokenId,
  serial,
  note: "reported",
  addedAt: "2026-11-01T00:00:00.000Z",
});

const batches = [
  { start: 1000, end: 1099 },
  { start: 2000, end: 2099 },
];
const rows = [row(1000), row(1010), row(1050), row(1060), row(2000), row(2010), row(2050)];

const merge = (c: ReturnType<typeof confirmed>[], manual: Anchor[] = [], r = rows) =>
  mergeAnchors({ manual, confirmed: c, rows: r, batches });

describe("mergeAnchors", () => {
  test("keeps a confirmed serial of an unpinned batch as an anchor", () => {
    const { anchors, conflicts, refused } = merge([confirmed("1010", 30)]);
    expect(anchors).toEqual([
      { tokenId: 1010, serial: 30, note: COSMO_ANCHOR_NOTE, addedAt: OBSERVED },
    ]);
    expect(conflicts).toEqual([]);
    expect(refused).toEqual([]);
  });

  test("keeps two confirmed serials in one unpinned batch, in token order", () => {
    const { anchors } = merge([confirmed(1060, 61), confirmed(1010, 11)]);
    expect(anchors.map((a) => [a.tokenId, a.serial])).toEqual([
      [1010, 11],
      [1060, 61],
    ]);
  });

  test("keeps a serial the batch's estimate already gives", () => {
    const { anchors, conflicts } = merge([confirmed(1010, 11)]);
    expect(anchors).toHaveLength(1);
    expect(conflicts).toEqual([]);
  });

  test("drops a confirmed serial equal to a manual anchor on the same token", () => {
    const manual = [manualAt(1010, 30)];
    const result = merge([confirmed(1010, 30)], manual);
    expect(result.anchors).toEqual(manual);
    expect(result.conflicts).toEqual([]);
  });

  test("a confirmed serial against another manual serial on the token is a conflict", () => {
    const manual = [manualAt(1010, 30)];
    const result = merge([confirmed(1010, 31)], manual);
    expect(result.anchors).toEqual(manual);
    expect(result.conflicts).toEqual([{ tokenId: 1010, objektNo: 31, pinnedSerial: 30 }]);
  });

  test("a batch pinned by a manual anchor: an agreeing serial joins it and reports nothing", () => {
    const manual = [manualAt(1010, 30)];
    const result = merge([confirmed(1050, 70)], manual);
    expect(result.anchors.map((a) => [a.tokenId, a.serial])).toEqual([
      [1010, 30],
      [1050, 70],
    ]);
    expect(result.shifts).toEqual([]);
    expect(result.conflicts).toEqual([]);
    expect(result.refused).toEqual([]);
  });

  test("a batch pinned by a manual anchor: a disagreeing serial is a conflict", () => {
    const manual = [manualAt(1010, 30)];
    const result = merge([confirmed(1050, 71)], manual);
    expect(result.anchors).toEqual(manual);
    expect(result.conflicts).toEqual([{ tokenId: 1050, objektNo: 71, pinnedSerial: 70 }]);
  });

  test("a batch pinned by a v1 serial: agreeing is dropped, disagreeing is a conflict", () => {
    const v1Rows = [...rows, row(2005, 100, PRE)];
    const agree = merge([confirmed(2050, 145)], [], v1Rows);
    expect(agree.anchors).toEqual([]);
    expect(agree.conflicts).toEqual([]);
    const differ = merge([confirmed(2050, 146)], [], v1Rows);
    expect(differ.anchors).toEqual([]);
    expect(differ.conflicts).toEqual([{ tokenId: 2050, objektNo: 146, pinnedSerial: 145 }]);
  });

  test("a v1 serial keeps confirmed anchors out of its batch only", () => {
    const v1Rows = [...rows, row(1005, 25, PRE)];
    const { anchors } = merge([confirmed(1050, 70), confirmed(2010, 15)], [], v1Rows);
    expect(anchors.map((a) => a.tokenId)).toEqual([2010]);
  });

  test("refuses a serial that would push a neighbour below 1", () => {
    const { anchors, refused } = merge([confirmed(1050, 20)]);
    expect(anchors).toEqual([]);
    expect(refused).toHaveLength(1);
    expect(refused[0]?.tokenId).toBe(1050);
    expect(refused[0]?.reason).toContain("below 1");
  });

  test("refuses a token outside every stored batch", () => {
    const { anchors, refused } = merge([confirmed(5000, 9)], [], [...rows, row(5000)]);
    expect(anchors).toEqual([]);
    expect(refused).toEqual([{ tokenId: 5000, objektNo: 9, reason: "outside every stored batch" }]);
  });

  test("refuses a token missing from the collection's rows", () => {
    const { refused } = merge([confirmed(1070, 9)]);
    expect(refused).toHaveLength(1);
    expect(refused[0]?.reason).toContain("not found");
  });

  test("two confirmed serials of one unpinned batch that disagree: neither is kept, both conflict", () => {
    const { anchors, conflicts, refused } = merge([confirmed(1010, 30), confirmed(1060, 3)]);
    expect(anchors).toEqual([]);
    expect(conflicts).toEqual([
      { tokenId: 1010, objektNo: 30, pinnedSerial: null },
      { tokenId: 1060, objektNo: 3, pinnedSerial: null },
    ]);
    expect(refused).toEqual([]);
  });

  test("a disagreement off by one is still a conflict for the whole batch", () => {
    const { anchors, conflicts } = merge([
      confirmed(1010, 11),
      confirmed(1050, 51),
      confirmed(1060, 62),
    ]);
    expect(anchors).toEqual([]);
    expect(conflicts.map((c) => c.tokenId)).toEqual([1010, 1050, 1060]);
  });

  test("agreement is by token distance, whatever gaps or foreign tokens lie between", () => {
    const sparse = [row(1000), row(1010), row(1060)];
    const { anchors, conflicts } = merge([confirmed(1010, 30), confirmed(1060, 80)], [], sparse);
    expect(anchors.map((a) => [a.tokenId, a.serial])).toEqual([
      [1010, 30],
      [1060, 80],
    ]);
    expect(conflicts).toEqual([]);
  });

  test("a disagreeing batch leaves the other batches' confirmed serials kept", () => {
    const { anchors, conflicts } = merge([
      confirmed(1010, 11),
      confirmed(1060, 70),
      confirmed(2010, 111),
    ]);
    expect(anchors.map((a) => a.tokenId)).toEqual([2010]);
    expect(conflicts.map((c) => c.tokenId)).toEqual([1010, 1060]);
  });

  test("a token missing from the rows takes no part in agreement and is refused", () => {
    const { anchors, conflicts, refused } = merge([confirmed(1010, 11), confirmed(1020, 99)]);
    expect(anchors.map((a) => a.tokenId)).toEqual([1010]);
    expect(conflicts).toEqual([]);
    expect(refused.map((r) => r.tokenId)).toEqual([1020]);
  });

  test("returns every manual anchor unchanged ahead of the kept ones", () => {
    const manual = [manualAt(2010, 40), manualAt(2050, 80)];
    const { anchors } = merge([confirmed(1010, 11)], manual);
    expect(anchors.slice(0, 2)).toEqual(manual);
    expect(anchors[2]).toEqual({
      tokenId: 1010,
      serial: 11,
      note: COSMO_ANCHOR_NOTE,
      addedAt: OBSERVED,
    });
  });

  test("an empty confirmed list returns manual as is", () => {
    const manual = [manualAt(1010, 30)];
    const result = merge([], manual);
    expect(result.anchors).toBe(manual);
    expect(result.conflicts).toEqual([]);
    expect(result.refused).toEqual([]);
  });

  test("uses the confirming read's time and a note that names no account", () => {
    const { anchors } = merge([
      { tokenId: "1010", objektNo: 30, observedAt: "2026-11-10T00:00:00.000Z" },
    ]);
    expect(anchors[0]?.addedAt).toBe("2026-11-10T00:00:00.000Z");
    expect(COSMO_ANCHOR_NOTE).toBe("Cosmo objektNo from a connected account");
  });
});

describe("mergeAnchors beside a manual anchor (Cream02 HaYeon 348A)", () => {
  const slot = [{ start: 29519320, end: 29522719 }];
  const manual = [manualAt(29519351, 38)];
  const tokens = [
    29519351, 29520542, 29520543, 29520544, 29520600, 29521167, 29521168, 29521735, 29521914,
    29522274, 29522536,
  ];
  const slotRows = tokens.map((t) => row(t));
  const reads = [
    confirmed(29521735, 2416),
    confirmed(29521914, 2595),
    confirmed(29522274, 2955),
    confirmed(29522536, 3217),
  ];
  const run = (c: typeof reads, m = manual, r = slotRows) => {
    const merged = mergeAnchors({ manual: m, confirmed: c, rows: r, batches: slot });
    const serials = new Map(
      computeOfflineSerials(r, slot, V1_CUTOFF_MS, merged.anchors).map((s) => [
        Number(s.id),
        s.serial,
      ]),
    );
    return { ...merged, serials };
  };

  test("the manual anchor and every read keep their serials, and the reads are shifts", () => {
    const { serials, conflicts, shifts, refused } = run(reads);
    expect(serials.get(29519351)).toBe(38);
    for (const r of reads) expect(serials.get(Number(r.tokenId))).toBe(r.objektNo);
    expect(conflicts).toEqual([]);
    expect(refused).toEqual([]);
    expect(shifts).toEqual(
      reads.map((r) => ({
        tokenId: Number(r.tokenId),
        objektNo: r.objektNo,
        pinnedSerial: r.objektNo + 6,
      })),
    );
  });

  test("the switch falls halfway between the two anchors", () => {
    const { serials } = run(reads);
    expect(serials.get(29520543)).toBe(1230);
    expect(serials.get(29520544)).toBe(1225);
  });

  test("a closer read at the manual count moves the switch and is no shift", () => {
    const { serials, shifts, conflicts } = run([confirmed(29520600, 1287), ...reads]);
    expect(serials.get(29520544)).toBe(1231);
    expect(serials.get(29521167)).toBe(1854);
    expect(serials.get(29521168)).toBe(1849);
    expect(shifts.map((s) => s.tokenId)).toEqual(reads.map((r) => Number(r.tokenId)));
    expect(conflicts).toEqual([]);
  });

  test("a read between two manual anchors joins both", () => {
    const both = [...manual, manualAt(29522536, 3217)];
    const { anchors, shifts, conflicts } = run([confirmed(29521735, 2416)], both);
    expect(anchors.map((a) => a.tokenId)).toEqual([29519351, 29522536, 29521735]);
    expect(conflicts).toEqual([]);
    expect(shifts).toEqual([]);
  });

  test("one read above the manual count keeps every read of the batch out", () => {
    const { anchors, shifts, conflicts } = run([
      confirmed(29520600, 1288),
      confirmed(29521735, 2416),
    ]);
    expect(anchors).toEqual(manual);
    expect(shifts).toEqual([]);
    expect(conflicts.map((c) => c.tokenId)).toEqual([29520600, 29521735]);
  });

  test("a manual anchor typed 380 for 38 is a drop too large to be real", () => {
    const typo = [manualAt(29519351, 380)];
    const { anchors, shifts, conflicts } = run(reads, typo);
    expect(anchors).toEqual(typo);
    expect(shifts).toEqual([]);
    expect(conflicts).toHaveLength(4);
  });

  test("a single drop of 15 is allowed and 16 is not", () => {
    expect(run([confirmed(29521735, 2407)]).conflicts).toEqual([]);
    expect(run([confirmed(29521735, 2406)]).conflicts).toHaveLength(1);
  });

  test("a drop needs an unminted token between the two anchors", () => {
    const packed = [29519351, 29519352, 29519353].map((t) => row(t));
    expect(run([confirmed(29519353, 39)], manual, packed).conflicts).toHaveLength(1);
    const gap = [29519351, 29519353].map((t) => row(t));
    expect(run([confirmed(29519353, 39)], manual, gap).shifts).toHaveLength(1);
  });

  const near = (c: typeof reads, tokenIds: number[], serial: number) =>
    mergeAnchors({
      manual: [manualAt(1010, serial)],
      confirmed: c,
      rows: tokenIds.map((t) => row(t)),
      batches,
    });

  test("a read joins on a token the manual count leaves without a serial", () => {
    const { anchors, shifts, refused } = near([confirmed(1000, 1)], [1000, 1003, 1010], 5);
    expect(anchors.map((a) => a.tokenId)).toEqual([1010, 1000]);
    expect(shifts).toEqual([{ tokenId: 1000, objektNo: 1, pinnedSerial: null }]);
    expect(refused).toEqual([]);
  });

  test("such a read keeps the others out when it does not fit", () => {
    const { anchors, conflicts, refused } = near(
      [confirmed(1000, 9), confirmed(1050, 44)],
      [1000, 1010, 1050],
      5,
    );
    expect(anchors.map((a) => a.tokenId)).toEqual([1010]);
    expect(conflicts.map((c) => c.tokenId)).toEqual([1050]);
    expect(refused.map((r) => r.tokenId)).toEqual([1000]);
  });

  test("reads that would leave a numbered token below 1 all stay out", () => {
    const { anchors, conflicts } = near(
      [confirmed(1027, 3), confirmed(1050, 16)],
      [1010, 1019, 1027, 1050],
      1,
    );
    expect(anchors.map((a) => a.tokenId)).toEqual([1010]);
    expect(conflicts.map((c) => c.tokenId)).toEqual([1027, 1050]);
  });

  test("a v1 serial in the batch keeps the reads out", () => {
    const withV1 = [...slotRows, row(29519330, 17, PRE)];
    const { anchors, shifts, conflicts } = run([confirmed(29521735, 2421)], manual, withV1);
    expect(anchors).toEqual(manual);
    expect(shifts).toEqual([]);
    expect(conflicts).toEqual([{ tokenId: 29521735, objektNo: 2421, pinnedSerial: 2422 }]);
  });
});
