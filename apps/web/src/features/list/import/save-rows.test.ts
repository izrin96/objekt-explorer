import { expect, test } from "bun:test";

import { pinToPreview } from "./save-rows";

const pin = (row: number, tokenId: string) => ({
  row,
  tokenId,
  serial: 1,
  serialEstimated: false,
});

test("rows already on the list or with a problem are not sent", () => {
  const rows = [2, 3, 4].map((row) => ({ row, slug: "a" }));
  expect(
    pinToPreview(rows, { onListRows: [2], problems: [{ row: 4, reason: "not_held" }], pins: [] }),
  ).toEqual([{ row: 3, slug: "a" }]);
});

test("a row is pinned to the copy the preview chose, and keeps its values", () => {
  const rows = [
    { row: 2, slug: "a", price: 5 },
    { row: 3, slug: "a", serial: 7, note: "x" },
    { row: 4, tokenId: "9" },
  ];
  expect(
    pinToPreview(rows, { onListRows: [], problems: [], pins: [pin(2, "11"), pin(3, "12")] }),
  ).toEqual([
    { row: 2, slug: "a", price: 5, tokenId: "11" },
    { row: 3, slug: "a", serial: 7, note: "x", tokenId: "12" },
    { row: 4, tokenId: "9" },
  ]);
});
