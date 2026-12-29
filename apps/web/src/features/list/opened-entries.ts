type Entry = { entryId: number; slug: string };

export function refreshOpened<T extends Entry>(opened: readonly T[], onPage: readonly T[]): T[] {
  const now = new Map(onPage.map((entry) => [entry.entryId, entry]));
  return opened.map((entry) => now.get(entry.entryId) ?? entry);
}

export function everyCopyOf<T extends Entry>(
  opened: readonly T[],
  onPage: readonly T[],
  keyOf: (entry: T) => string = (entry) => entry.slug,
): T[] {
  // the opened card's version may have been set since it was opened
  const lead = refreshOpened(opened, onPage).find((entry) => onPage.includes(entry)) ?? opened[0];
  const key = lead && keyOf(lead);
  const copies = new Map(
    onPage.filter((entry) => keyOf(entry) === key).map((entry) => [entry.entryId, entry]),
  );
  if (copies.size === 0) return [...opened];
  const kept = opened.flatMap(({ entryId }) => copies.get(entryId) ?? []);
  return [...new Set([...kept, ...copies.values()])];
}
