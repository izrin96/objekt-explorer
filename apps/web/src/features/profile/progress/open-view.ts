export type OpenSearch = { open?: string; cell?: string };

export type CellKey = { season: string; class: string };

export type OpenView = {
  member: string | undefined;
  cell: CellKey | undefined;
  /** The Member filter holds this member open, so their row can't close it. */
  locked: boolean;
};

/** Which listed member is open and which of their cells the address asks for. */
export function openView(
  { open, cell }: OpenSearch,
  rows: readonly { member: string }[],
  picked: readonly string[] = [],
): OpenView {
  const names = new Set(picked.map((name) => name.toLowerCase()));
  const locked = names.size === 1;
  const wanted = locked ? [...names][0] : open?.toLowerCase();
  const member = rows.find((row) => row.member.toLowerCase() === wanted)?.member;
  const named = member !== undefined && open?.toLowerCase() === member.toLowerCase();

  return {
    member,
    cell: named ? splitCell(cell) : undefined,
    locked: locked && member !== undefined,
  };
}

// no season name has a hyphen, so the first one ends it
function splitCell(cell: string | undefined): CellKey | undefined {
  const at = cell?.indexOf("-") ?? -1;
  if (cell === undefined || at < 0) return undefined;
  return { season: cell.slice(0, at), class: cell.slice(at + 1) };
}
