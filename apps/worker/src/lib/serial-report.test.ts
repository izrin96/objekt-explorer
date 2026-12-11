import { describe, expect, test } from "bun:test";

import { describeMoves } from "./serial-report";

const rows = [
  { id: "10", serial: 5 },
  { id: "11", serial: 6 },
  { id: "12", serial: 0 },
  { id: "13", serial: 9 },
];

describe("describeMoves", () => {
  test("no updates reads as no change", () => {
    expect(describeMoves(rows, [])).toEqual({ moved: 0, fresh: 0, text: "no change" });
  });

  test("a serial already shown counts as moved, a serial of 0 as new", () => {
    const result = describeMoves(rows, [
      { id: "10", newSerial: 6 },
      { id: "11", newSerial: 9 },
      { id: "12", newSerial: 10 },
    ]);
    expect(result.moved).toBe(2);
    expect(result.fresh).toBe(1);
    expect(result.text).toBe("2 shown serial(s) move by 1..3, 1 new (10 5→6, 11 6→9, 12 0→10)");
  });

  test("only new serials give no range", () => {
    expect(describeMoves(rows, [{ id: "12", newSerial: 7 }]).text).toBe(
      "0 shown serial(s) move, 1 new (12 0→7)",
    );
  });

  test("a move down shows a negative range, and the sample is cut", () => {
    const result = describeMoves(
      rows,
      [
        { id: "10", newSerial: 4 },
        { id: "11", newSerial: 5 },
        { id: "13", newSerial: 7 },
      ],
      2,
    );
    expect(result.text).toBe("3 shown serial(s) move by -2..-1, 0 new (10 5→4, 11 6→5, …)");
  });

  test("an update for an unknown objekt counts as new", () => {
    expect(describeMoves(rows, [{ id: "99", newSerial: 1 }])).toMatchObject({ moved: 0, fresh: 1 });
  });
});
