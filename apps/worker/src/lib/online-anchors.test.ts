import { describe, expect, test } from "bun:test";

import { checkOnlineManualAnchor, planOnlineSerials } from "./online-anchors";

const PRE = "2026-01-01T00:00:00Z";
const POST = "2026-07-01T00:00:00Z";
const AT = "2026-11-18T00:00:00Z";

const minted = (second: number) => new Date(Date.parse(POST) + second * 1000).toISOString();
const row = (id: number, mintedAt = minted(id), serial = 0) => ({
  id: String(id),
  serial,
  mintedAt,
});
const together = (ids: number[], second: number) => ids.map((id) => row(id, minted(second)));
const read = (tokenId: number, objektNo: number) => ({ tokenId, objektNo, observedAt: AT });
const rows = [row(10, PRE), row(11), row(12), row(13), row(14)];
const span = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => row(from + i));

type Rows = Parameters<typeof planOnlineSerials>[0];
type Manual = Parameters<typeof planOnlineSerials>[2];
function numbered(list: Rows, reads: ReturnType<typeof read>[] = [], manual: Manual = []) {
  const plan = planOnlineSerials(list, reads, manual);
  const serials = new Map(list.map((r) => [Number(r.id), r.serial]));
  for (const u of plan.updates) serials.set(Number(u.id), u.newSerial);
  return { ...plan, serials, of: (...ids: number[]) => ids.map((id) => serials.get(id)) };
}

describe("planOnlineSerials", () => {
  test("numbers post-cutoff objekts by token id, whatever the order of the rows", () => {
    expect(numbered([row(3), row(1), row(2)]).of(1, 2, 3)).toEqual([1, 2, 3]);
  });

  test("continues above the highest pre-cutoff serial and never changes one", () => {
    const list = [row(1, PRE, 40), row(2, PRE, 3), row(3), row(4)];
    expect(numbered(list).of(1, 2, 3, 4)).toEqual([40, 3, 41, 42]);
  });

  test("heals a late-indexed objekt into token id order", () => {
    const list = [row(1, minted(1), 1), row(2, minted(2), 3), row(3, minted(3), 2)];
    expect(numbered(list).updates).toEqual([
      { id: "2", newSerial: 2 },
      { id: "3", newSerial: 3 },
    ]);
  });

  test("gives serial 1 to a first token indexed after the ones behind it were numbered", () => {
    const list = [row(1), row(2, minted(2), 1), row(3, minted(3), 2), row(4, minted(4), 4)];
    expect(numbered(list, [read(4, 4)]).of(1, 2, 3, 4)).toEqual([1, 2, 3, 4]);
  });

  test("leaves an original serial 0 alone and spends no serial on it", () => {
    const list = [row(1, PRE), row(2, PRE, 7), row(3), row(4)];
    expect(numbered(list, [read(4, 50)]).of(1, 2, 3, 4)).toEqual([0, 7, 8, 50]);
  });

  test("a read ahead of mint order moves its token and the later ones", () => {
    expect(numbered(rows, [read(12, 330)]).of(11, 12, 13, 14)).toEqual([1, 330, 331, 332]);
  });

  test("a read that matches mint order moves nothing", () => {
    const list = [row(1, minted(1), 1), row(2, minted(2), 2)];
    expect(numbered(list, [read(2, 2)]).updates).toEqual([]);
  });

  test("each of two reads sets the tokens after it", () => {
    expect(numbered(rows, [read(11, 120), read(13, 230)]).of(11, 12, 13, 14)).toEqual([
      120, 121, 230, 231,
    ]);
  });

  test("a last read below the count repeats a serial", () => {
    expect(numbered(span(100, 105), [read(100, 120), read(105, 124)]).of(104, 105)).toEqual([
      124, 124,
    ]);
  });

  test("reports the tokens that anchor", () => {
    const plan = numbered(rows, [read(13, 30)], [{ tokenId: 11, serial: 20 }]);
    expect(plan.anchored).toEqual(new Set(["11", "13"]));
    expect(plan.conflicts).toEqual([]);
    expect(plan.refused).toEqual([]);
  });

  test("refuses a read of a token not among the rows, and one of a pre-cutoff token", () => {
    const plan = numbered(rows, [read(99, 5), read(10, 5), read(12, 7)]);
    expect(plan.anchored).toEqual(new Set(["12"]));
    expect(plan.refused).toEqual([
      { tokenId: 99, objektNo: 5, reason: "not found in the collection" },
      { tokenId: 10, objektNo: 5, reason: "not found in the collection" },
    ]);
  });

  test("refuses a manual anchor on a pre-cutoff token", () => {
    const plan = numbered(rows, [], [{ tokenId: 10, serial: 3 }]);
    expect(plan.anchored.size).toBe(0);
    expect(plan.refused.map((r) => r.tokenId)).toEqual([10]);
  });

  test("a manual anchor outranks a read on its token", () => {
    const plan = numbered(rows, [read(11, 20), read(13, 30)], [{ tokenId: 11, serial: 18 }]);
    expect(plan.of(11, 12, 13)).toEqual([18, 19, 30]);
    expect(plan.conflicts).toEqual([]);
  });

  test("reads running backwards across seconds are all left out as conflicts", () => {
    const plan = numbered(rows, [read(14, 200), read(11, 120), read(13, 110)]);
    expect(plan.of(11, 12, 13, 14)).toEqual([1, 2, 3, 4]);
    expect(plan.anchored.size).toBe(0);
    expect(plan.conflicts).toEqual([
      { tokenId: 11, objektNo: 120, pinnedSerial: null },
      { tokenId: 13, objektNo: 110, pinnedSerial: null },
      { tokenId: 14, objektNo: 200, pinnedSerial: null },
    ]);
  });

  test("a read running backwards against a manual anchor is left out, the anchor kept", () => {
    const plan = numbered(rows, [read(13, 5)], [{ tokenId: 11, serial: 18 }]);
    expect(plan.of(11, 12, 13)).toEqual([18, 19, 20]);
    expect(plan.conflicts).toEqual([{ tokenId: 13, objektNo: 5, pinnedSerial: null }]);
  });
});

describe("a swap inside one second", () => {
  test("two objekts exchanged (cream02-yubin-375z)", () => {
    const list = [row(1, PRE, 66), ...together([31268051, 31268052], 5), row(31268060)];
    const plan = numbered(list, [read(31268051, 68), read(31268052, 67)]);
    expect(plan.of(31268051, 31268052, 31268060)).toEqual([68, 67, 69]);
    expect(plan.conflicts).toEqual([]);
  });

  test("one read in the second, a later one on the count (cream02-jiwoo-332z)", () => {
    const list = [
      row(1),
      row(2),
      ...together([28599834, 28599835], 5),
      row(28599840),
      row(28599841),
    ];
    expect(
      numbered(list, [read(28599835, 3), read(28599841, 6)]).of(28599834, 28599835, 28599840),
    ).toEqual([4, 3, 5]);
  });

  test("a last known serial off the count moves it, with nothing later to settle it", () => {
    const list = [row(1, PRE, 188), row(2), ...together([3, 4], 5), row(6)];
    expect(numbered(list, [read(3, 191)]).of(3, 4, 6)).toEqual([191, 192, 193]);
  });

  test("a later read one above the count too confirms a step, not a swap", () => {
    const list = [...together([1, 2, 3], 1), row(4), row(5), row(6)];
    expect(numbered(list, [read(2, 3), read(5, 6)]).of(1, 2, 3, 4, 5, 6)).toEqual([
      1, 3, 4, 5, 6, 7,
    ]);
  });

  test("two swaps in a row leave the count alone", () => {
    const list = [...together([1, 2], 1), ...together([3, 4], 2), row(5), row(6)];
    expect(numbered(list, [read(2, 1), read(4, 3), read(6, 6)]).of(1, 2, 3, 4, 5, 6)).toEqual([
      2, 1, 4, 3, 5, 6,
    ]);
  });

  test("the rest of the second takes the serials left over, and none repeats", () => {
    const list = [row(1, PRE, 36), ...together([2, 3, 4, 5], 1), row(6), row(7)];
    expect(
      numbered(list, [read(7, 42)], [{ tokenId: 5, serial: 37 }]).of(2, 3, 4, 5, 6, 7),
    ).toEqual([38, 39, 40, 37, 41, 42]);
  });

  test("a step, then a second out of order (autumn26-kenshiro-214z)", () => {
    const list = [
      row(1, PRE, 618),
      row(30395146),
      row(30395150),
      ...together([30477373, 30477376, 30477378], 9),
      row(30477400),
    ];
    const reads = [
      read(30395146, 620),
      read(30477373, 622),
      read(30477376, 624),
      read(30477378, 623),
    ];
    expect(
      numbered(list, reads).of(30395146, 30395150, 30477373, 30477376, 30477378, 30477400),
    ).toEqual([620, 621, 622, 624, 623, 625]);
  });

  test("a second out of order above the count moves it by the step a later read confirms", () => {
    const list = [row(1), ...together([2, 3, 4, 5], 2), row(6), row(7)];
    expect(numbered(list, [read(2, 14), read(3, 13), read(7, 17)]).of(1, 2, 3, 4, 5, 6, 7)).toEqual(
      [1, 14, 13, 12, 15, 16, 17],
    );
  });

  test("a second out of order below the first serial is a conflict, not a serial 0", () => {
    const list = [row(1), row(2), row(3), ...together([4, 5, 6], 4), row(7, PRE, 50)];
    const plan = numbered(list, [read(4, 2), read(6, 1)]);
    expect(plan.of(1, 2, 3, 4, 5, 6)).toEqual([51, 52, 53, 54, 55, 56]);
    expect(plan.conflicts).toHaveLength(2);
  });

  test("a swap hides no clash with a read outside it", () => {
    const list = [1, 2, 1, 1].map((second, i) => row(i + 1, minted(second)));
    const plan = numbered(list, [read(1, 20), read(2, 2), read(3, 4), read(4, 3)]);
    expect(plan.of(1, 2, 3, 4)).toEqual([1, 2, 3, 4]);
    expect(plan.conflicts).toHaveLength(4);
  });

  test("two equal serials in one second are not a swap", () => {
    const list = [...together([1, 2, 3], 1), row(4)];
    const plan = numbered(list, [read(1, 2), read(2, 2)]);
    expect(plan.of(1, 2, 3, 4)).toEqual([2, 2, 3, 4]);
    expect(plan.conflicts).toEqual([]);
  });

  test("tokens of one second need not follow each other", () => {
    const list = [row(1), row(2, minted(20)), row(3), row(4, minted(20)), row(5)];
    expect(numbered(list, [read(2, 4), read(5, 5)]).of(1, 2, 3, 4, 5)).toEqual([1, 4, 3, 2, 5]);
  });

  // Seconds of the tokens 1, 2, 3…, what is read of them, and the serials they should get.
  test.each<[string, number[], [number, number][], number[]]>([
    [
      "a step inside a second leaves its earlier token",
      [1, 2, 1, 3],
      [
        [2, 13],
        [3, 14],
        [4, 15],
      ],
      [1, 13, 14, 15],
    ],
    [
      "a step down gives no serial below the first",
      [1, 3, 2, 1, 4],
      [
        [3, 1],
        [4, 2],
        [5, 3],
      ],
      [1, 2, 1, 2, 3],
    ],
    [
      "a swap around another second's read",
      [1, 2, 1, 3],
      [
        [2, 2],
        [3, 1],
        [4, 4],
      ],
      [3, 2, 1, 4],
    ],
    [
      "the same swap read at its other end",
      [1, 2, 1, 3],
      [
        [1, 3],
        [2, 2],
        [4, 4],
      ],
      [3, 2, 1, 4],
    ],
    [
      "a read between the two shows the swap by itself",
      [1, 2, 1],
      [
        [2, 2],
        [3, 1],
      ],
      [3, 2, 1],
    ],
    [
      "a swapped second's token after a step",
      [1, 1, 2, 1, 3],
      [
        [1, 2],
        [2, 1],
        [3, 13],
        [5, 15],
      ],
      [2, 1, 13, 14, 15],
    ],
    [
      "a step reaches back to no earlier second",
      [1, 2, 3, 1, 2, 2, 4],
      [
        [4, 4],
        [5, 16],
        [6, 15],
      ],
      [1, 2, 3, 4, 16, 15, 17],
    ],
    [
      "the smallest step that fits",
      [1, 2, 3, 3, 3, 4],
      [
        [3, 3],
        [5, 2],
      ],
      [1, 2, 3, 4, 2, 5],
    ],
    [
      "a step, then a swap around its first read",
      [1, 2, 3, 2, 4],
      [
        [1, 1],
        [3, 13],
        [4, 12],
        [5, 15],
      ],
      [1, 14, 13, 12, 15],
    ],
    [
      "a swap in a second also read after a step",
      [1, 1, 2, 1, 3],
      [
        [1, 2],
        [2, 1],
        [3, 13],
        [4, 14],
        [5, 15],
      ],
      [2, 1, 13, 14, 15],
    ],
    [
      "a step down, then up",
      [1, 1, 2, 3, 4, 1, 5, 6],
      [
        [1, 2],
        [4, 3],
        [6, 6],
        [8, 8],
      ],
      [2, 3, 4, 3, 4, 6, 7, 8],
    ],
    [
      "a step leaves another second's earlier token",
      [1, 2, 1, 1, 3],
      [
        [3, 11],
        [4, 10],
      ],
      [8, 2, 11, 10, 12],
    ],
  ])("%s", (_, seconds, reads, serials) => {
    const list = seconds.map((second, i) => row(i + 1, minted(second)));
    const plan = numbered(
      list,
      reads.map(([token, serial]) => read(token, serial)),
    );
    expect([...plan.serials.values()]).toEqual(serials);
    expect(plan.conflicts).toEqual([]);
  });

  test("numbers known truth: seconds mixed and shuffled, real steps between them", () => {
    let seed = 7;
    const random = (n: number) => {
      seed = (seed * 48271) % 2147483647;
      return seed % n;
    };
    for (let round = 0; round < 2000; round++) {
      const truth = new Map<number, number>();
      const reads: ReturnType<typeof read>[] = [];
      const list: ReturnType<typeof row>[] = [];
      const shuffled = new Set<number>();
      let token = 100;
      let serial = random(3) * 50;
      if (serial > 0) list.push(row(1, PRE, serial));
      let second = 0;
      const mint = (seconds: number[], knownOneIn: number) => {
        const ids = seconds.map(() => (token += 1 + random(4)));
        const order = ids.map(() => ++serial);
        for (const one of new Set(seconds)) {
          const places = seconds.flatMap((s, i) => (s === one ? [i] : []));
          for (let i = places.length - 1; i > 0; i--) {
            const [a, b] = [places[i]!, places[random(i + 1)]!];
            [order[a], order[b]] = [order[b]!, order[a]!];
          }
          if (places.some((p, i) => i > 0 && order[p]! < order[places[i - 1]!]!)) {
            for (const p of places) shuffled.add(ids[p]!);
          }
        }
        ids.forEach((id, i) => {
          truth.set(id, order[i]!);
          list.push(row(id, minted(seconds[i]!)));
          if (random(knownOneIn) === 0) reads.push(read(id, order[i]!));
        });
      };
      const mintOneKnown = () => mint([++second], 1);
      for (let run = 0; run <= random(4); run++) {
        if (run > 0) serial += 1 + random(6);
        mintOneKnown();
        const from = second + 1;
        second += 6;
        mint(
          Array.from({ length: random(14) }, () => from + random(6)),
          3,
        );
        mintOneKnown();
      }
      const plan = numbered(list, reads);
      expect(plan.conflicts).toEqual([]);
      for (const r of reads) expect(plan.of(r.tokenId)).toEqual([r.objektNo]);
      const shown = plan.of(...truth.keys());
      expect(new Set(shown).size).toBe(shown.length);
      for (const [id, n] of truth) if (!shuffled.has(id)) expect(plan.of(id)).toEqual([n]);
    }
  });
});

describe("checkOnlineManualAnchor", () => {
  const withPre = (list: Rows, preSerial = 0) =>
    list.map((r) => (r.mintedAt === PRE ? { ...r, serial: preSerial } : r));

  test("accepts a post-cutoff token", () => {
    expect(checkOnlineManualAnchor(withPre(rows), { tokenId: 12, serial: 9 }, [])).toBeNull();
  });

  test("refuses a serial below 1, a missing token and a pre-cutoff token", () => {
    expect(checkOnlineManualAnchor(withPre(rows), { tokenId: 12, serial: 0 }, [])).toContain(
      "below 1",
    );
    expect(checkOnlineManualAnchor(withPre(rows), { tokenId: 99, serial: 3 }, [])).toContain(
      "not found",
    );
    expect(checkOnlineManualAnchor(withPre(rows), { tokenId: 10, serial: 3 }, [])).toContain(
      "before the v1 cutoff",
    );
  });

  test("refuses one that runs backwards against another manual anchor, not one it replaces", () => {
    const stored = [{ tokenId: 11, serial: 50 }];
    expect(checkOnlineManualAnchor(withPre(rows), { tokenId: 13, serial: 40 }, stored)).toContain(
      "backwards",
    );
    expect(checkOnlineManualAnchor(withPre(rows), { tokenId: 11, serial: 40 }, stored)).toBeNull();
  });

  test("refuses a serial at or below the highest pre-cutoff serial", () => {
    expect(checkOnlineManualAnchor(withPre(rows, 400), { tokenId: 12, serial: 37 }, [])).toContain(
      "highest pre-cutoff serial 400",
    );
    expect(
      checkOnlineManualAnchor(withPre(rows, 400), { tokenId: 12, serial: 401 }, []),
    ).toBeNull();
  });
});
