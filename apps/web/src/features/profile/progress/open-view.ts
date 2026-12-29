export type OpenSearch = { open?: string; cell?: string };

export type CellKey = { season: string; class: string };

export type OpenView = {
  member: string | undefined;
  cell: CellKey | undefined;
  locked: boolean;
  openedByAddress: boolean;
};

export function openView(
  { open, cell }: OpenSearch,
  rows: readonly { member: string }[],
  picked: readonly string[] = [],
): OpenView {
  const names = new Set(picked.map((name) => name.toLowerCase()));
  const locked = names.size === 1;
  const wanted = locked ? [...names][0] : open?.toLowerCase();
  const member = rows.find((row) => row.member.toLowerCase() === wanted)?.member;
  const openedByAddress = member !== undefined && open?.toLowerCase() === member.toLowerCase();

  return {
    member,
    cell: openedByAddress ? parseCell(cell) : undefined,
    locked: locked && member !== undefined,
    openedByAddress,
  };
}

export function formatCell({ season, class: className }: CellKey): string {
  return `${season}-${className}`;
}

// no season name has a hyphen, so the first one ends it
function parseCell(cell: string | undefined): CellKey | undefined {
  const at = cell?.indexOf("-") ?? -1;
  if (cell === undefined || at < 0) return undefined;
  return { season: cell.slice(0, at), class: cell.slice(at + 1) };
}
