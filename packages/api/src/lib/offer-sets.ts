import { isWhole, type SetRow, settleSets } from "./list-sets";
import { anyCopyScope, inAnyCopyScope, type ListEntryRef } from "./offer-rules";
import { unique } from "./unique";

type SetAsk = { collectionSlug: string; objektId?: string; setId?: number; kept: boolean };

type SetEntry = { collectionSlug: string; objektId: string | null; setId: number | null };

type SetsVerdict =
  | { ok: true; setIdByAsk: (number | null)[] }
  | { ok: false; objektIds: string[]; collectionSlugs: string[] };

const slugOf = (item: { collectionSlug: string }) => item.collectionSlug;

function tally(slugs: readonly string[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const slug of slugs) counts.set(slug, (counts.get(slug) ?? 0) + 1);
  return counts;
}

const sameTally = (a: ReadonlyMap<string, number>, b: ReadonlyMap<string, number>) =>
  a.size === b.size && [...a].every(([slug, n]) => b.get(slug) === n);

export function splitSets<E extends { setId: number | null }>(entries: readonly E[]) {
  const loose: E[] = [];
  const members: (E & { setId: number })[] = [];
  for (const entry of entries) {
    const { setId } = entry;
    if (setId === null) loose.push(entry);
    else members.push({ ...entry, setId });
  }
  return { loose, members };
}

/**
 * Whether the asks take each set of one list whole or not at all. `entries` are all of that list,
 * whatever was asked for, and `kept` is an objekt the partner put up in the countered offer.
 */
export function checkSets({
  asks,
  entries,
  sets,
  hideSerial,
}: {
  asks: readonly SetAsk[];
  entries: readonly SetEntry[];
  sets: readonly SetRow[];
  hideSerial: boolean;
}): SetsVerdict {
  const known = new Set(sets.map((set) => set.id));
  const setOf = ({ setId }: { setId?: number | null }) =>
    setId != null && known.has(setId) ? setId : null;

  // Where serials are hidden no token is read, here or below: the answer would tell which copy is in a set.
  const setOfToken = new Map(
    hideSerial
      ? []
      : entries.flatMap((entry) =>
          entry.objektId === null ? [] : [[entry.objektId, setOf(entry)] as const],
        ),
  );
  const setIdByAsk = asks.map((ask) =>
    ask.objektId === undefined ? setOf(ask) : (setOfToken.get(ask.objektId) ?? null),
  );

  const refused = new Set<SetAsk>();
  for (const set of sets) {
    const own = asks.filter((_, at) => setIdByAsk[at] === set.id);
    if (own.every((ask) => ask.kept)) continue;
    const members = entries.filter((entry) => entry.setId === set.id);
    const named = new Set(own.flatMap((ask) => ask.objektId ?? []));
    const byName = own.filter((ask) => ask.objektId === undefined);
    const left = members.filter((entry) => entry.objektId === null || !named.has(entry.objektId));
    const covered =
      members.length === set.size && sameTally(tally(left.map(slugOf)), tally(byName.map(slugOf)));
    if (!covered) for (const ask of own) if (!ask.kept) refused.add(ask);
  }

  const inSets = new Set(entries.filter((entry) => setOf(entry) !== null).map(slugOf));
  const askedByToken = new Set(hideSerial ? [] : asks.flatMap((ask) => ask.objektId ?? []));
  const loose = tally(
    entries
      .filter((entry) => setOf(entry) === null && !askedByToken.has(entry.objektId ?? ""))
      .map(slugOf),
  );
  const looseAsks = asks.filter(
    (ask, at) => ask.objektId === undefined && setIdByAsk[at] === null && inSets.has(slugOf(ask)),
  );
  const asked = tally(looseAsks.map(slugOf));
  for (const ask of looseAsks) {
    const slug = slugOf(ask);
    if (asked.get(slug)! > (loose.get(slug) ?? 0)) refused.add(ask);
  }

  if (refused.size === 0) return { ok: true, setIdByAsk };
  const partial = asks.filter((ask) => refused.has(ask));
  return {
    ok: false,
    objektIds: partial.flatMap((ask) => ask.objektId ?? []),
    collectionSlugs: unique(
      partial.flatMap((ask) => (ask.objektId === undefined ? [slugOf(ask)] : [])),
    ),
  };
}

export type SetNeed = { id: number; needs: ReadonlyMap<string, number> };

/**
 * Shares out the copies `left` of each collection. `open` holds the sets that fit; `keptBack` is
 * what the sets not `asked` for keep, once the asked ones took their share.
 */
export function shareCopies(
  left: ReadonlyMap<string, number>,
  sets: readonly SetNeed[],
  asked: ReadonlySet<number>,
): { open: ReadonlySet<number>; keptBack: ReadonlyMap<string, number> } {
  const rest = new Map(left);
  const fits = (from: ReadonlyMap<string, number>, { needs }: SetNeed) =>
    [...needs].every(([slug, n]) => (from.get(slug) ?? 0) >= n);
  const take = ({ needs }: SetNeed) => {
    for (const [slug, n] of needs) rest.set(slug, (rest.get(slug) ?? 0) - n);
  };

  const open = new Set(sets.filter((set) => fits(left, set)).map((set) => set.id));
  for (const set of sets) if (asked.has(set.id)) take(set);
  const keptBack = new Map<string, number>();
  for (const set of sets.toSorted((a, b) => a.id - b.id)) {
    if (asked.has(set.id) || !fits(rest, set)) continue;
    take(set);
    for (const [slug, n] of set.needs) keptBack.set(slug, (keptBack.get(slug) ?? 0) + n);
  }
  return { open, keptBack };
}

type ListedEntry = ListEntryRef & { setId: number | null };

type HeldTokens = ReadonlyMap<string, { slug: string; transferable: boolean }>;

type Shared = {
  sets: readonly SetRow[];
  /** the copies the partner holds at a linked address, by objekt id */
  held: HeldTokens;
  reserved: ReadonlySet<string>;
  /** open any-copy legs of a collection */
  promised: (collectionSlug: string) => number;
};

/** `shareCopies` over one list, whose `entries` are all of it; a set missing an objekt takes no part. */
export function shareOnList({
  entries,
  sets,
  held,
  reserved,
  promised,
  named = new Set(),
  asked = new Set(),
}: Shared & {
  entries: ListedEntry[];
  /** the objekts this offer names */
  named?: ReadonlySet<string>;
  /** the sets this offer asks for */
  asked?: ReadonlySet<number>;
}) {
  const { members } = splitSets(entries);
  const hideSerial = entries.some((entry) => entry.hideSerial);
  const taken = (id: string) => reserved.has(id) || named.has(id);
  const states = settleSets(sets, members, ({ objektId, collectionSlug }) => {
    const copy = objektId === null ? undefined : held.get(objektId);
    return copy !== undefined && copy.transferable && copy.slug === collectionSlug;
  });
  const whole = sets.filter((set) => isWhole(states.get(set.id)!));

  const membersOf = Map.groupBy(members, (member) => member.setId);
  const needs = whole.flatMap(({ id }): SetNeed[] => {
    const own = membersOf.get(id) ?? [];
    // Where serials are hidden, leaving the set out would tell that the taken copy is in it.
    const out = !hideSerial && own.some(({ objektId }) => objektId !== null && taken(objektId));
    return out ? [] : [{ id, needs: tally(own.map(slugOf)) }];
  });

  const scope = anyCopyScope(entries);
  const slugs = new Set(members.map(slugOf));
  const spare = tally(
    [...held].flatMap(([id, { slug, transferable }]) =>
      slugs.has(slug) && transferable && !taken(id) && inAnyCopyScope(scope, { id, slug })
        ? [slug]
        : [],
    ),
  );
  const left = new Map([...slugs].map((slug) => [slug, (spare.get(slug) ?? 0) - promised(slug)]));
  return { whole, ...shareCopies(left, needs, asked) };
}

export type SetShares = {
  /** the entries that are in a set, on any of the lists */
  members: readonly ListedEntry[];
  keptBack: (listSlug: string, collectionSlug: string) => number;
};

/** `shareOnList` for each of the partner's lists that holds a set, for the picker. */
export function shareByList({
  entries,
  sets,
  held,
  reserved,
  promised,
}: Shared & { entries: ListedEntry[] }) {
  const membersOf = Map.groupBy(splitSets(entries).members, (member) => member.listSlug);
  const byList = Map.groupBy(
    entries.filter((entry) => membersOf.has(entry.listSlug)),
    (entry) => entry.listSlug,
  );
  const shares = new Map(
    [...byList].map(([listSlug, own]) => {
      const ids = new Set(membersOf.get(listSlug)!.map((member) => member.setId));
      const here = sets.filter((set) => ids.has(set.id));
      return [
        listSlug,
        shareOnList({ entries: own, sets: here, held, reserved, promised }),
      ] as const;
    }),
  );
  return {
    whole: [...shares.values()].flatMap((share) => share.whole),
    open: new Set([...shares.values()].flatMap((share) => [...share.open])),
    keptBack: (listSlug: string, slug: string) => shares.get(listSlug)?.keptBack.get(slug) ?? 0,
  };
}
