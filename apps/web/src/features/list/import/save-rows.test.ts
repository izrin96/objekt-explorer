import { expect, test } from "bun:test";

import { planImport } from "@repo/api/lib/list-import";
import { importEntriesInputSchema, type ImportRow } from "@repo/api/schemas/list-import";

import { importInput, pinToPreview, savedCounts } from "./save-rows";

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

test("a version whose ask comes from two rows is saved as the preview showed it", () => {
  const rows: ImportRow[] = [
    { row: 2, slug: "a", price: 6, version: "reprint" },
    { row: 3, slug: "a", note: "mint", version: "reprint" },
  ];
  const plan = (sent: ImportRow[]) =>
    planImport(
      { listType: "sale", ratio: null, post: null },
      sent,
      { bound: false, slugs: new Set(["a"]), slugByToken: new Map(), versioned: new Set(["a"]) },
      [{ id: 1, collectionSlug: "a", objektId: null, price: 5, version: "reprint" }],
    );
  const preview = plan(rows);
  const sent = pinToPreview(rows, { ...preview, pins: [] });

  expect(sent).toEqual(rows);
  expect(plan(sent).asks).toEqual(preview.asks);
  expect(savedCounts(sent, { added: 0, repriced: preview.repriced })).toEqual({
    added: 0,
    updated: 1,
    fewer: 0,
  });
});

test("an old server's result, without repriced, counts as before", () => {
  const rows = [2, 3, 4].map((row) => ({ row, slug: "a" }));
  expect(savedCounts(rows, { added: 2 })).toEqual({ added: 2, updated: 0, fewer: 1 });
});

test("what is sent asks the server to change prices too", () => {
  const sent = importInput("list", [{ row: 2, slug: "a", price: 5 }]);
  expect(importEntriesInputSchema.parse(sent)).toEqual({
    slug: "list",
    rows: [{ row: 2, slug: "a", price: 5 }],
    reprices: true,
  });
});
