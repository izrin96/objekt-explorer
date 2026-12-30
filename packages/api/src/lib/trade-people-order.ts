import type { ObjektVersion } from "@repo/lib/reprint";

import type { BrowseMatchMode, PeopleCursor, PostType } from "../schemas/trade";
import type { PostTag } from "../schemas/trade-post";

export const EXTRA_PEOPLE_READS = 3;

export function readBudget(extra: number) {
  let left = extra;
  return {
    allow(first: boolean) {
      if (first) return true;
      if (left <= 0) return false;
      left -= 1;
      return true;
    },
  };
}

export type ReadBudget = ReturnType<typeof readBudget>;

/**
 * `examined` is the last row read, kept or emptied, so the next page starts past a run of sold-out people;
 * `dry` only when the rows ran out, never because the budget did.
 */
export async function readBatches<R, K>({
  need,
  budget,
  fetch,
  load,
}: {
  need: number;
  budget: ReadBudget;
  fetch: (limit: number) => Promise<{ rows: R[]; exhausted: boolean }>;
  load: (rows: R[]) => Promise<K[]>;
}): Promise<{ taken: K[]; examined: R | undefined; dry: boolean }> {
  const taken: K[] = [];
  let examined: R | undefined;
  let exhausted = false;
  let first = true;
  while (taken.length < need && !exhausted && budget.allow(first)) {
    first = false;
    const { rows, exhausted: done } = await fetch(need - taken.length);
    exhausted = done;
    taken.push(...(await load(rows)));
    examined = rows.at(-1) ?? examined;
  }
  return { taken, examined, dry: exhausted };
}

export const ORDER_LIMIT = 2000;

export type OrderSection = "mutual" | "oneWay";

/** `rank` is the place in the One way ranking, for a person who leaves Can swap. */
export type OrderEntry = { id: string; section?: OrderSection; rank?: number };

type PeopleKeyset = Pick<PeopleCursor, "bumpedAt" | "userId">;

export type PeopleOrder = { people: OrderEntry[]; more?: { after?: PeopleKeyset } };

/**
 * One people order from its sections in order: a person keeps the first place they are given,
 * the `lead` is left out, and no more than `limit` are kept. `capped` says whether any were cut.
 */
export function buildPeopleOrder(
  sections: { section?: OrderSection; people: Omit<OrderEntry, "section">[] }[],
  lead: string | undefined,
  limit: number = ORDER_LIMIT,
): { people: OrderEntry[]; capped: boolean } {
  const seen = new Set<string>(lead ? [lead] : []);
  const people: OrderEntry[] = [];
  for (const { section, people: entries } of sections) {
    for (const entry of entries) {
      if (seen.has(entry.id)) continue;
      if (people.length >= limit) return { people, capped: true };
      seen.add(entry.id);
      people.push(section ? { ...entry, section } : entry);
    }
  }
  return { people, capped: false };
}

/**
 * The section for a person's kept posts: Can swap needs a WTT post among them, since a filter can
 * empty the one they were ranked by. None when no post is kept.
 */
export function sectionOf(
  ranked: OrderSection | undefined,
  posts: readonly { tags: readonly PostTag[] }[],
): OrderSection | undefined {
  if (posts.length === 0) return undefined;
  const swaps = posts.some((post) => post.tags.includes("wtt"));
  return ranked === "mutual" && swaps ? "mutual" : "oneWay";
}

function moveToOneWay(people: OrderEntry[], ids: ReadonlySet<string>): OrderEntry[] {
  const moved = people
    .filter((entry) => ids.has(entry.id))
    .map((entry) => ({ ...entry, section: "oneWay" as const }));
  const stay = people.filter((entry) => !ids.has(entry.id));
  return [
    ...stay.filter((entry) => entry.section === "mutual"),
    ...stay
      .filter((entry) => entry.section === "oneWay")
      .concat(moved)
      .toSorted((a, b) => (a.rank ?? 0) - (b.rank ?? 0)),
    ...stay.filter((entry) => !entry.section),
  ];
}

export function nextSlice(people: readonly OrderEntry[], at: number, limit: number) {
  return people.slice(at, at + limit);
}

export function resumeAt(
  people: readonly OrderEntry[],
  cursor: Pick<PeopleCursor, "userId" | "at">,
): number {
  const found = people.findIndex((entry) => entry.id === cursor.userId);
  if (found !== -1) return found + 1;
  return cursor.at;
}

export type OrderRow = OrderEntry & { bumpedAt?: string };

/** `position` counts every person read, so it is the next page's `at`. */
export function orderReader(
  order: PeopleOrder,
  start: number,
  cursor: PeopleKeyset | undefined,
  fetchMore: (after: PeopleKeyset | undefined, limit: number) => Promise<PeopleKeyset[]>,
) {
  const { more } = order;
  let { people } = order;
  let at = start;
  let from = start;
  let after = start > people.length ? cursor : more?.after;
  return {
    position: () => at,
    people: () => people,
    /**
     * Moves people of the last batch from Can swap to their places in One way. The batch comes
     * back without those whose place is further on: a later batch reads them again.
     */
    toOneWay(ids: ReadonlySet<string>): { rows: OrderRow[]; exhausted: boolean } {
      const last = people.slice(0, at).findLast((entry) => !ids.has(entry.id));
      people = moveToOneWay(people, ids);
      at = last ? people.indexOf(last) + 1 : 0;
      while (at < people.length && ids.has(people[at]!.id)) at += 1;
      return { rows: people.slice(from, at), exhausted: at >= people.length && !more };
    },
    async fetch(limit: number): Promise<{ rows: OrderRow[]; exhausted: boolean }> {
      if (at < people.length) {
        const rows = nextSlice(people, at, limit);
        from = at;
        at += rows.length;
        return { rows, exhausted: at >= people.length && !more };
      }
      if (!more) return { rows: [], exhausted: true };
      const found = await fetchMore(after, limit);
      at += found.length;
      after = found.at(-1) ?? after;
      return {
        rows: found.map((row) => ({ id: row.userId, bumpedAt: row.bumpedAt })),
        exhausted: found.length < limit,
      };
    },
  };
}

/** The same filters give the same fingerprint in any key or value order. */
export function ordersFingerprint(filters: {
  facets: Record<string, readonly string[]>;
  type: PostType;
  slug: string | null;
  mode: BrowseMatchMode;
  listId: number | null;
  lead: string | null;
  version?: ObjektVersion;
}) {
  const facets = Object.entries(filters.facets)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([key, values]) => [key, values.toSorted((a, b) => a.localeCompare(b))]);
  const { type, slug, mode, listId, lead, version } = filters;
  return (
    new Bun.CryptoHasher("sha1")
      // JSON leaves an absent version out, so orders stored without one still match
      .update(JSON.stringify({ facets, type, slug, mode, listId, lead, version }))
      .digest("hex")
  );
}
