import { describe, expect, test } from "bun:test";

import { type Anchor, COSMO_ANCHOR_NOTE, type StoredSerial } from "./cosmo-anchors";
import {
  foreignSpansToRead,
  mergeTally,
  tallyDetails,
  tallyWarning,
  withConfirmed,
} from "./merge-tally";
import { anchorGaps, computeOfflineSerials, computeOfflineSerialUpdates } from "./serial-math";

const PRE = "2026-01-01T00:00:00Z";
const POST = "2026-07-01T00:00:00Z";
const OBSERVED = "2026-11-17T00:00:00.000Z";

const row = (id: number, serial = 0, mintedAt = POST) => ({ id: String(id), serial, mintedAt });
const confirmed = (tokenId: number, objektNo: number) => ({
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
  { start: 3000, end: 3099 },
];
const rows = [
  row(1000, 1, PRE),
  row(1050, 51, PRE),
  row(2000, 101),
  row(2010, 111),
  row(3000, 201),
  row(3020, 221),
];
const manual = [manualAt(3000, 205)];

const foreign = new Set<number>();

describe("foreignSpansToRead", () => {
  test("a manual anchor the reads outvote does not hide the drop they show", () => {
    const late = [row(1000, 1, PRE), row(1002), row(1017), row(1020)];
    const reads = [confirmed(1002, 3), confirmed(1020, 20)];
    expect(foreignSpansToRead([manualAt(1020, 21)], reads, late, batches)).toEqual([
      { start: 1001, end: 1019 },
    ]);
  });
});

describe("withConfirmed", () => {
  test("returns the manual array itself when nothing is confirmed (the switch off)", () => {
    for (const none of [undefined, []]) {
      const merge = withConfirmed(manual, none, rows, batches);
      expect(merge.anchors).toBe(manual);
      expect(merge.conflicts).toEqual([]);
      expect(merge.refused).toEqual([]);
    }
  });

  test("with the switch off every serial computation matches the manual anchors alone", () => {
    const { anchors } = withConfirmed(manual, undefined, rows, batches);
    expect(computeOfflineSerialUpdates(rows, batches, { anchors, own: [], foreign })).toEqual(
      computeOfflineSerialUpdates(rows, batches, { anchors: manual, own: [], foreign }),
    );
    expect(computeOfflineSerials(rows, batches, Date.parse(POST), anchors)).toEqual(
      computeOfflineSerials(rows, batches, Date.parse(POST), manual),
    );
    expect(anchorGaps(rows, batches, anchors)).toEqual(anchorGaps(rows, batches, manual));
  });

  test("a confirmed serial pins an unpinned batch like a manual anchor", () => {
    const merge = withConfirmed(manual, [confirmed(2010, 112)], rows, batches);
    expect(merge.anchors).toEqual([
      ...manual,
      { tokenId: 2010, serial: 112, note: COSMO_ANCHOR_NOTE, addedAt: OBSERVED },
    ]);
    const asManual = [...manual, manualAt(2010, 112)];
    expect(
      computeOfflineSerialUpdates(rows, batches, { anchors: merge.anchors, own: [], foreign }),
    ).toEqual(computeOfflineSerialUpdates(rows, batches, { anchors: asManual, own: [], foreign }));
    expect(
      computeOfflineSerialUpdates(rows, batches, { anchors: merge.anchors, own: [], foreign }),
    ).toContainEqual({
      id: "2000",
      newSerial: 102,
    });
  });

  test("a serial above the count of a manual anchor or a v1 serial is left out", () => {
    const merge = withConfirmed(manual, [confirmed(3020, 300), confirmed(1050, 60)], rows, batches);
    expect(merge.anchors).toBe(manual);
    expect(merge.conflicts.map((c) => c.tokenId)).toEqual([1050, 3020]);
  });
});

describe("withConfirmed beside a serial stored for one objekt (Cream02 HaYeon 348A)", () => {
  const range = [{ start: 29519320, end: 29522719 }];
  const own: StoredSerial[] = [{ ...manualAt(29519351, 38), own: true }];
  const minted = [29519320, 29519351, 29519352, 29520541, 29520543, 29521735, 29522536].map((id) =>
    row(id),
  );
  const reads = [confirmed(29521735, 2416), confirmed(29522536, 3217)];
  const run = (read: typeof reads | undefined, stored = own, objekts = minted) => {
    const merge = withConfirmed(stored, read, objekts, range);
    const updates = computeOfflineSerialUpdates(objekts, range, { ...merge, foreign });
    return { ...merge, serials: Object.fromEntries(updates.map((u) => [u.id, u.newSerial])) };
  };
  const plain = {
    29519320: 1,
    29519351: 38,
    29519352: 33,
    29520541: 1222,
    29520543: 1224,
    29521735: 2416,
    29522536: 3217,
  };

  test("only that objekt takes the stored serial, with reads and without", () => {
    for (const read of [reads, [], undefined]) {
      const { serials, conflicts, shifts } = run(read);
      expect(serials).toEqual(plain);
      expect(conflicts).toEqual([]);
      expect(shifts).toEqual([]);
    }
  });

  test("the same serial as a manual anchor numbers its neighbours", () => {
    expect(run(reads, manual.slice(1).concat(manualAt(29519351, 38))).serials[29519352]).toBe(39);
  });

  test("its holder's read moves nothing, and one that differs is a conflict", () => {
    const same = run([confirmed(29519351, 38), ...reads]);
    expect(same.serials).toEqual(plain);
    expect(same.conflicts).toEqual([]);

    const other = run([confirmed(29519351, 32), ...reads]);
    expect(other.serials).toEqual(plain);
    expect(other.conflicts).toEqual([{ tokenId: 29519351, objektNo: 32, pinnedSerial: 38 }]);
  });

  test("it neither anchors the range nor hides a drop between real anchors", () => {
    expect(withConfirmed(own, reads, minted, range).anchors.map((a) => a.tokenId)).toEqual([
      29521735, 29522536,
    ]);
    expect(foreignSpansToRead(own, reads, minted, range)).toEqual([]);
  });

  test("a later mint may repeat the serial", () => {
    const { serials } = run(reads, own, [...minted, row(29519357)]);
    expect([serials[29519351], serials[29519357]]).toEqual([38, 38]);
  });
});

describe("mergeTally", () => {
  const conflict = { tokenId: 3020, objektNo: 300, pinnedSerial: 225 };
  const refusal = { tokenId: 9000, objektNo: 5, reason: "outside every stored batch" };

  test("an empty run warns nothing", () => {
    const tally = mergeTally();
    tally.record("a", { conflicts: [], refused: [] });
    expect(tallyWarning(tally)).toBeNull();
    expect(tallyDetails(tally)).toEqual([]);
  });

  test("a later merge of one collection replaces the earlier", () => {
    const tally = mergeTally();
    tally.record("a", { conflicts: [], refused: [refusal] });
    tally.record("a", { conflicts: [conflict], refused: [] });
    tally.record("b", { conflicts: [], refused: [refusal] });
    tally.record("b", { conflicts: [], refused: [] });
    expect(tally.conflicts()).toEqual([conflict]);
    expect(tally.refused()).toEqual([]);
    expect(tallyWarning(tally)).toBe(
      "confirmed serials: 1 disagree with a manual anchor, v1 serial or another confirmed serial of their batch (tokens 3020)",
    );
  });

  test("a shift is reported apart from conflicts, until a clean merge clears it", () => {
    const tally = mergeTally();
    const shift = { tokenId: 29521735, objektNo: 2416, pinnedSerial: 2422 };
    tally.record("a", { conflicts: [], refused: [], shifts: [shift] });
    expect(tally.conflicts()).toEqual([]);
    expect(tallyWarning(tally)).toBe(
      "confirmed serials: 1 used at another serial than the v1 serials and manual anchors of their batch give (tokens 29521735)",
    );
    expect(tallyDetails(tally)).toEqual([
      "confirmed serial 2416 of 29521735 used: the v1 serials and manual anchors of its batch alone give 2422",
    ]);
    tally.record("a", { conflicts: [], refused: [], shifts: [] });
    expect(tallyWarning(tally)).toBeNull();
  });

  test("a shift counts as written only for a collection the run wrote", () => {
    const tally = mergeTally();
    const shift = { tokenId: 29521735, objektNo: 2416, pinnedSerial: 2422 };
    tally.record("a", { conflicts: [], refused: [], shifts: [shift] });
    expect(tally.writtenShifts()).toEqual([]);
    expect(tallyWarning(tally, tally.writtenShifts())).toBeNull();
    expect(tallyDetails(tally)).toHaveLength(1);
    tally.wrote("a");
    expect(tally.writtenShifts()).toEqual([shift]);
  });

  test("a manual anchor set aside is named, alone and beside a conflict", () => {
    const tally = mergeTally();
    const setAside = [{ tokenId: 29519351, serial: 380, instead: 32 }];
    tally.record("a", { conflicts: [], refused: [], setAside });
    const line =
      "1 manual anchor(s) set aside for the confirmed serials of their batch (token 29519351: 380, now 32)";
    expect(tallyWarning(tally)).toBe(`confirmed serials: ${line}`);
    expect(tallyDetails(tally)).toEqual([
      "manual anchor 380 of 29519351 set aside: the confirmed serials give 32",
    ]);
    tally.record("b", { conflicts: [conflict], refused: [] });
    expect(tallyWarning(tally)).toEndWith(`(tokens 3020); ${line}`);
  });

  test("counts both kinds and lists conflicting tokens in order, capped", () => {
    const tally = mergeTally();
    tally.record("a", {
      conflicts: Array.from({ length: 22 }, (_, i) => ({ ...conflict, tokenId: 100 - i })),
      refused: [refusal],
    });
    const line = tallyWarning(tally)!;
    expect(line).toStartWith(
      "confirmed serials: 22 disagree with a manual anchor, v1 serial or another confirmed serial of their batch",
    );
    expect(line).toContain("(tokens 79, 80,");
    expect(line).toContain("98 +2 more); 1 refused");
    expect(tallyDetails(tally)).toHaveLength(23);
  });
});
