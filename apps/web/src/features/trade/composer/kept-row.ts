export type OffRow = {
  number: number;
  name: string | null;
  openToOffers: boolean | null;
  slugs: readonly string[];
};

type Picks = { have: string | null; sale: string | null; want: string | null };

export function keptRow(
  rows: readonly OffRow[],
  picks: Picks,
  pairKept: boolean,
  offerPaired: boolean,
): OffRow | null {
  const offer = picks.sale ?? picks.have;
  const lead = offer ?? picks.want;
  if (lead === null) return null;
  const led = rows.find((row) => row.slugs[0] === lead);
  if (led) return led;
  if (offer !== null && picks.want !== null) {
    if (offerPaired) return null;
    return rows.find((row) => row.slugs[0] === picks.want) ?? null;
  }
  if (offer === null && pairKept) {
    return rows.find((row) => row.slugs.length > 1 && row.slugs.includes(lead)) ?? null;
  }
  return null;
}

export function endedRows(
  rows: readonly OffRow[],
  picks: Picks,
  keepsPair: boolean,
  landsOn: number | null,
): OffRow[] {
  const picked = [picks.have, picks.sale, picks.want];
  const wantBringsPair = keepsPair && picks.have === null && picks.sale === null;
  return rows.filter(
    (row) =>
      row.number !== landsOn &&
      row.slugs.some((slug, at) => (at === 0 || wantBringsPair) && picked.includes(slug)),
  );
}

type Numbered = Omit<OffRow, "number" | "slugs">;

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
