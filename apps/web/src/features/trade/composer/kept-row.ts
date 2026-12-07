/** A post of the viewer's off Trade, from `trade.myDrafts`: its lists' slugs, lead first. */
export type OffRow = {
  number: number;
  name: string | null;
  openToOffers: boolean | null;
  slugs: readonly string[];
};

type Picks = { have: string | null; sale: string | null; want: string | null };

/**
 * The off-Trade row a new post (Continue, Post again, or a post following lists) lands on, as the
 * server keeps one: the row the post's lead leads; else, for a lead in no row, the row its want
 * list leads; else, for a want list posted alone whose pair is kept, the row it sits in as the want
 * side, which its partner leads. Null when the post is a new row. Edit post always keeps its own.
 */
export function keptRow(rows: readonly OffRow[], picks: Picks, pairKept: boolean): OffRow | null {
  const offer = picks.sale ?? picks.have;
  const lead = offer ?? picks.want;
  if (lead === null) return null;
  const led = rows.find((row) => row.slugs[0] === lead);
  if (led) return led;
  if (offer !== null && picks.want !== null) {
    return rows.find((row) => row.slugs[0] === picks.want) ?? null;
  }
  if (offer === null && pairKept) {
    return rows.find((row) => row.slugs.length > 1 && row.slugs.includes(lead)) ?? null;
  }
  return null;
}

/**
 * The row whose name and Want item a new post shows, and whether Post must send that name. The
 * kept row shows its own and sends nothing, so the server keeps it. With no kept row, Post again's
 * row (`held`, read when the page opened) shows and sends its name only once it has ended, a
 * dropped side having taken it out, since its name then belongs to no row; a held row that still
 * stands keeps its name, and the new row starts unnamed.
 */
export function shownRow(
  rows: readonly OffRow[],
  picks: Picks,
  pairKept: boolean,
  held: OffRow | null,
): { row: OffRow; send: boolean } | null {
  const kept = keptRow(rows, picks, pairKept);
  if (kept) return { row: kept, send: false };
  if (held && !rows.some((row) => row.number === held.number)) return { row: held, send: true };
  return null;
}

/**
 * The `name` Post or Save sends: typed text, trimmed, an emptied field clearing it; else the shown
 * row's name only when `shownRow` says so; else nothing, which keeps the stored name.
 */
export function nameToSend(
  typed: string | null,
  shown: { row: OffRow; send: boolean } | null,
  editing: boolean,
): string | null | undefined {
  if (typed !== null) return typed.trim() || null;
  if (editing || !shown?.send || shown.row.name === null) return undefined;
  return shown.row.name;
}
