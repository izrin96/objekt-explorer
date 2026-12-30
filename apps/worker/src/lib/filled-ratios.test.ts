import { describe, expect, test } from "bun:test";

import { filledRatios } from "./filled-ratios";

describe("filledRatios", () => {
  test("reads back what a run recorded", () => {
    const rows = [
      { id: 1000001, give: 1, get: 3 },
      { id: 1000002, give: 2, get: 1 },
    ];
    expect(filledRatios(`${JSON.stringify(rows)}\n`)).toEqual(rows);
    expect(filledRatios("[]")).toEqual([]);
  });

  test("refuses a file that is not a record, whole", () => {
    for (const text of [
      '{"id":1,"give":1,"get":3}',
      '[{"id":1,"give":1}]',
      '[{"id":1,"give":1,"get":3},{"id":"2","give":1,"get":3}]',
      '[{"id":1,"give":0,"get":3}]',
      "[null]",
    ]) {
      expect(() => filledRatios(text)).toThrow("not a record of filled posts");
    }
  });
});
