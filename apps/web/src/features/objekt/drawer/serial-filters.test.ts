import { describe, expect, test } from "bun:test";

import { fittingSerials, SERIAL_STATUSES, tallySerials } from "./serial-filters";

// 5: one spun, one not. 7: both spun. 8: untransferable and transferable. 9 and 10: RS.
const tallies = tallySerials({
  serials: [4, 5, 5, 6, 7, 7, 8, 8, 9, 10],
  spun: [5, 7, 7, 10],
  untransferable: [6, 8],
  reprints: [9, 10],
});

const byStatus = (version: "all" | "original" | "reprint") =>
  Object.fromEntries(
    SERIAL_STATUSES.map((status) => [status, fittingSerials(tallies, status, version)]),
  );

describe("fittingSerials", () => {
  test("lists a repeated serial once, under each status one of its copies has", () => {
    expect(byStatus("all")).toEqual({
      all: [4, 5, 6, 7, 8, 9, 10],
      transferable: [4, 5, 8, 9],
      untransferable: [6, 8],
      kept: [4, 5, 6, 8, 9],
      spun: [5, 7, 10],
    });
  });

  test("applies status and version together", () => {
    expect(byStatus("reprint")).toEqual({
      all: [9, 10],
      transferable: [9],
      untransferable: [],
      kept: [9],
      spun: [10],
    });
    expect(byStatus("original")).toEqual({
      all: [4, 5, 6, 7, 8],
      transferable: [4, 5, 8],
      untransferable: [6, 8],
      kept: [4, 5, 6, 8],
      spun: [5, 7],
    });
  });

  test("is empty for a collection with no serials", () => {
    const none = tallySerials({ serials: [], spun: [], untransferable: [], reprints: [] });
    expect(fittingSerials(none, "all", "all")).toEqual([]);
  });
});
