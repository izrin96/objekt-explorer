type Entry = { entryId: number; slug: string };

export function refreshOpened<T extends Entry>(opened: readonly T[], onPage: readonly T[]): T[] {
  const now = new Map(onPage.map((entry) => [entry.entryId, entry]));
  return opened.map((entry) => now.get(entry.entryId) ?? entry);
}

export function everyCopyOf<T extends Entry>(opened: readonly T[], onPage: readonly T[]): T[] {
  const copies = new Map(
    onPage.filter(({ slug }) => slug === opened[0]?.slug).map((entry) => [entry.entryId, entry]),
  );
  if (copies.size === 0) return [...opened];
  const kept = opened.flatMap(({ entryId }) => copies.get(entryId) ?? []);
  return [...new Set([...kept, ...copies.values()])];
}
