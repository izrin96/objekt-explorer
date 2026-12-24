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

type Numbered = Omit<OffRow, "number" | "slugs">;

/** The viewer's post of that number and whether it is on Trade: another tab may have posted it again. */
export function rowNumbered(
  number: number,
  offRows: readonly OffRow[],
  posts: readonly (Numbered & { number: number; lists: readonly { slug: string }[] })[],
): { row: OffRow; onTrade: boolean } | null {
  const off = offRows.find((row) => row.number === number);
  if (off) return { row: off, onTrade: false };
  const parts = posts.filter((post) => post.number === number);
  if (parts.length === 0) return null;
  const { name, openToOffers } = parts[0]!;
  const slugs = parts.flatMap((post) => post.lists.map((list) => list.slug));
  return { row: { number, name, openToOffers, slugs }, onTrade: true };
}
