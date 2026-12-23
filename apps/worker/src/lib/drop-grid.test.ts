import { describe, expect, test } from "bun:test";

import {
  type DropRegion,
  fitDropGrid,
  fitDropOrPartial,
  partialReadUntil,
  startsAfterAnotherBlock,
  fitMemberRun,
  fitPartialGrid,
  insideDrop,
  mergeGridRanges,
  openDropStep,
  rosterComplete,
} from "./drop-grid";

const runs = (...pairs: [number, number][]) =>
  pairs.flatMap(([lo, hi]) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i));

const cream02356a: DropRegion = {
  start: 29549511,
  memberTokens: [
    [29549513, 29549905],
    [29549925, 29550118],
    [29550325, 29550574],
    [29550754, 29550844],
    [29551194, 29551197],
    [29551580, 29551585],
    [29551942, 29552219],
    [29552491, 29552565],
    [29552940, 29553079],
    [29553131, 29553408],
    [29553720, 29553906],
    [29554144, 29554198],
    [29554588, 29554654],
    [29554761, 29555106],
    [29555192, 29555491],
    [29555766, 29555776],
    [29556108, 29556309],
    [29556384, 29556594],
    [29556763, 29557101],
    [29557219, 29557429],
    [29557603, 29557732],
    [29558111, 29558111],
    [29558370, 29558506],
    [29558798, 29559108],
  ],
  foreign: [29553111, 29556712, 29557113, 29559114, 29559115, 29559116],
  readUntil: 29560000,
};

const binary02304a: DropRegion = {
  start: 17718642,
  memberTokens: [
    [17718642, 17718821],
    [17718822, 17719001],
    [17719014, 17719193],
    [17719223, 17719398],
    [17719401, 17719584],
    [17719589, 17719767],
    [17719770, 17719949],
    [17719952, 17720131],
    [17720158, 17720336],
    [17720340, 17720518],
    [17720526, 17720705],
    [17720706, 17720885],
    [17720889, 17721067],
    [17721070, 17721249],
    [17721255, 17721433],
    [17721436, 17721640],
    [17721641, 17721819],
    [17721823, 17722002],
    [17722006, 17722186],
    [17722190, 17722368],
    [17722380, 17722554],
    [17722588, 17722765],
    [17722769, 17722946],
    [17722950, 17723129],
  ],
  foreign: runs(
    [17719002, 17719013],
    [17719194, 17719219],
    [17719400, 17719400],
    [17719501, 17719504],
    [17719585, 17719587],
    [17719768, 17719769],
    [17719950, 17719951],
    [17720132, 17720157],
    [17720338, 17720339],
    [17720520, 17720525],
    [17720886, 17720886],
    [17720987, 17720987],
    [17721068, 17721069],
    [17721250, 17721253],
    [17721354, 17721354],
    [17721435, 17721435],
    [17721536, 17721560],
    [17721821, 17721822],
    [17721923, 17721923],
    [17722004, 17722005],
    [17722106, 17722106],
    [17722187, 17722189],
    [17722290, 17722290],
    [17722371, 17722379],
    [17722560, 17722585],
    [17722686, 17722686],
    [17722767, 17722768],
    [17722949, 17722949],
    [17723130, 17723139],
  ),
  readUntil: 17724000,
};

const serialOf = (ranges: { start: number; end: number }[], token: number) => {
  let before = 0;
  for (const r of ranges) {
    if (token >= r.start && token <= r.end) return before + token - r.start + 1;
    before += r.end - r.start + 1;
  }
  return null;
};

describe("fitDropGrid", () => {
  test("Cream02 356A fits 400-token slots and gives YooYeon's reported #87", () => {
    const { slots, grid } = fitDropGrid(cream02356a);
    expect(slots).toEqual([400]);
    expect(grid!.end).toBe(29559113);
    expect(grid!.separators).toBe(3);
    expect(grid!.ranges[4]).toEqual([{ start: 29551111, end: 29551510 }]);
    expect(serialOf(grid!.ranges[4]!, 29551197)).toBe(87);
  });

  test("slot sizes need not be whole hundreds", () => {
    const { slots, grid } = fitDropGrid(binary02304a);
    expect(slots).toEqual([180]);
    expect(grid!.ranges[0]).toEqual([{ start: 17718642, end: 17718821 }]);
    expect(grid!.ranges[23]).toEqual([{ start: 17722950, end: 17723129 }]);
  });

  test("a separator inside a slot splits it and takes no serial", () => {
    const { grid } = fitDropGrid(binary02304a);
    const hyerin = grid!.ranges[4]!;
    expect(hyerin).toEqual([
      { start: 17719401, end: 17719500 },
      { start: 17719505, end: 17719584 },
    ]);
    expect(hyerin.reduce((n, r) => n + r.end - r.start + 1, 0)).toBe(180);
    expect(serialOf(hyerin, 17719505)).toBe(101);
  });

  test("more than one fitting slot size is no grid", () => {
    const region: DropRegion = {
      start: 1000,
      memberTokens: [[1000], [1150]],
      foreign: [1200, 1203],
      readUntil: 2000,
    };
    const { slots, grid } = fitDropGrid(region);
    expect(slots).toEqual([100, 101]);
    expect(grid).toBeNull();
  });

  test("a drop whose next token is unminted does not fit", () => {
    const region = { ...cream02356a, foreign: [29553111, 29556712, 29557113] };
    expect(fitDropGrid(region).grid).toBeNull();
  });

  test("a drop ending past what was read cannot be judged", () => {
    expect(fitDropGrid({ ...cream02356a, readUntil: 29559113 }).grid).toBeNull();
  });

  test("a member token in a neighbour's slot rules the size out", () => {
    const memberTokens = cream02356a.memberTokens.map((t) => [...t]);
    memberTokens[5] = [29551300, ...memberTokens[5]!];
    expect(fitDropGrid({ ...cream02356a, memberTokens }).slots).not.toContain(400);
  });

  test("every member needs a token in its slot", () => {
    const region: DropRegion = {
      start: 1000,
      memberTokens: [[1000, 1099], [1250], [1260]],
      foreign: [1300],
      readUntil: 2000,
    };
    expect(fitDropGrid(region).slots).not.toContain(100);
  });

  test("a one-member drop is no grid", () => {
    expect(fitDropGrid({ ...cream02356a, memberTokens: [[29549513]] }).grid).toBeNull();
  });

  describe("another A drop's token among the separators", () => {
    const region: DropRegion = {
      start: 1000,
      memberTokens: [
        [1000, 1099],
        [1103, 1202],
      ],
      foreign: [1100, 1101, 1102, 1203],
      readUntil: 2000,
    };

    test("fits while the separators belong to no other A drop", () => {
      expect(fitDropGrid(region).slots).toEqual([100]);
    });

    test("inside the drop it rules the size out", () => {
      expect(fitDropGrid({ ...region, siblings: [1101] }).slots).toEqual([]);
    });

    test("right after the drop's end it closes the drop like any foreign token", () => {
      expect(fitDropGrid({ ...region, siblings: [1203] }).slots).toEqual([100]);
    });

    test("before the start it is ignored", () => {
      expect(fitDropGrid({ ...region, siblings: [999] }).slots).toEqual([100]);
    });
  });
});

const cream02322a: DropRegion = {
  start: 29951572,
  memberTokens: [
    [29951576, 29951665],
    [29952097, 29952176],
    [29952502, 29952589],
    [29952613, 29952696],
    [29952726, 29952775],
    [29952830, 29952891],
    [29952938, 29953003],
    [29953181],
    [29953259, 29953291],
    [29953352, 29953414],
    [29953450, 29953515],
    [29953578, 29953622],
  ],
  foreign: runs(
    [29951672, 29951675],
    [29951776, 29951778],
    [29951879, 29951880],
    [29951981, 29951982],
    [29952083, 29952084],
    [29952185, 29952186],
    [29952287, 29952292],
    [29952393, 29952395],
    [29952496, 29952496],
    [29952597, 29952598],
    [29952799, 29952799],
    [29952900, 29952908],
    [29953009, 29953012],
    [29953113, 29953115],
    [29953216, 29953219],
    [29953320, 29953323],
    [29953424, 29953426],
    [29953527, 29953528],
    [29953729, 29953729],
    [29953830, 29953830],
  ),
  readUntil: 29958622,
};

const sixMembers: DropRegion = {
  start: 1000,
  memberTokens: Array.from({ length: 6 }, (_, i) => [1010 + i * 100, 1090 + i * 100]),
  foreign: [1600],
  readUntil: 3000,
};

describe("fitPartialGrid", () => {
  test("Cream02 322A fits 100-token slots with half its members minted", () => {
    expect(fitDropGrid(cream02322a).grid).toBeNull();
    const { slots, grid } = fitPartialGrid(cream02322a, 24);
    expect(slots).toEqual([100]);
    expect(grid!.end).toBe(29953628);
    expect(grid!.ranges).toHaveLength(12);
    expect(grid!.ranges[4]).toEqual([{ start: 29952699, end: 29952798 }]);
    expect(serialOf(grid!.ranges[4]!, 29952726)).toBe(28);
    expect(grid!.ranges[1]![0]!.start).toBe(29952085);
    expect(grid!.ranges[11]![0]!.start).toBe(29953529);
    expect(grid!.ranges[11]!.at(-1)!.end).toBe(29953628);
  });

  test("a member minting later takes its own slot", () => {
    const memberTokens = [...cream02322a.memberTokens, [29953640]];
    const { grid } = fitPartialGrid({ ...cream02322a, memberTokens }, 24);
    expect(grid!.ranges[12]![0]!.start).toBe(29953629);
    expect(serialOf(grid!.ranges[12]!, 29953640)).toBe(12);
  });

  test("a member's token in a neighbour's slot rules a size out", () => {
    const memberTokens = cream02322a.memberTokens.map((t) => [...t]);
    memberTokens[4] = [29952690, ...memberTokens[4]!];
    expect(fitPartialGrid({ ...cream02322a, memberTokens }, 24).slots).not.toContain(100);
  });

  test("a token past the roster's last slot is ignored", () => {
    const memberTokens = sixMembers.memberTokens.map((t) => [...t]);
    memberTokens[0]!.push(2500);
    expect(fitPartialGrid({ ...sixMembers, memberTokens }, 8).slots).toContain(100);
  });

  test("two working sizes are no grid", () => {
    const { slots, grid } = fitPartialGrid({ ...sixMembers, foreign: [1600, 1603, 1608] }, 8);
    expect(slots).toEqual([100, 101]);
    expect(grid).toBeNull();
  });

  test("the first minted member must hold the first slot", () => {
    const region = { ...sixMembers, foreign: [1700] };
    const memberTokens = region.memberTokens.map((t) => t.map((token) => token + 100));
    expect(fitPartialGrid({ ...region, memberTokens }, 8).slots).toEqual([]);
    expect(fitPartialGrid({ ...region, memberTokens, start: 1100 }, 8).slots).toEqual([100]);
  });

  test("another A drop's token inside rules the size out", () => {
    const memberTokens = sixMembers.memberTokens.map((t, i) => (i < 3 ? t : t.map((x) => x + 1)));
    const region = { ...sixMembers, memberTokens, foreign: [1300, 1601] };
    expect(fitPartialGrid(region, 8).slots).toEqual([100]);
    expect(fitPartialGrid({ ...region, siblings: [1300] }, 8).slots).toEqual([]);
  });

  test("fewer than half the roster is too few", () => {
    const region: DropRegion = {
      start: 1000,
      memberTokens: Array.from({ length: 8 }, (_, i) => [1010 + i * 100, 1090 + i * 100]),
      foreign: [1800],
      readUntil: 3000,
    };
    expect(fitPartialGrid(region, 16).grid).not.toBeNull();
    expect(fitPartialGrid(region, 24).grid).toBeNull();
  });

  test("fewer than 5 members are too few", () => {
    const memberTokens = sixMembers.memberTokens.slice(0, 3);
    const region = { ...sixMembers, memberTokens, foreign: [1300] };
    expect(fitPartialGrid(region, 4).grid).toBeNull();
  });

  test("a member's token in a later slot of the roster leaves its only size unwritten", () => {
    const memberTokens = sixMembers.memberTokens.map((t) => [...t]);
    memberTokens[0]!.push(1650);
    const { slots, grid } = fitPartialGrid({ ...sixMembers, memberTokens }, 8);
    expect(slots).toEqual([100]);
    expect(grid).toBeNull();
  });

  test("a restock never makes one of two working sizes look like the only one", () => {
    const memberTokens = sixMembers.memberTokens.map((t) => [...t]);
    memberTokens[5]!.push(1806);
    const region = { ...sixMembers, memberTokens, foreign: [1600, 1603, 1608] };
    expect(fitPartialGrid(region, 8).slots).toEqual([100, 101]);
  });

  test("an odd size is no grid, even as the only one", () => {
    const { slots, grid } = fitPartialGrid({ ...sixMembers, foreign: [1606] }, 8);
    expect(slots).toEqual([101]);
    expect(grid).toBeNull();
  });

  test("a drop at its roster takes no partial fit", () => {
    expect(fitPartialGrid(sixMembers, 6).grid).toBeNull();
    expect(fitPartialGrid(sixMembers, 0).grid).toBeNull();
  });
});

describe("fitDropOrPartial", () => {
  const open = { pinned: true, startProven: true, roster: 24 };

  test("falls back to a partial fit only when no size fits the whole drop", () => {
    expect(fitDropOrPartial(cream02322a, open)).toMatchObject({ slots: [100], partial: true });
    expect(fitDropOrPartial(sixMembers, { ...open, roster: 8 })).toMatchObject({
      slots: [100],
      partial: false,
    });
    const twoSizes = { ...sixMembers, foreign: [1600, 1603, 1608] };
    const several = fitDropOrPartial(twoSizes, { ...open, roster: 8 });
    expect(several.slots.length).toBeGreaterThan(1);
    expect(several.grid).toBeNull();
  });

  test("an unpinned drop takes no partial fit", () => {
    expect(fitDropOrPartial(cream02322a, { ...open, pinned: false }).grid).toBeNull();
  });

  test("a start not proven to follow another collection's block takes no partial fit", () => {
    const foreign = Array.from({ length: 40 }, (_, i) => 1100 + i * 101);
    const region: DropRegion = {
      start: 1101,
      memberTokens: [0, 1, 2, 3, 6, 7].map((i) => [1101 + i * 404]),
      foreign: foreign.filter((t) => t > 1101),
      readUntil: 9000,
    };
    expect(fitPartialGrid(region, 8).slots).toContain(400);
    expect(fitDropOrPartial(region, { ...open, roster: 8, startProven: false }).grid).toBeNull();
  });
});

describe("startsAfterAnotherBlock", () => {
  test("another collection's mint in the block below proves the start", () => {
    expect(startsAfterAnotherBlock(1101, [1000, 1100])).toBe(true);
    expect(startsAfterAnotherBlock(1101, [1085, 1100])).toBe(true);
  });

  test("separators alone, or a mint further down, do not", () => {
    expect(startsAfterAnotherBlock(1101, [1086, 1098, 1100])).toBe(false);
    expect(startsAfterAnotherBlock(1101, [999, 1100])).toBe(false);
  });
});

describe("partialReadUntil", () => {
  test("reaches the end of the roster at the largest size the first tokens allow", () => {
    expect(partialReadUntil(1000, [1010, 2100, 3050], 24)).toBe(1000 + 24 * 1025 + 5000);
  });

  test("a wrong size cannot pass as the only one because the true end was not read", () => {
    const memberTokens = Array.from({ length: 12 }, (_, i) => [1003 + i * 1003, 1990 + i * 1000]);
    const region = { start: 1000, memberTokens, foreign: [14039, 25001] };
    const firstTokens = memberTokens.map((t) => t[0]!);
    const readUntil = partialReadUntil(1000, firstTokens, 24);
    expect(fitPartialGrid({ ...region, readUntil: 17990 }, 24).slots).toEqual([1003]);
    expect(fitPartialGrid({ ...region, readUntil }, 24).slots).toEqual([1000, 1003]);
  });
});

describe("openDropStep", () => {
  const full = { fitted: true, partial: false, pinned: true, complete: true };

  test("a complete full fit is written and marked", () => {
    expect(openDropStep(full)).toEqual({ action: "write and mark" });
  });

  test("a partial fit is written without a mark", () => {
    expect(openDropStep({ ...full, partial: true, complete: false })).toEqual({ action: "write" });
  });

  test("an unpinned or incomplete full fit changes nothing", () => {
    expect(openDropStep({ ...full, pinned: false })).toEqual({
      action: "none",
      why: "not start-pinned",
    });
    expect(openDropStep({ ...full, complete: false })).toEqual({
      action: "none",
      why: "members still to mint",
    });
    expect(openDropStep({ ...full, fitted: false })).toEqual({ action: "none", why: "no fit" });
  });
});

describe("mergeGridRanges", () => {
  const drop = { start: 1000, end: 1999 };
  const slot = [{ start: 1400, end: 1799 }];

  test("replaces the batches inside the drop and keeps the rest", () => {
    const batches = [
      { start: 500, end: 599 },
      { start: 1300, end: 1650 },
      { start: 3000, end: 3099 },
    ];
    expect(mergeGridRanges(batches, slot, drop, [550, 1500, 3050])).toEqual([
      { start: 500, end: 599 },
      { start: 1400, end: 1799 },
      { start: 3000, end: 3099 },
    ]);
  });

  test("a batch crossing the drop's end keeps its part from the first token past it", () => {
    const batches = [{ start: 1600, end: 2300 }];
    expect(mergeGridRanges(batches, slot, drop, [1700, 2100, 2300])).toEqual([
      { start: 1400, end: 1799 },
      { start: 2100, end: 2300 },
    ]);
  });

  test("a restock after the drop continues after the slot", () => {
    const merged = mergeGridRanges(
      [
        { start: 1400, end: 1500 },
        { start: 3000, end: 3099 },
      ],
      slot,
      drop,
      [1450, 3000],
    );
    expect(serialOf(merged, 3000)).toBe(401);
  });
});

describe("insideDrop", () => {
  const drop = { start: 1000, end: 1999 };

  test("a batch within the drop span is inside", () => {
    expect(insideDrop({ start: 1000, end: 1999 }, drop)).toBe(true);
    expect(insideDrop({ start: 1400, end: 1799 }, drop)).toBe(true);
  });

  test("a batch reaching past either edge is outside", () => {
    expect(insideDrop({ start: 999, end: 1500 }, drop)).toBe(false);
    expect(insideDrop({ start: 1900, end: 2100 }, drop)).toBe(false);
    expect(insideDrop({ start: 3000, end: 3099 }, drop)).toBe(false);
  });
});

const kaede334a: DropRegion = {
  start: 27532650,
  memberTokens: [
    [27532674, 27533115],
    [27533174, 27533612],
    [27533663, 27534149],
    [27534150, 27534646],
  ],
  foreign: [27534650],
  readUntil: 27540000,
};

const dahyun339a: DropRegion = {
  start: 21331821,
  memberTokens: [
    [21331822, 21333170],
    [21333173, 21334518],
  ],
  foreign: [21334524],
  readUntil: 21340000,
};

describe("fitMemberRun", () => {
  test("Cream02 KaeDe fits 500-token slots", () => {
    const { slots, grid } = fitMemberRun(kaede334a);
    expect(slots).toEqual([500]);
    expect(grid?.ranges[2]).toEqual([{ start: 27533650, end: 27534149 }]);
  });

  test("unseen tokens after the last slot are left out, not spread over the slots", () => {
    const { slots, grid } = fitMemberRun(dahyun339a);
    expect(slots).toEqual([1350]);
    expect(grid?.end).toBe(21334520);
    expect(grid?.ranges[1]).toEqual([{ start: 21333171, end: 21334520 }]);
  });

  test("more than 9 tokens before the next foreign token rule a size out", () => {
    expect(fitMemberRun({ ...dahyun339a, foreign: [21334533] }).slots).toEqual([]);
  });

  test("a run token inside the slack rules a size out", () => {
    const memberTokens = [dahyun339a.memberTokens[0]!, [21333173, 21334518, 21334522]];
    expect(fitMemberRun({ ...dahyun339a, memberTokens }).slots).toEqual([]);
  });

  test("a token in a neighbour's slot rules a size out", () => {
    const memberTokens = kaede334a.memberTokens.with(0, [27532674, 27533115, 27533160]);
    expect(fitMemberRun({ ...kaede334a, memberTokens }).slots).not.toContain(500);
  });

  test("every collection needs a token in its slot", () => {
    const memberTokens = kaede334a.memberTokens.with(1, []);
    expect(fitMemberRun({ ...kaede334a, memberTokens }).grid).toBeNull();
  });

  test("more than one fitting size is no grid", () => {
    const region: DropRegion = {
      start: 1000,
      memberTokens: [[1000], [1300]],
      foreign: [1500, 1521],
      readUntil: 2000,
    };
    const { slots, grid } = fitMemberRun(region);
    expect(slots).toEqual([250, 260]);
    expect(grid).toBeNull();
  });

  test("a separator inside a slot splits it", () => {
    const region: DropRegion = {
      start: 1000,
      memberTokens: [
        [1000, 1100],
        [1101, 1200],
      ],
      foreign: [1050, 1201],
      readUntil: 2000,
    };
    expect(fitMemberRun(region).grid?.ranges[0]).toEqual([
      { start: 1000, end: 1049 },
      { start: 1051, end: 1100 },
    ]);
  });
});

describe("rosterComplete", () => {
  test("a drop missing a member that hasn't minted is not complete", () => {
    expect(rosterComplete(2, [3, 3])).toBe(false);
    expect(rosterComplete(23, [24, 12, 24])).toBe(false);
  });

  test("a drop with every member minted is complete", () => {
    expect(rosterComplete(24, [24, 12, 24])).toBe(true);
  });

  test("a subunit drop never is", () => {
    expect(rosterComplete(12, [24, 24])).toBe(false);
  });

  test("the first A drop of a season, with nothing to compare, never is", () => {
    expect(rosterComplete(24, [])).toBe(false);
  });
});
