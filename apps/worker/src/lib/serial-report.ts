export type SerialMoves = { moved: number; fresh: number; text: string };

export function describeMoves(
  rows: readonly { id: string; serial: number }[],
  updates: readonly { id: string; newSerial: number }[],
  sample = 3,
): SerialMoves {
  const serialOf = new Map(rows.map((o) => [o.id, o.serial] as const));
  const moves = updates.map((u) => ({ ...u, old: serialOf.get(u.id) ?? 0 }));
  const deltas = moves.filter((m) => m.old > 0).map((m) => m.newSerial - m.old);
  const fresh = moves.length - deltas.length;
  if (moves.length === 0) return { moved: 0, fresh: 0, text: "no change" };

  const range = deltas.length > 0 ? ` by ${Math.min(...deltas)}..${Math.max(...deltas)}` : "";
  const shown = moves.slice(0, sample).map((m) => `${m.id} ${m.old}→${m.newSerial}`);
  if (moves.length > sample) shown.push("…");
  return {
    moved: deltas.length,
    fresh,
    text: `${deltas.length} shown serial(s) move${range}, ${fresh} new (${shown.join(", ")})`,
  };
}

type Range = { start: number; end: number };

// `closed` is the result of closing alone: its change in reserved tokens is the gap, whatever a
// grid then does to it.
export function describeClosedGap(stored: Range[], closed: Range[], next: Range[]) {
  const size = (list: Range[]) => list.reduce((n, r) => n + r.end - r.start + 1, 0);
  const text = (list: Range[]) => list.map((r) => `${r.start}-${r.end}`);
  const before = text(stored);
  const after = text(next);
  const listed = (ranges: string[], other: string[]) =>
    ranges.filter((r) => !other.includes(r)).join(", ") || "none";
  return `gap of ${size(closed) - size(stored)}, ranges ${listed(before, after)} → ${listed(after, before)}`;
}
