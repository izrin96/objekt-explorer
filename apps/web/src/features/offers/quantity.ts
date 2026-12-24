import type { CandidateItem } from "@repo/api/schemas/offer";

type Counted = { key: string; count?: number; skip?: readonly string[] };

export const countOf = (pick: { count?: number }) => pick.count ?? 1;

export const totalOf = (picks: Iterable<{ count?: number }>) => {
  let total = 0;
  for (const pick of picks) total += countOf(pick);
  return total;
};

type Held = { collectionSlug: string; objektId: string | null; setId?: number };

/** `copies` are the loose ones, so a pick of a set takes none of them. */
export function copiesLeft(picks: Iterable<Held>, slug: string, copies: number) {
  let named = 0;
  for (const pick of picks) {
    if (pick.setId === undefined && pick.objektId !== null && pick.collectionSlug === slug) {
      named += 1;
    }
  }
  return Math.max(0, copies - named);
}

export function anyTop(
  item: Pick<CandidateItem, "collectionSlug" | "copies" | "bySerial" | "hidden">,
  picks: Iterable<Held & { count?: number }>,
) {
  const copies = item.copies ?? 1;
  const hidden = item.hidden ?? (item.bySerial ? 0 : copies);
  const list = [...picks];
  const held = list.find(
    (pick) =>
      pick.setId === undefined &&
      pick.objektId === null &&
      pick.collectionSlug === item.collectionSlug,
  );
  const left = copiesLeft(list, item.collectionSlug, copies);
  const top = Math.min(hidden > 0 ? hidden : 1, left);
  return Math.max(top, held ? countOf(held) : 0);
}

export function byCollection<
  P extends { collectionSlug: string; objektId: string | null; serial: number | null },
>(picks: readonly P[]): P[] {
  const groups = new Map<string, P[]>();
  for (const pick of picks) {
    const group = groups.get(pick.collectionSlug);
    if (group) group.push(pick);
    else groups.set(pick.collectionSlug, [pick]);
  }
  const rank = (pick: P) => (pick.objektId === null ? -1 : (pick.serial ?? Infinity));
  return [...groups.values()].flatMap((group) => group.toSorted((a, b) => rank(a) - rank(b)));
}

export function withCount<P extends Counted>(
  selection: ReadonlyMap<string, P>,
  pick: P,
  count: number,
  max: number,
  limit: number,
): Map<string, P> {
  const next = new Map(selection);
  const held = selection.get(pick.key);
  const current = held ? countOf(held) : 0;
  const room = current + limit - totalOf(selection.values());
  const capped = count > current ? Math.max(current, Math.min(count, max, room)) : count;
  if (capped <= 0) next.delete(pick.key);
  else next.set(pick.key, { ...(held ?? pick), count: capped });
  return next;
}

export function takeOut<P extends Counted>(
  picks: readonly P[],
  shown: Counted & { replaces?: string },
): P[] {
  const key = shown.replaces ?? shown.key;
  return picks.flatMap((pick) => {
    if (pick.key !== key) return [pick];
    const left = countOf(pick) - countOf(shown);
    if (left <= 0) return [];
    return [
      shown.replaces
        ? { ...pick, count: left, skip: [...(pick.skip ?? []), shown.key] }
        : { ...pick, count: left },
    ];
  });
}

export function takeOutAll<P extends Counted>(
  picks: readonly P[],
  shown: readonly (Counted & { replaces?: string })[],
): P[] {
  return shown.reduce<P[]>((left, row) => takeOut(left, row), [...picks]);
}

export function takeOutAdded<P extends Counted>(picks: readonly P[], added: ReadonlySet<string>) {
  const taken = picks.filter((pick) => added.has(pick.key));
  return { taken, left: takeOutAll(picks, taken) };
}

export function putBack<P extends Counted>(picks: readonly P[], taken: readonly P[]): P[] {
  const held = new Set(picks.map((pick) => pick.key));
  return [...taken.filter((pick) => !held.has(pick.key)), ...picks];
}

export function groupRows<T>(items: readonly T[], keyOf: (item: T) => string) {
  const rows = new Map<string, { key: string; item: T; count: number }>();
  for (const item of items) {
    const key = keyOf(item);
    const row = rows.get(key);
    if (row) row.count += 1;
    else rows.set(key, { key, item, count: 1 });
  }
  return [...rows.values()];
}

export function mergeCounts<P extends Counted>(picks: readonly P[]): P[] {
  const merged = new Map<string, P>();
  for (const pick of picks) {
    const held = merged.get(pick.key);
    merged.set(pick.key, held ? { ...held, count: countOf(held) + countOf(pick) } : pick);
  }
  return [...merged.values()];
}
