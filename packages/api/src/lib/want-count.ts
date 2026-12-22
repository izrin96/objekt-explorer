import { WANT_COUNT_MAX } from "../schemas/list";

type WantRow = { id: number; slug: string; ratio: number | null };

const highestRatio = (rows: readonly { ratio: number | null }[]) =>
  rows.reduce<number | null>(
    (highest, { ratio }) => (ratio !== null && ratio > (highest ?? 0) ? ratio : highest),
    null,
  );

/**
 * `rows` come oldest first, and the oldest are the ones kept.
 *
 * An added row copies the newest `createdAt`: it is the same want, not a new one, and a want newer
 * than a hide would alert past that hide.
 */
export function countChange<At>(
  rows: readonly (WantRow & { createdAt: At })[],
  slugs: readonly string[],
  count: number,
) {
  const bySlug = Map.groupBy(rows, (row) => row.slug);
  const missing: string[] = [];
  const removeIds: number[] = [];
  const add: { slug: string; ratio: number | null; createdAt: At }[] = [];
  for (const slug of new Set(slugs)) {
    const held = bySlug.get(slug);
    const newest = held?.at(-1);
    if (!held || !newest) {
      missing.push(slug);
      continue;
    }
    removeIds.push(...held.slice(count).map((row) => row.id));
    const ratio = highestRatio(held);
    for (let n = held.length; n < count; n++)
      add.push({ slug, ratio, createdAt: newest.createdAt });
  }
  return { missing, removeIds, add };
}

export function fitWants(
  slugs: readonly string[],
  held: readonly Omit<WantRow, "id">[],
  skipDups: boolean,
) {
  const bySlug = Map.groupBy(held, (row) => row.slug);
  const counts = new Map([...bySlug].map(([slug, rows]) => [slug, rows.length]));
  const add: { slug: string; ratio: number | null }[] = [];
  let skipped = 0;
  let overLimit = 0;
  for (const slug of slugs) {
    const count = counts.get(slug) ?? 0;
    if (skipDups && count > 0) skipped++;
    else if (count >= WANT_COUNT_MAX) overLimit++;
    else {
      counts.set(slug, count + 1);
      add.push({ slug, ratio: highestRatio(bySlug.get(slug) ?? []) });
    }
  }
  return { add, skipped, overLimit };
}

export function receivedRows(
  legs: readonly { userId: string; slug: string; verifiedAt: number }[],
  rows: readonly { id: number; userId: string; listId: number; slug: string; createdAt: number }[],
) {
  const wantKey = (userId: string, slug: string) => JSON.stringify([userId, slug]);
  const delivered = Map.groupBy(
    legs.toSorted((a, b) => a.verifiedAt - b.verifiedAt),
    (leg) => wantKey(leg.userId, leg.slug),
  );
  const wants = Map.groupBy(
    rows.toSorted((a, b) => a.createdAt - b.createdAt || a.id - b.id),
    (row) => JSON.stringify([row.listId, row.slug]),
  );
  return [...wants.values()].flatMap((left) => {
    const { userId, slug } = left[0]!;
    let taken = 0;
    for (const leg of delivered.get(wantKey(userId, slug)) ?? []) {
      const oldest = left[taken];
      if (oldest && oldest.createdAt < leg.verifiedAt) taken++;
    }
    return left.slice(0, taken).map((row) => row.id);
  });
}

export function firstCollections<Entry extends { collectionSlug: string | null }>(
  entries: readonly Entry[],
  limit: number,
) {
  const seen = new Map<string | null, Entry>();
  for (const entry of entries) {
    if (seen.size === limit) break;
    if (!seen.has(entry.collectionSlug)) seen.set(entry.collectionSlug, entry);
  }
  return [...seen.values()];
}
