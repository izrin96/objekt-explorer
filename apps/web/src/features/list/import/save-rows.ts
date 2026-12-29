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

/** Preview and save both send this: without `reprices` the server changes no price. */
export const importInput = (slug: string, rows: ImportRow[]) => ({ slug, rows, reprices: true });

export function savedCounts(
  rows: readonly ImportRow[],
  { added, repriced = [] }: Pick<ImportResult, "added" | "repriced">,
) {
  const repricedRows = repriced.reduce((total, version) => total + version.rows.length, 0);
  return { added, updated: repriced.length, fewer: rows.length - added - repricedRows };
}
