export type PinCandidate = { id: string; slug: string; start: number; end: number };
export type ConfirmedToken = {
  slug: string;
  tokenId: string | number;
  objektNo: number;
  settled?: boolean;
};

export function pinnedByConfirmed(
  candidates: PinCandidate[],
  confirmed: ConfirmedToken[],
  ownTokens: ReadonlySet<number> = new Set(),
) {
  const bySlug = new Map<string, { tokenId: number; objektNo: number; settled: boolean }[]>();
  for (const c of confirmed) {
    const token = { tokenId: Number(c.tokenId), objektNo: c.objektNo, settled: c.settled ?? true };
    if (ownTokens.has(token.tokenId)) continue;
    const list = bySlug.get(c.slug);
    if (list) list.push(token);
    else bySlug.set(c.slug, [token]);
  }
  const ids: string[] = [];
  for (const c of candidates) {
    const inBatch = (bySlug.get(c.slug) ?? []).filter(
      (t) => t.tokenId >= c.start && t.tokenId <= c.end,
    );
    if (!inBatch.some((t) => t.settled)) continue;
    if (new Set(inBatch.map((t) => t.objektNo - t.tokenId)).size === 1) ids.push(c.id);
  }
  return ids;
}

export function exactByOwnRead(
  reads: { tokenId: string; objektNo: number }[],
  rows: { id: string; serial: number; postCutoff: boolean; online: boolean }[],
) {
  const shown = new Map(rows.map((r) => [r.id, r] as const));
  return reads.flatMap((read) => {
    const row = shown.get(read.tokenId);
    return row?.postCutoff && row.online && row.serial === read.objektNo ? [read.tokenId] : [];
  });
}
