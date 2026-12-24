import type { ImportResult, ImportRow } from "@repo/api/schemas/list-import";

export function pinToPreview(
  rows: readonly ImportRow[],
  preview: Pick<ImportResult, "onListRows" | "problems" | "pins">,
): ImportRow[] {
  const left = new Set(preview.onListRows);
  for (const { row } of preview.problems) left.add(row);
  const tokenIds = new Map(preview.pins.map(({ row, tokenId }) => [row, tokenId]));
  return rows.flatMap((row) => {
    if (left.has(row.row)) return [];
    const tokenId = tokenIds.get(row.row);
    return tokenId === undefined ? row : { ...row, tokenId };
  });
}
