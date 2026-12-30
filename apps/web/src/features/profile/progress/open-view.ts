export type OpenSearch = { open?: string; cell?: string };

export type CellKey = { season: string; class: string };

export const OVERALL = "Overall";

export type OpenView = {
  overall: boolean;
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
  const overall = !locked && rows.length > 0 && open?.toLowerCase() === OVERALL.toLowerCase();
  const named = member !== undefined && open?.toLowerCase() === member.toLowerCase();

  return {
    overall,
    member,
    cell: named ? parseCell(cell) : undefined,
    locked: locked && member !== undefined,
    openedByAddress: overall || named,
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
