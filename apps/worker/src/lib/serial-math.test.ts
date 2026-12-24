import { describe, expect, test } from "bun:test";

import {
  anchorGapHoles,
  anchorGaps,
  checkManualAnchor,
  checkStoredSerial,
  claimGapBlocks,
  closeAnchorGaps,
  computeOfflineSerials,
  computeOfflineSerialUpdates,
  computeOnlineSerials,
  discoveryBoundaries,
  foreignSpans,
  gapSeparators,
  holdoutExact,
  shiftedSerials,
  mayHoldReservedBlocks,
  planRediscovery,
  probeWindow,
  snapBatchLengths,
  tokenIdSpans,
  V1_CUTOFF_MS,
} from "./serial-math";

const PRE = "2026-01-01T00:00:00Z";
const POST = "2026-07-01T00:00:00Z";

const objekt = (id: number | string, serial: number, mintedAt = POST) => ({
  id: String(id),
  serial,
  mintedAt,
});

const unanchored = { anchors: [], own: [], foreign: new Set<number>() };

describe("computeOnlineSerials", () => {
  test("numbers post-cutoff objekts by tokenId order", () => {
    const rows = [objekt(1, 0), objekt(2, 0), objekt(3, 0)];
    expect(computeOnlineSerials(rows, V1_CUTOFF_MS, []).updates).toEqual([
      { id: "1", newSerial: 1 },
      { id: "2", newSerial: 2 },
      { id: "3", newSerial: 3 },
    ]);
  });

  test("never changes a pre-cutoff serial, even out of tokenId order", () => {
    const rows = [objekt(1, 5, PRE), objekt(2, 3, PRE), objekt(3, 0)];
    expect(computeOnlineSerials(rows, V1_CUTOFF_MS, []).updates).toEqual([
      { id: "3", newSerial: 6 },
    ]);
  });

  test("continues above the highest pre-cutoff serial of a sparse collection", () => {
    const rows = [objekt(1, 1, PRE), objekt(2, 40, PRE), objekt(3, 0), objekt(4, 0)];
    expect(computeOnlineSerials(rows, V1_CUTOFF_MS, []).updates).toEqual([
      { id: "3", newSerial: 41 },
      { id: "4", newSerial: 42 },
    ]);
  });

  test("heals a late-indexed objekt into tokenId order", () => {
    const rows = [objekt(1, 1), objekt(2, 3), objekt(3, 2)];
    expect(computeOnlineSerials(rows, V1_CUTOFF_MS, []).updates).toEqual([
      { id: "2", newSerial: 2 },
      { id: "3", newSerial: 3 },
    ]);
  });

  test("gives serial 1 to a first token indexed after the ones behind it were numbered", () => {
    const rows = [objekt(1, 0), objekt(2, 1), objekt(3, 2), objekt(4, 4)];
    expect(computeOnlineSerials(rows, V1_CUTOFF_MS, [{ tokenId: "4", serial: 4 }]).updates).toEqual(
      [
        { id: "1", newSerial: 1 },
        { id: "2", newSerial: 2 },
        { id: "3", newSerial: 3 },
      ],
    );
  });

  test("reports nothing when every serial is already right", () => {
    const rows = [objekt(1, 1, PRE), objekt(2, 2), objekt(3, 3)];
    expect(computeOnlineSerials(rows, V1_CUTOFF_MS, []).updates).toEqual([]);
  });

  test("an anchor ahead of mint order moves it and every later token", () => {
    const rows = [objekt(1, 1, PRE), objekt(2, 2), objekt(3, 3), objekt(4, 4)];
    expect(
      computeOnlineSerials(rows, V1_CUTOFF_MS, [{ tokenId: "3", serial: 330 }]).updates,
    ).toEqual([
      { id: "3", newSerial: 330 },
      { id: "4", newSerial: 331 },
    ]);
  });

  test("two anchors with different shifts each set the tokens after them", () => {
    const rows = [objekt(10, 0), objekt(11, 0), objekt(12, 0), objekt(13, 0)];
    const anchors = [
      { tokenId: "10", serial: 120 },
      { tokenId: "12", serial: 230 },
    ];
    expect(computeOnlineSerials(rows, V1_CUTOFF_MS, anchors).updates).toEqual([
      { id: "10", newSerial: 120 },
      { id: "11", newSerial: 121 },
      { id: "12", newSerial: 230 },
      { id: "13", newSerial: 231 },
    ]);
  });

  test("a later anchor at or below the running count repeats a serial", () => {
    const rows = [100, 101, 102, 103, 104, 105].map((id) => objekt(id, 0));
    const anchors = [
      { tokenId: "100", serial: 120 },
      { tokenId: "105", serial: 124 },
    ];
    const serials = computeOnlineSerials(rows, V1_CUTOFF_MS, anchors).updates.map(
      (u) => u.newSerial,
    );
    expect(serials).toEqual([120, 121, 122, 123, 124, 124]);
  });

  test("tokens before the first anchor keep mint order", () => {
    const rows = [objekt(1, 1), objekt(2, 2), objekt(3, 3)];
    expect(computeOnlineSerials(rows, V1_CUTOFF_MS, [{ tokenId: "3", serial: 9 }]).updates).toEqual(
      [{ id: "3", newSerial: 9 }],
    );
  });

  test("an anchor that matches mint order moves nothing", () => {
    const rows = [objekt(1, 1), objekt(2, 2)];
    expect(computeOnlineSerials(rows, V1_CUTOFF_MS, [{ tokenId: "2", serial: 2 }]).updates).toEqual(
      [],
    );
  });

  test("anchors leave pre-cutoff serials alone, an original serial 0 included", () => {
    const rows = [objekt(1, 0, PRE), objekt(2, 7, PRE), objekt(3, 0), objekt(4, 0)];
    expect(
      computeOnlineSerials(rows, V1_CUTOFF_MS, [{ tokenId: "4", serial: 50 }]).updates,
    ).toEqual([
      { id: "3", newSerial: 8 },
      { id: "4", newSerial: 50 },
    ]);
  });
});

describe("computeOfflineSerials", () => {
  test("lets unminted tokens inside a batch consume a serial", () => {
    const rows = [objekt(100, 0), objekt(103, 0)];
    expect(computeOfflineSerials(rows, [{ start: 100, end: 110 }], V1_CUTOFF_MS, [])).toEqual([
      { id: "100", serial: 1 },
      { id: "103", serial: 4 },
    ]);
  });

  test("chains an anchorless batch on from the end of the previous one", () => {
    const batches = [
      { start: 100, end: 199 },
      { start: 300, end: 399 },
    ];
    const rows = [objekt(150, 0), objekt(300, 0), objekt(310, 0)];
    expect(computeOfflineSerials(rows, batches, V1_CUTOFF_MS, [])).toEqual([
      { id: "150", serial: 51 },
      { id: "300", serial: 101 },
      { id: "310", serial: 111 },
    ]);
  });

  test("pins a batch to its v1 anchor when discovery misplaced its start", () => {
    const rows = [objekt(105, 6, PRE), objekt(110, 0)];
    expect(computeOfflineSerials(rows, [{ start: 98, end: 120 }], V1_CUTOFF_MS, [])).toEqual([
      { id: "105", serial: 6 },
      { id: "110", serial: 11 },
    ]);
  });

  test("numbers from the nearest anchor inside a batch", () => {
    const rows = [objekt(100, 1, PRE), objekt(200, 106, PRE), objekt(190, 0), objekt(110, 0)];
    const serials = computeOfflineSerials(rows, [{ start: 100, end: 250 }], V1_CUTOFF_MS, []);
    expect(serials).toContainEqual({ id: "190", serial: 96 });
    expect(serials).toContainEqual({ id: "110", serial: 11 });
  });

  test("leaves out tokens outside every batch and serials that would not be positive", () => {
    const rows = [objekt(50, 0), objekt(100, 3, PRE), objekt(101, 0), objekt(97, 0)];
    const serials = computeOfflineSerials(rows, [{ start: 97, end: 120 }], V1_CUTOFF_MS, []);
    expect(serials.map((s) => s.id)).toEqual(["100", "101"]);
  });
});

describe("computeOfflineSerials with manual anchors", () => {
  const batch = { start: 29519229, end: 29519600 };
  const serialsOf = (
    rows: ReturnType<typeof objekt>[],
    batches: (typeof batch)[],
    m = anchorList,
  ) => new Map(computeOfflineSerials(rows, batches, V1_CUTOFF_MS, m).map((c) => [c.id, c.serial]));
  const anchorList = [{ tokenId: 29519351, serial: 38 }];

  test("one report renumbers the whole batch", () => {
    const rows = [objekt(29519329, 0), objekt(29519351, 0), objekt(29519360, 0)];
    const serials = serialsOf(rows, [batch]);
    expect(serials.get("29519351")).toBe(38);
    expect(serials.get("29519329")).toBe(16);
    expect(serials.get("29519360")).toBe(47);
  });

  test("a later anchorless batch chains from the anchored one", () => {
    const batches = [
      { start: 100, end: 199 },
      { start: 300, end: 399 },
    ];
    const rows = [objekt(150, 0), objekt(300, 0)];
    const serials = serialsOf(rows, batches, [{ tokenId: 150, serial: 80 }]);
    expect(serials.get("150")).toBe(80);
    expect(serials.get("300")).toBe(130);
  });

  test("a later anchorless batch continues from the last anchor when the count drops", () => {
    const batches = [
      { start: 29519320, end: 29522719 },
      { start: 29530000, end: 29530099 },
    ];
    const rows = [objekt(29519351, 0), objekt(29521735, 0), objekt(29530000, 0)];
    const serials = serialsOf(rows, batches, [
      { tokenId: 29519351, serial: 38 },
      { tokenId: 29521735, serial: 2416 },
    ]);
    expect(serials.get("29530000")).toBe(3401);
  });

  test("an earlier batch is unaffected", () => {
    const batches = [
      { start: 100, end: 199 },
      { start: 300, end: 399 },
    ];
    const rows = [objekt(150, 0), objekt(350, 0)];
    const without = serialsOf(rows, batches, []);
    const withAnchor = serialsOf(rows, batches, [{ tokenId: 350, serial: 20 }]);
    expect(withAnchor.get("150")).toBe(without.get("150"));
    expect(withAnchor.get("350")).toBe(20);
  });

  test("each objekt takes the nearer of a v1 and a manual anchor", () => {
    const rows = [objekt(100, 1, PRE), objekt(120, 0), objekt(190, 0), objekt(200, 0)];
    const serials = serialsOf(rows, [{ start: 100, end: 250 }], [{ tokenId: 200, serial: 111 }]);
    expect(serials.get("120")).toBe(21);
    expect(serials.get("190")).toBe(101);
  });

  test("a v1 serial wins over a manual anchor on the same token", () => {
    const rows = [objekt(100, 5, PRE), objekt(110, 0)];
    const serials = serialsOf(rows, [{ start: 100, end: 120 }], [{ tokenId: 100, serial: 50 }]);
    expect(serials.get("100")).toBe(5);
    expect(serials.get("110")).toBe(15);
  });

  test("ignores an anchor outside every batch", () => {
    const rows = [objekt(100, 0)];
    expect(
      serialsOf(rows, [{ start: 100, end: 120 }], [{ tokenId: 500, serial: 9 }]).get("100"),
    ).toBe(1);
  });

  test("never rewrites a pre-cutoff serial through computeOfflineSerialUpdates", () => {
    const rows = [objekt(100, 5, PRE), objekt(101, 0)];
    expect(
      computeOfflineSerialUpdates(rows, [{ start: 100, end: 120 }], {
        anchors: [{ tokenId: 100, serial: 50 }],
        own: [],
        foreign: new Set(),
      }),
    ).toEqual([{ id: "101", newSerial: 6 }]);
  });
});

describe("computeOfflineSerials where the count drops between two anchors", () => {
  const PRE = "2026-01-01T00:00:00Z";
  const POST = "2026-07-01T00:00:00Z";
  const at = (id: number, serial = 0) => ({
    id: String(id),
    serial,
    mintedAt: serial > 0 ? PRE : POST,
  });
  const number = (
    rows: ReturnType<typeof at>[],
    batch: { start: number; end: number },
    anchors: { tokenId: number; serial: number }[] = [],
    foreign: number[] = [],
  ) =>
    new Map(
      computeOfflineSerials(rows, [batch], V1_CUTOFF_MS, anchors, new Set(foreign)).map(
        (s) => [Number(s.id), s.serial] as const,
      ),
    );
  const batch = { start: 1000, end: 1199 };

  test("the drop falls in the only place it can", () => {
    const rows = Array.from({ length: 91 }, (_, i) => 1010 + i)
      .filter((t) => t < 1061 || t > 1066)
      .map((t) => at(t));
    const serials = number(rows, batch, [
      { tokenId: 1010, serial: 11 },
      { tokenId: 1100, serial: 95 },
    ]);
    expect(serials.get(1060)).toBe(61);
    expect(serials.get(1067)).toBe(62);
    expect(new Set(serials.values()).size).toBe(rows.length);
  });

  test("on a tie the lower token takes no serial", () => {
    const serials = number([at(1000), at(1002), at(1004)], batch, [
      { tokenId: 1000, serial: 1 },
      { tokenId: 1004, serial: 4 },
    ]);
    expect(serials.get(1002)).toBe(2);
  });

  test("another collection's token takes no serial before a nearer unminted one", () => {
    const nien = number(
      [at(8528390, 21398), at(8528392), at(8528394, 21401)],
      { start: 8528001, end: 8529000 },
      [],
      [8528393],
    );
    expect(nien.get(8528392)).toBe(21400);

    const lynn = number(
      [at(8858273, 497), at(8858275), at(8858276), at(8858278, 501)],
      { start: 8857777, end: 8859000 },
      [],
      [8858277],
    );
    expect(lynn.get(8858275)).toBe(499);
    expect(lynn.get(8858276)).toBe(500);
  });

  test("the updates every write uses skip another collection's token", () => {
    const rows = [at(8858273, 497), at(8858275), at(8858276), at(8858278, 501)];
    const numbering = { anchors: [], own: [], foreign: new Set([8858277]) };
    expect(
      computeOfflineSerialUpdates(rows, [{ start: 8857777, end: 8859000 }], numbering),
    ).toEqual([
      { id: "8858275", newSerial: 499 },
      { id: "8858276", newSerial: 500 },
    ]);
  });

  test("another collection's token near halfway is skipped once, not twice", () => {
    const rows = [at(1000, 1), at(1003), at(1004), at(1006), at(1010, 9)];
    expect(number(rows, batch, [], [1005]).get(1006)).toBe(6);
  });

  test("unminted tokens take the rest of a drop the other collections do not explain", () => {
    const rows = [at(1000, 1), at(1007), at(1010, 9)];
    expect(number(rows, batch, [], [1009]).get(1007)).toBe(7);
    expect(number(rows, batch).get(1007)).toBe(6);
  });

  test("anchors that do not fit keep the nearest one's count", () => {
    const serials = number([at(1000, 1), at(1004), at(1006), at(1010, 40)], batch);
    expect(serials.get(1004)).toBe(5);
    expect(serials.get(1006)).toBe(36);
  });

  test("no serial repeats, and knowing the other collections' tokens makes each exact, on random batches", () => {
    let seed = 1;
    const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
    for (let round = 0; round < 300; round++) {
      let serial = 0;
      const rows: ReturnType<typeof at>[] = [];
      const truth = new Map<number, number>();
      const foreign: number[] = [];
      for (let t = 1000; t <= 1199; t++) {
        if (random() < 0.05) {
          foreign.push(t);
          continue;
        }
        serial++;
        if (random() < 0.5) continue;
        rows.push(at(t));
        truth.set(t, serial);
      }
      const anchors = [...truth]
        .filter(() => random() < 0.1)
        .map(([tokenId, s]) => ({ tokenId, serial: s }));
      if (anchors.length < 2) continue;
      const serials = number(rows, batch, anchors);
      const inside = [...serials].filter(
        ([t]) => t >= anchors[0]!.tokenId && t <= anchors.at(-1)!.tokenId,
      );
      expect(new Set(inside.map(([, s]) => s)).size).toBe(inside.length);
      for (const a of anchors) expect(serials.get(a.tokenId)).toBe(a.serial);

      const known = number(rows, batch, anchors, foreign);
      for (const [t] of inside) expect(known.get(t)).toBe(truth.get(t)!);
    }
  });

  test("12,000 mints with 3,000 anchors number quickly", () => {
    const rows = Array.from({ length: 12_000 }, (_, i) => at(2 * i + 1));
    const anchors = Array.from({ length: 3000 }, (_, i) => ({
      tokenId: 8 * i + 1,
      serial: 7 * i + 1,
    }));
    const started = performance.now();
    computeOfflineSerials(rows, [{ start: 1, end: 24_000 }], V1_CUTOFF_MS, anchors);
    expect(performance.now() - started).toBeLessThan(1000);
  });
});

describe("computeOfflineSerials between two anchors that count down", () => {
  const serialOf = (
    rows: ReturnType<typeof objekt>[],
    tokenId: number,
    anchors: { tokenId: number; serial: number }[] = [],
  ) => {
    const batches = [{ start: 1, end: 200000 }];
    const computed = computeOfflineSerials(rows, batches, V1_CUTOFF_MS, anchors);
    return computed.find((o) => o.id === String(tokenId))?.serial;
  };

  test("a late mint takes the serial its neighbours leave open", () => {
    const rows = [objekt(123876, 3818, PRE), objekt(123877, 0), objekt(123878, 3816, PRE)];
    expect(serialOf(rows, 123877)).toBe(3817);
  });

  test("the whole stretch counts down, on both sides of halfway", () => {
    const rows = [
      objekt(82872, 2815, PRE),
      objekt(82873, 0),
      objekt(82880, 0),
      objekt(82882, 2805, PRE),
    ];
    expect(serialOf(rows, 82873)).toBe(2814);
    expect(serialOf(rows, 82880)).toBe(2807);
  });

  test("at the edge of a run the nearer anchor still counts up", () => {
    const rows = [
      objekt(48616, 564, PRE),
      objekt(48626, 554, PRE),
      objekt(48629, 0),
      objekt(48631, 649, PRE),
      objekt(48633, 647, PRE),
    ];
    expect(serialOf(rows, 48629)).toBe(647);
  });

  test("serials that count up are untouched", () => {
    const rows = [objekt(1010, 11, PRE), objekt(1015, 0), objekt(1020, 21, PRE)];
    expect(serialOf(rows, 1015)).toBe(16);
  });

  test("manual anchors count down too", () => {
    const anchors = [
      { tokenId: 500, serial: 90 },
      { tokenId: 510, serial: 80 },
    ];
    expect(serialOf([objekt(500, 0), objekt(503, 0), objekt(510, 0)], 503, anchors)).toBe(87);
  });

  test("only the late mint is rewritten, never a v1 serial", () => {
    const rows = [objekt(123876, 3818, PRE), objekt(123877, 3819), objekt(123878, 3816, PRE)];
    expect(computeOfflineSerialUpdates(rows, [{ start: 120012, end: 124025 }], unanchored)).toEqual(
      [{ id: "123877", newSerial: 3817 }],
    );
  });
});

describe("foreignSpans", () => {
  const batches = [{ start: 1000, end: 1099 }];

  test("covers the known serials of a range whose count changes", () => {
    const rows = [objekt(1010, 11, PRE), objekt(1015, 0), objekt(1020, 20, PRE), objekt(1030, 0)];
    expect(foreignSpans(rows, batches, [])).toEqual([{ start: 1011, end: 1019 }]);
    expect(foreignSpans(rows, batches, [{ tokenId: 1030, serial: 30 }])).toEqual([
      { start: 1011, end: 1029 },
    ]);
  });

  test("needs no read when the count holds, or nothing between is calculated", () => {
    const steady = [objekt(1010, 11, PRE), objekt(1015, 0), objekt(1020, 21, PRE)];
    expect(foreignSpans(steady, batches, [])).toEqual([]);
    const known = [objekt(1010, 11, PRE), objekt(1020, 20, PRE), objekt(1030, 0)];
    expect(foreignSpans(known, batches, [])).toEqual([]);
    expect(foreignSpans([objekt(1010, 0)], batches, [])).toEqual([]);
  });

  test("an anchor whose own objekt is missing does not hide a calculated one", () => {
    const rows = [objekt(1000, 1, PRE), objekt(1017, 0), objekt(1020, 20, PRE)];
    expect(foreignSpans(rows, batches, [{ tokenId: 1005, serial: 6 }])).toEqual([
      { start: 1001, end: 1019 },
    ]);
  });
});

describe("holdoutExact", () => {
  test("scores the ranges against v1 serials with every anchor hidden", () => {
    const rows = [objekt(105, 6, PRE), objekt(110, 99, PRE), objekt(120, 0)];
    expect(holdoutExact(rows, [{ start: 100, end: 199 }])).toEqual({ total: 2, exact: 1 });
  });
});

describe("checkManualAnchor", () => {
  const batches = [{ start: 1000, end: 1099 }];
  const rows = [objekt(1000, 1), objekt(1050, 51), objekt(1090, 91), objekt(900, 7, PRE)];

  test("accepts a sound anchor", () => {
    expect(checkManualAnchor(rows, batches, { tokenId: 1050, serial: 60 }, [])).toBeNull();
  });

  test("refuses a serial below 1", () => {
    expect(checkManualAnchor(rows, batches, { tokenId: 1050, serial: 0 }, [])).toContain("below 1");
  });

  test("refuses a token that is not in the collection", () => {
    expect(checkManualAnchor(rows, batches, { tokenId: 1051, serial: 5 }, [])).toContain(
      "not found",
    );
  });

  test("refuses a pre-cutoff objekt", () => {
    expect(checkManualAnchor(rows, batches, { tokenId: 900, serial: 5 }, [])).toContain(
      "v1 cutoff",
    );
  });

  test("refuses a collection without stored batches", () => {
    expect(checkManualAnchor(rows, [], { tokenId: 1050, serial: 60 }, [])).toContain(
      "no stored batches",
    );
  });

  test("refuses a token outside every batch", () => {
    expect(
      checkManualAnchor([...rows, objekt(2000, 0)], batches, { tokenId: 2000, serial: 5 }, []),
    ).toContain("outside every stored batch");
  });

  test("judges the new anchor together with the stored ones", () => {
    const stored = [{ tokenId: 1040, serial: 41 }];
    expect(checkManualAnchor(rows, batches, { tokenId: 1090, serial: 5 }, stored)).toBeNull();
  });

  test("names the neighbour that would drop below 1", () => {
    expect(checkManualAnchor(rows, batches, { tokenId: 1050, serial: 5 }, [])).toBe(
      "token 1000 would get serial -45, below 1",
    );
  });
});

describe("computeOfflineSerialUpdates", () => {
  test("returns only the post-cutoff serials that change", () => {
    const rows = [objekt(100, 1, PRE), objekt(101, 2), objekt(102, 9)];
    expect(computeOfflineSerialUpdates(rows, [{ start: 100, end: 110 }], unanchored)).toEqual([
      { id: "102", newSerial: 3 },
    ]);
  });

  test("never rewrites a pre-cutoff serial", () => {
    const rows = [objekt(100, 1, PRE), objekt(101, 7, PRE)];
    expect(computeOfflineSerialUpdates(rows, [{ start: 100, end: 110 }], unanchored)).toEqual([]);
  });
});

describe("computeOfflineSerialUpdates with a serial stored for one objekt", () => {
  const range = [{ start: 100, end: 110 }];
  const own = [{ tokenId: 105, serial: 9 }];

  test("a pre-cutoff objekt keeps its v1 serial", () => {
    const rows = [objekt(105, 6, PRE), objekt(106, 0)];
    expect(computeOfflineSerialUpdates(rows, range, { ...unanchored, own })).toEqual([
      { id: "106", newSerial: 7 },
    ]);
  });

  test("it holds when no stored range covers the token any more", () => {
    expect(
      computeOfflineSerialUpdates([objekt(105, 0)], [{ start: 200, end: 210 }], {
        ...unanchored,
        own,
      }),
    ).toEqual([{ id: "105", newSerial: 9 }]);
  });
});

describe("checkStoredSerial", () => {
  const range = [{ start: 100, end: 110 }];
  const rows = [objekt(101, 0), objekt(102, 3, PRE), objekt(300, 0)];

  test("refuses what can never be stored", () => {
    const problem = (tokenId: number, serial = 5, batches = range) =>
      checkStoredSerial(rows, batches, { tokenId, serial });
    expect(problem(101)).toBeNull();
    expect(problem(101, 0)).toContain("below 1");
    expect(problem(102)).toContain("v1 cutoff");
    expect(problem(103)).toContain("not found");
    expect(problem(300)).toContain("outside every stored batch");
    expect(problem(101, 5, [])).toContain("no stored batches");
  });
});

describe("mayHoldReservedBlocks", () => {
  test("needs room for one block and at most the validated gap size", () => {
    expect(mayHoldReservedBlocks({ start: 1, end: 99 })).toBe(false);
    expect(mayHoldReservedBlocks({ start: 1, end: 100 })).toBe(true);
    expect(mayHoldReservedBlocks({ start: 1, end: 20000 })).toBe(true);
    expect(mayHoldReservedBlocks({ start: 1, end: 20001 })).toBe(false);
  });
});

describe("claimGapBlocks", () => {
  const none = new Set<number>();

  test("claims an untouched block", () => {
    expect(claimGapBlocks({ start: 1001, end: 1100 }, [], none)).toEqual([
      { start: 1001, end: 1100 },
    ]);
  });

  test("claims the blocks between minted separators", () => {
    expect(claimGapBlocks({ start: 1001, end: 1203 }, [1203, 1001, 1002], none)).toEqual([
      { start: 1003, end: 1202 },
    ]);
  });

  test("leaves an unminted separator at the front of a run out of the block", () => {
    expect(claimGapBlocks({ start: 1001, end: 1102 }, [1001], none)).toEqual([
      { start: 1003, end: 1102 },
    ]);
  });

  test("claims nothing when more tokens are minted than separators can explain", () => {
    const minted = [1001, 1002, 1003, 1004, 1005, 1006, 1007];
    expect(claimGapBlocks({ start: 1001, end: 1300 }, minted, none)).toEqual([]);
  });

  test("claims nothing when the gap holds one of the collection's own tokens", () => {
    expect(claimGapBlocks({ start: 1001, end: 1201 }, [1001], new Set([1001]))).toEqual([]);
  });

  test("a separator that never minted keeps the claim off it once it is known", () => {
    expect(claimGapBlocks({ start: 8718933, end: 8719134 }, [8718933], none)).toEqual([
      { start: 8718935, end: 8719134 },
    ]);
    expect(claimGapBlocks({ start: 8718933, end: 8719134 }, [8718933, 8719134], none)).toEqual([
      { start: 8718934, end: 8719133 },
    ]);
  });

  test("claims nothing when the runs are not whole blocks", () => {
    expect(claimGapBlocks({ start: 1, end: 250 }, [120], none)).toEqual([]);
  });
});

describe("discoveryBoundaries", () => {
  test("returns the foreign tokens on both sides of each gap", () => {
    const batches = [
      { start: 8717533, end: 8718932 },
      { start: 8719135, end: 8719834 },
      { start: 8719836, end: 8720335 },
    ];
    expect(discoveryBoundaries(batches).toSorted((a, b) => a - b)).toEqual([
      8718933, 8719134, 8719835,
    ]);
  });

  test("has none for a single batch", () => {
    expect(discoveryBoundaries([{ start: 1, end: 100 }])).toEqual([]);
  });
});

describe("snapBatchLengths", () => {
  test("trims a closed batch to whole blocks that still hold its tokens", () => {
    const batches = [
      { start: 1000, end: 1149 },
      { start: 2000, end: 2010 },
    ];
    expect(snapBatchLengths(batches, [1060, 1149, 2000])).toEqual([
      { start: 1050, end: 1149 },
      { start: 2000, end: 2010 },
    ]);
  });

  test("never grows a batch past its discovered start", () => {
    const batches = [
      { start: 1000, end: 1149 },
      { start: 2000, end: 2010 },
    ];
    expect(snapBatchLengths(batches, [1010, 2000])).toEqual(batches);
  });

  test("leaves whole-block batches, empty batches and the frontier alone", () => {
    const batches = [
      { start: 1000, end: 1099 },
      { start: 1200, end: 1249 },
      { start: 2000, end: 2033 },
    ];
    expect(snapBatchLengths(batches, [1050, 2010])).toEqual(batches);
  });
});

describe("planRediscovery", () => {
  const batches = [
    { start: 100, end: 199 },
    { start: 300, end: 350 },
  ];

  test("returns null when every present token is inside a stored batch", () => {
    expect(planRediscovery(batches, [100, 150, 199, 300, 350])).toBeNull();
  });

  test("returns null when no token is present", () => {
    expect(planRediscovery(batches, [])).toBeNull();
    expect(planRediscovery([], [])).toBeNull();
  });

  test("full rescan when no batches are stored", () => {
    expect(planRediscovery([], [5, 6])).toEqual({});
  });

  test("resumes from the frontier start when uncovered tokens sit at or above it", () => {
    expect(planRediscovery(batches, [100, 300, 351, 400])).toEqual({ resumeFrom: 300 });
    expect(planRediscovery(batches, [300])).toBeNull();
    expect(planRediscovery(batches, [200, 300])).toEqual({});
  });

  test("full rescan when an uncovered token sits below the frontier", () => {
    expect(planRediscovery(batches, [250, 351])).toEqual({});
  });

  test("a gap between batches counts as uncovered, batch ends are covered", () => {
    expect(planRediscovery(batches, [199, 300])).toBeNull();
    expect(planRediscovery(batches, [200])).toEqual({});
  });
});

describe("probeWindow", () => {
  test("asks for 20 tokens upward, one step past the start", () => {
    const w = probeWindow(100, 1, 0);
    expect(w).toHaveLength(20);
    expect(w[0]).toBe(101);
    expect(w[19]).toBe(120);
  });

  test("continues from the offset", () => {
    expect(probeWindow(100, 1, 20)[0]).toBe(121);
  });

  test("walks downward", () => {
    expect(probeWindow(100, -1, 0).slice(0, 3)).toEqual([99, 98, 97]);
  });

  test("stops below token 1 going down", () => {
    expect(probeWindow(3, -1, 0)).toEqual([2, 1]);
    expect(probeWindow(1, -1, 0)).toEqual([]);
  });

  test("cuts off after maxOffset tokens from the start", () => {
    expect(probeWindow(100, 1, 0, 3)).toEqual([101, 102, 103]);
    expect(probeWindow(100, 1, 20, 25)).toEqual([121, 122, 123, 124, 125]);
  });

  test("a window past maxOffset is empty", () => {
    expect(probeWindow(100, 1, 20, 20)).toEqual([]);
    expect(probeWindow(100, 1, 0, 0)).toEqual([]);
  });

  test("tokens above 1 are kept going up, even from 0", () => {
    expect(probeWindow(0, 1, 0, 2)).toEqual([1, 2]);
  });

  test("a maxOffset of 0 on the downward scan is empty", () => {
    expect(probeWindow(50, -1, 0, 0)).toEqual([]);
  });
});

describe("tokenIdSpans", () => {
  test("one span inside a single digit length", () => {
    expect(tokenIdSpans(120, 450)).toEqual([{ len: 3, lo: 120, hi: 450 }]);
  });

  test("splits at each digit length", () => {
    expect(tokenIdSpans(950, 10050)).toEqual([
      { len: 3, lo: 950, hi: 999 },
      { len: 4, lo: 1000, hi: 9999 },
      { len: 5, lo: 10000, hi: 10050 },
    ]);
  });

  test("a single token is a span of lo = hi", () => {
    expect(tokenIdSpans(7, 7)).toEqual([{ len: 1, lo: 7, hi: 7 }]);
  });

  test("keeps spans with lo > hi", () => {
    expect(tokenIdSpans(500, 500 - 1)).toEqual([{ len: 3, lo: 500, hi: 499 }]);
    expect(tokenIdSpans(95, 100)).toEqual([
      { len: 2, lo: 95, hi: 99 },
      { len: 3, lo: 100, hi: 100 },
    ]);
  });

  test("start above end within one length leaves one crossed span", () => {
    expect(tokenIdSpans(50, 40)).toEqual([{ len: 2, lo: 50, hi: 40 }]);
  });

  test("no spans when start has more digits than end", () => {
    expect(tokenIdSpans(1000, 999)).toEqual([]);
  });
});

describe("gapSeparators", () => {
  const gap = { start: 200, end: 300 };

  test("minted tokens first, then foreign ones inside the gap", () => {
    expect(gapSeparators([250, 210], [280, 230], gap)).toEqual([250, 210, 280, 230]);
  });

  test("drops foreign tokens outside the gap, bounds included", () => {
    expect(gapSeparators([], [199, 200, 300, 301], gap)).toEqual([200, 300]);
  });

  test("dedupes a foreign token that is also minted", () => {
    expect(gapSeparators([250], [250, 260], gap)).toEqual([250, 260]);
  });

  test("minted tokens are kept as given, not clipped to the gap", () => {
    expect(gapSeparators([50], [], gap)).toEqual([50]);
  });

  test("empty inputs give an empty list", () => {
    expect(gapSeparators([], [], gap)).toEqual([]);
  });
});

describe("shiftedSerials", () => {
  test("counts only serials that were already set", () => {
    const rows = [
      { id: "1", serial: 40 },
      { id: "2", serial: 41 },
      { id: "3", serial: 0 },
    ];
    const updates = [
      { id: "1", newSerial: 77 },
      { id: "2", newSerial: 78 },
      { id: "3", newSerial: 79 },
    ];
    expect(shiftedSerials(rows, updates)).toEqual({ count: 2, min: 37, max: 37 });
  });

  test("numbering new mints only is no shift", () => {
    expect(shiftedSerials([{ id: "1", serial: 0 }], [{ id: "1", newSerial: 5 }])).toBeNull();
  });
});

describe("anchorGaps", () => {
  const batches = [
    { start: 100, end: 199 },
    { start: 300, end: 399 },
    { start: 500, end: 599 },
  ];

  test("ranges that add up to the next anchor leave no gap", () => {
    const rows = [objekt(100, 1, PRE), objekt(500, 201, PRE)];
    expect(anchorGaps(rows, batches, [])).toEqual([]);
  });

  test("an anchor above the chain reports the serials the ranges before it miss", () => {
    const rows = [objekt(100, 1, PRE), objekt(310, 0), objekt(510, 216, PRE)];
    expect(anchorGaps(rows, batches, [])).toEqual([{ batch: 2, gap: 5, chained: 1 }]);
  });

  test("an anchor below the chain reports a negative gap", () => {
    const rows = [objekt(100, 1, PRE), objekt(300, 98, PRE)];
    expect(anchorGaps(rows, batches, [])).toEqual([{ batch: 1, gap: -3, chained: 0 }]);
  });

  test("a first range whose anchor does not start at 1 is a gap", () => {
    expect(anchorGaps([objekt(100, 4, PRE)], batches, [])).toEqual([
      { batch: 0, gap: 3, chained: 0 },
    ]);
  });

  test("a manual anchor counts like a v1 serial", () => {
    const rows = [objekt(100, 1, PRE), objekt(320, 0)];
    expect(anchorGaps(rows, batches, [{ tokenId: 320, serial: 127 }])).toEqual([
      { batch: 1, gap: 6, chained: 0 },
    ]);
  });

  test("a count that drops inside a batch leaves no gap before the next one", () => {
    const rows = [objekt(100, 1, PRE), objekt(180, 75, PRE), objekt(300, 95, PRE)];
    expect(anchorGaps(rows, batches, [])).toEqual([]);
  });

  test("a serial written after the cutoff is no anchor", () => {
    const rows = [objekt(100, 1, PRE), objekt(300, 150)];
    expect(anchorGaps(rows, batches, [])).toEqual([]);
  });
});

describe("closeAnchorGaps", () => {
  const span = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const close = (
    batches: { start: number; end: number }[],
    rows: ReturnType<typeof objekt>[],
    minted: number[] = [],
  ) => {
    const gaps = anchorGaps(rows, batches, []);
    return closeAnchorGaps(
      batches,
      rows.map((o) => parseInt(o.id)),
      gaps,
      minted,
    );
  };

  describe("ranges short of the anchor", () => {
    const batches = [
      { start: 1000, end: 1099 },
      { start: 1101, end: 1200 },
      { start: 1321, end: 1420 },
    ];
    const rows = [objekt(1000, 1, PRE), objekt(1150, 0), objekt(1321, 301, PRE)];
    const foreign = span(1301, 1320);

    test("the one hole holding exactly the missing blocks is claimed", () => {
      const closed = close(batches, rows, foreign);
      expect(closed).toEqual([
        { start: 1000, end: 1099 },
        { start: 1101, end: 1200 },
        { start: 1201, end: 1300 },
        { start: 1321, end: 1420 },
      ]);
      expect(anchorGaps(rows, closed, [])).toEqual([]);
    });

    test("the hole to read is the one between the chained and the anchored range", () => {
      expect(anchorGapHoles(batches, anchorGaps(rows, batches, []))).toEqual([
        { start: 1201, end: 1320 },
      ]);
    });

    test("a hole holding more blocks than are missing is left alone", () => {
      const wide = [batches[0]!, batches[1]!, { start: 1421, end: 1520 }];
      const moved = [objekt(1000, 1, PRE), objekt(1150, 0), objekt(1421, 301, PRE)];
      expect(close(wide, moved, span(1401, 1420))).toEqual(wide);
    });

    test("two holes that could each hold the blocks are left alone", () => {
      const two = [
        { start: 1000, end: 1099 },
        { start: 1201, end: 1300 },
        { start: 1401, end: 1500 },
      ];
      const short = [objekt(1000, 1, PRE), objekt(1250, 0), objekt(1401, 301, PRE)];
      expect(close(two, short)).toEqual(two);
    });

    test("a gap that is not whole blocks is left alone", () => {
      const off = [objekt(1000, 1, PRE), objekt(1150, 0), objekt(1321, 296, PRE)];
      expect(close(batches, off, foreign)).toEqual(batches);
    });

    test("our own token in the hole means stale ranges, so nothing is claimed", () => {
      expect(close(batches, [...rows, objekt(1250, 0)], [...foreign, 1250])).toEqual(batches);
    });

    test("a gap between two anchored ranges is left alone", () => {
      const anchored = [batches[0]!, batches[2]!];
      const pair = [objekt(1000, 1, PRE), objekt(1321, 201, PRE)];
      expect(close(anchored, pair, foreign)).toEqual(anchored);
    });
  });

  describe("ranges past the anchor", () => {
    const batches = [
      { start: 1000, end: 1399 },
      { start: 1401, end: 1500 },
    ];
    const rows = [objekt(1310, 0), objekt(1420, 120, PRE)];

    test("the one range with room before its first mint loses that many tokens", () => {
      const closed = close(batches, rows);
      expect(closed).toEqual([
        { start: 1300, end: 1399 },
        { start: 1401, end: 1500 },
      ]);
      expect(anchorGaps(rows, closed, [])).toEqual([]);
    });

    test("two ranges with room are left alone", () => {
      const three = [
        { start: 1000, end: 1399 },
        { start: 1401, end: 1800 },
        { start: 1802, end: 1901 },
      ];
      const roomy = [objekt(1310, 0), objekt(1710, 0), objekt(1820, 519, PRE)];
      expect(close(three, roomy)).toEqual(three);
    });

    test("a range with too little room is left alone", () => {
      expect(close(batches, [objekt(1250, 0), objekt(1420, 120, PRE)])).toEqual(batches);
    });

    test("a range with room and an empty one as long as the gap are left alone", () => {
      const withEmpty = [
        { start: 1000, end: 1399 },
        { start: 1401, end: 1700 },
        { start: 1702, end: 1801 },
      ];
      const one = [objekt(1310, 0), objekt(1720, 419, PRE)];
      expect(close(withEmpty, one)).toEqual(withEmpty);
    });

    test("a cut block that a refit claims back is dropped again", () => {
      const ranges = [
        { start: 1000, end: 1199 },
        { start: 1201, end: 1500 },
        { start: 1502, end: 1601 },
      ];
      const minted = [objekt(1010, 0), objekt(1350, 0), objekt(1400, 0), objekt(1510, 409, PRE)];
      const closed = close(ranges, minted);
      expect(closed).toEqual([ranges[0]!, { start: 1301, end: 1500 }, ranges[2]!]);

      const refitted = claimGapBlocks({ start: 1200, end: 1300 }, [1200], new Set([1010, 1350]));
      expect(refitted).toEqual([{ start: 1201, end: 1300 }]);
      expect(close([closed[0]!, ...refitted, ...closed.slice(1)], minted)).toEqual(closed);
    });

    test("a later mint in the tokens cut away brings the discovered range back", () => {
      const closed = close(batches, rows);
      const later = [...rows, objekt(1250, 0)];
      const tokens = later.map((o) => parseInt(o.id));
      expect(planRediscovery(closed, tokens)).toEqual({});
      expect(close(batches, later)).toEqual(batches);
    });
  });
});

describe("closeAnchorGaps on collections that had a wrong first range", () => {
  const fix = (
    batches: { start: number; end: number }[],
    rows: ReturnType<typeof objekt>[],
    reads: { tokenId: number; serial: number }[],
  ) => {
    const tokens = rows.map((o) => parseInt(o.id));
    const closed = closeAnchorGaps(batches, tokens, anchorGaps(rows, batches, reads), []);
    const moved = new Map(
      computeOfflineSerialUpdates(rows, closed, {
        anchors: reads,
        own: [],
        foreign: new Set(),
      }).map((u) => [u.id, u.newSerial]),
    );
    const after = new Map(rows.map((o) => [o.id, moved.get(o.id) ?? o.serial]));
    return { closed, after, serials: [...after.values()] };
  };

  test("atom02-kimlip-301a loses 1,200 tokens from its first range", () => {
    const batches = [
      { start: 24482806, end: 24484205 },
      { start: 24484207, end: 24484606 },
      { start: 24484608, end: 24486007 },
      { start: 24486009, end: 24486108 },
      { start: 24486110, end: 24487509 },
      { start: 24487511, end: 24487710 },
      { start: 24487712, end: 24488811 },
      { start: 24488813, end: 24488912 },
      { start: 24488914, end: 24489013 },
      { start: 24489015, end: 24490014 },
    ];
    const rows = [
      objekt(24484021, 1216),
      objekt(24484208, 1402),
      objekt(24484609, 1802),
      objekt(24486009, 3201),
      objekt(24486131, 3322),
      objekt(24486743, 3934),
      objekt(24487516, 4706),
      objekt(24487638, 4828),
      objekt(24487645, 4835),
      objekt(24487712, 3701),
      objekt(24487945, 3934),
      objekt(24488027, 4016),
      objekt(24488840, 4828),
      objekt(24488847, 4835),
      objekt(24489568, 5554),
    ];
    expect(new Set(rows.map((o) => o.serial)).size).toBeLessThan(rows.length);

    const { closed, after, serials } = fix(batches, rows, [
      { tokenId: 24488027, serial: 4016 },
      { tokenId: 24489568, serial: 5554 },
    ]);

    expect(closed).toEqual([{ start: 24484006, end: 24484205 }, ...batches.slice(1)]);
    expect(new Set(serials).size).toBe(rows.length);
    expect(after.get("24484021")).toBe(16);
    expect(after.get("24487712")).toBe(3701);
    expect(after.get("24488027")).toBe(4016);
    expect(after.get("24489568")).toBe(5554);
  });

  test("cream02-s3-x-s23-601a loses 100 tokens from its first range", () => {
    const batches = [
      { start: 23316108, end: 23316307 },
      { start: 23316312, end: 23316811 },
    ];
    const rows = [
      objekt(23316231, 124),
      objekt(23316232, 125),
      objekt(23316233, 126),
      objekt(23316235, 128),
      objekt(23316236, 129),
      objekt(23316237, 130),
      objekt(23316238, 131),
      objekt(23316239, 132),
      objekt(23316376, 165),
      objekt(23316623, 412),
    ];

    const { closed, after, serials } = fix(batches, rows, [{ tokenId: 23316623, serial: 412 }]);

    expect(closed).toEqual([{ start: 23316208, end: 23316307 }, batches[1]!]);
    expect(new Set(serials).size).toBe(rows.length);
    expect(serials).toEqual([24, 25, 26, 28, 29, 30, 31, 32, 165, 412]);
    expect(after.get("23316623")).toBe(412);
  });
});
