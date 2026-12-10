export type MintedToken = { id: number; collectionId: string | null };
export type StoredRange = { collectionId: string; start: number; end: number };

export function driftCandidates(
  tokens: MintedToken[],
  ranges: StoredRange[],
): Map<string, number[]> {
  const sorted = ranges.toSorted((a, b) => a.start - b.start);
  const reach: number[] = [];
  for (const [i, range] of sorted.entries()) {
    reach.push(Math.max(range.end, i > 0 ? reach[i - 1]! : -Infinity));
  }
  const candidates = new Map<string, Set<number>>();

  for (const token of tokens) {
    if (token.collectionId === null) continue;
    let lo = 0;
    let hi = sorted.length - 1;
    let at = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (sorted[mid]!.start <= token.id) {
        at = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    for (let i = at; i >= 0 && reach[i]! >= token.id; i--) {
      const range = sorted[i]!;
      if (range.end >= token.id && range.collectionId !== token.collectionId) {
        const foreign = candidates.get(range.collectionId) ?? new Set();
        foreign.add(token.id);
        candidates.set(range.collectionId, foreign);
      }
    }
  }
  return new Map([...candidates].map(([id, foreign]) => [id, [...foreign].sort((a, b) => a - b)]));
}

export function onlyTriedTokens(current: number[], tried: ReadonlySet<number>): boolean {
  return current.every((token) => tried.has(token));
}
