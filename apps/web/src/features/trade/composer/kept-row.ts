export type OffRow = {
  number: number;
  name: string | null;
  openToOffers: boolean | null;
  slugs: readonly string[];
};

type Picks = { have: string | null; sale: string | null; want: string | null };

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

export function nameToSend(
  typed: string | null,
  shown: { row: OffRow; send: boolean } | null,
  editing: boolean,
): string | null | undefined {
  if (typed !== null) return typed.trim() || null;
  if (editing || !shown?.send || shown.row.name === null) return undefined;
  return shown.row.name;
}
