import { ownRatioSumOf, wantsOf } from "../schemas/offer-ask";
import { offersSwaps } from "../schemas/open-to";
import { compareSetSlugs, type SetNameParts, setNameParts } from "../schemas/set-name";
import { FEED_SETS, PREVIEW_LIMIT, SET_TILE_SLUGS, SOLO_PREVIEW_LIMIT } from "../schemas/trade";
import { isWhole, type SetRow, settleSets } from "./list-sets";
import { ruleSamples } from "./rule-samples";
import type { FeedEntry, ListState, Post, TradeList } from "./trade-posts";
import {
  indexFor,
  matchCollections,
  nearOf,
  ruleMatchesOf,
  type SlugIndex,
  type Viewer,
} from "./trade-viewer";
import { unique } from "./unique";

export function highestRatio(entries: readonly FeedEntry[]) {
  let highest: number | undefined;
  for (const { ratio } of entries) {
    if (ratio !== undefined && (highest === undefined || ratio > highest)) highest = ratio;
  }
  return highest;
}

function showsRatio(role: "have" | "want" | "sale", list: Pick<TradeList, "matchHave">) {
  return role === "have" || (role === "want" && list.matchHave);
}

function countByRule(entries: readonly FeedEntry[]) {
  const counts = new Map<number, number>();
  for (const { ruleId } of entries) {
    if (ruleId !== undefined) counts.set(ruleId, (counts.get(ruleId) ?? 0) + 1);
  }
  return counts;
}

export function ruleTiles(
  entries: FeedEntry[],
  index: SlugIndex | null,
  {
    ratios = false,
    beforeFilters = entries,
  }: { ratios?: boolean; beforeFilters?: readonly FeedEntry[] } = {},
) {
  const totals = countByRule(beforeFilters);
  const byRule = new Map<number, { count: number; slugs: string[]; entries: FeedEntry[] }>();
  for (const entry of entries) {
    if (entry.ruleId === undefined) continue;
    const tile = byRule.get(entry.ruleId) ?? { count: 0, slugs: [], entries: [] };
    tile.count += 1;
    tile.entries.push(entry);
    if (index?.has(entry.slug)) tile.slugs.push(entry.slug);
    byRule.set(entry.ruleId, tile);
  }
  return [...byRule]
    .toSorted(([a], [b]) => a - b)
    .map(([ruleId, tile]) => {
      const out: {
        ruleId: number;
        count: number;
        total: number;
        samples: string[];
        matched: number;
        matchedSlugs: string[];
        ratio?: number;
      } = {
        ruleId,
        count: tile.count,
        total: totals.get(ruleId) ?? tile.count,
        samples: ruleSamples(tile.entries, index ? (slug) => index.has(slug) : undefined),
        matched: tile.slugs.length,
        matchedSlugs: tile.slugs.slice(0, RULE_TILE_SLUGS),
      };
      const ratio = ratios ? highestRatio(tile.entries) : undefined;
      if (ratio !== undefined) out.ratio = ratio;
      return out;
    });
}

export const RULE_TILE_SLUGS = 24;

export type SetTile = {
  id: number;
  size: number;
  price?: number;
  asks?: number;
  name: SetNameParts;
  slugs: string[];
  matched: number;
  reprints?: string[];
  ringed?: true;
  near?: number[];
};

const TILE_PLACES_PER_SET = 4;

function rankedSets(
  entries: readonly FeedEntry[],
  index: SlugIndex | null,
  near: SlugIndex | null,
  ratios: boolean,
) {
  const bySet = Map.groupBy(
    entries.filter((entry) => entry.set !== undefined),
    (entry) => entry.set!.id,
  );
  const sets = Array.from(bySet.values(), (members) => {
    const ringed = members.some(({ slug }) => index?.has(slug));
    const rank = ringed ? 2 : members.some(({ slug }) => near?.has(slug)) ? 1 : 0;
    return { set: members[0]!.set!, members, ringed, rank };
  }).toSorted((a, b) => b.rank - a.rank || b.set.id - a.set.id);
  const toTile = ({ set, members, ringed }: (typeof sets)[number]): SetTile => {
    const { id, size, price, asks } = set;
    const byName = members.map((member) => member.slug).toSorted(compareSetSlugs);
    const marked = ringed ? index : near;
    const matches = byName.filter((slug) => marked?.has(slug));
    const tile: SetTile = {
      id,
      size,
      name: setNameParts(byName),
      slugs: [...matches, ...byName.filter((slug) => !marked?.has(slug))],
      matched: matches.length,
    };
    const reprints = reprintSlugs(members);
    if (reprints.length > 0) tile.reprints = reprints;
    if (price !== null) tile.price = price;
    const wants = ratios ? wantsOf({ size, asks, ownRatioSum: ownRatioSumOf(members) }) : null;
    if (wants !== null) tile.asks = wants;
    if (ringed) tile.ringed = true;
    else if (matches.length > 0) {
      tile.near = unique(matches.flatMap((slug) => near?.get(slug) ?? []));
    }
    return tile;
  };
  return { sets, toTile };
}

/** The collections whose every copy among `entries` is a reprint. */
function reprintSlugs(entries: readonly FeedEntry[]) {
  const originals = new Set(entries.filter((entry) => !entry.reprint).map((entry) => entry.slug));
  return unique(entries.map((entry) => entry.slug)).filter((slug) => !originals.has(slug));
}

export function untradeableKey(userId: string, entry: { objektId: string | null; slug: string }) {
  return entry.objektId === null
    ? `${userId}:collection:${entry.slug}`
    : `${userId}:objekt:${entry.objektId}`;
}

export function tradeableEntries<E extends FeedEntry>(
  entries: E[],
  userId: string,
  untradeable: ReadonlySet<string>,
): E[] {
  return entries.filter((entry) => !untradeable.has(untradeableKey(userId, entry)));
}

export function withSets(
  entries: readonly (FeedEntry & { setId: number | null })[],
  rows: readonly SetRow[],
): FeedEntry[] {
  const states = settleSets(rows, entries, () => true);
  return entries.flatMap(({ setId, ...entry }) => {
    const state = setId === null ? undefined : states.get(setId);
    if (!state) return [entry];
    if (!isWhole(state)) return [];
    const { id, size, price, asks } = state;
    return [{ ...entry, set: { id, size, price, asks } }];
  });
}

type PreviewItem = {
  entryId: number;
  slug: string;
  qty: number;
  ringed?: true;
  near?: number[];
  ratio?: number;
  reprint?: true;
};

function stackEntries(entries: FeedEntry[]) {
  const stacks = new Map<string, { newest: FeedEntry; copies: FeedEntry[] }>();
  for (const entry of entries) {
    const stack = stacks.get(entry.slug);
    if (!stack) stacks.set(entry.slug, { newest: entry, copies: [entry] });
    else {
      stack.copies.push(entry);
      if (entry.id > stack.newest.id) stack.newest = entry;
    }
  }
  return [...stacks.values()];
}

function rankedStacks(
  entries: FeedEntry[],
  ringed: SlugIndex | null,
  near: SlugIndex | null,
  ratios: boolean,
) {
  const rank = (slug: string) => (ringed?.has(slug) ? 2 : near?.has(slug) ? 1 : 0);
  const stacks = stackEntries(entries).toSorted(
    (a, b) => rank(b.newest.slug) - rank(a.newest.slug) || b.newest.id - a.newest.id,
  );
  const toItem = ({ newest, copies }: (typeof stacks)[number]): PreviewItem => {
    const item: PreviewItem = { entryId: newest.id, slug: newest.slug, qty: copies.length };
    const at = rank(newest.slug);
    if (at === 2) item.ringed = true;
    else if (at === 1) item.near = [...(near?.get(newest.slug) ?? [])];
    const ratio = ratios ? highestRatio(copies) : undefined;
    if (ratio !== undefined) item.ratio = ratio;
    if (copies.every((copy) => copy.reprint)) item.reprint = true;
    return item;
  };
  return { stacks, toItem };
}

export function previewSide(
  entries: FeedEntry[],
  ringed: SlugIndex | null,
  limit: number = PREVIEW_LIMIT,
  near: SlugIndex | null = null,
  ratios = false,
) {
  const { sets: ranked, toTile } = rankedSets(entries, ringed, near, ratios);
  const sets = ranked.slice(0, FEED_SETS).map(toTile);
  for (const set of sets) {
    set.slugs = set.slugs.slice(0, SET_TILE_SLUGS);
    set.matched = Math.min(set.matched, SET_TILE_SLUGS);
  }
  const places = Math.max(0, limit - sets.length * TILE_PLACES_PER_SET);
  const loose = entries.filter((entry) => entry.set === undefined);
  const { stacks, toItem } = rankedStacks(loose, ringed, near, ratios);
  const side: {
    items: PreviewItem[];
    more: number;
    copyCount: number;
    sets?: SetTile[];
    moreSets?: number;
    setCopies?: number;
  } = {
    items: stacks.slice(0, places).map(toItem),
    more: Math.max(0, stacks.length - places),
    copyCount: entries.length,
  };
  if (sets.length > 0) {
    side.sets = sets;
    side.moreSets = ranked.length - sets.length;
    side.setCopies = entries.length - loose.length;
  }
  return side;
}

export function firstSlug(entries: readonly FeedEntry[]): string | undefined {
  let first: FeedEntry | undefined;
  for (const entry of entries) {
    if (entry.ruleId === undefined && (!first || entry.id > first.id)) first = entry;
  }
  return first?.slug;
}

type PostFilter = {
  slugs: ReadonlySet<string> | null;
  slug: string | null;
  onlyMatches: boolean;
};

function keptWhole(entries: readonly FeedEntry[], keep: (entry: FeedEntry) => boolean) {
  const sets = new Set(entries.filter(keep).flatMap((entry) => entry.set?.id ?? []));
  return entries.filter((entry) => (entry.set ? sets.has(entry.set.id) : keep(entry)));
}

export function assemblePost<L extends TradeList>(
  post: Post<L>,
  entriesOf: (listId: number) => FeedEntry[],
  viewer: Viewer | null,
  filter: PostFilter,
) {
  const roles = (["have", "sale", "want"] as const).flatMap((role) => {
    const list = post[role];
    return list ? [{ role, list, entries: entriesOf(list.id) }] : [];
  });

  if (roles.every(({ entries }) => entries.length === 0)) return null;

  const limit = roles.length === 1 ? SOLO_PREVIEW_LIMIT : PREVIEW_LIMIT;
  const sides = roles.map(({ role, list, entries }) => {
    const index = viewer ? indexFor(role, list, viewer) : null;
    const near = viewer && !filter.onlyMatches ? nearOf(role, list, entries, viewer) : null;
    const isRelated = (entry: FeedEntry) =>
      (filter.slugs === null || filter.slugs.has(entry.slug)) &&
      (filter.slug === null || entry.slug === filter.slug) &&
      (!filter.onlyMatches || (index?.has(entry.slug) ?? false));
    const related = keptWhole(entries, isRelated);
    const ratios = showsRatio(role, list);
    const rules = ruleTiles(related, index, { ratios, beforeFilters: entries });
    const { items, more, sets, moreSets, setCopies } = previewSide(
      related.filter((entry) => entry.ruleId === undefined),
      index,
      Math.max(0, limit - rules.length),
      near?.index ?? null,
      ratios,
    );
    const copyCount = related.length;
    const collectionCount = new Set(entries.map((entry) => entry.slug)).size;
    return {
      role,
      list,
      first: role === "want" ? undefined : firstSlug(entries),
      items,
      more,
      copyCount,
      others: entries.length - related.length,
      collectionCount,
      rules,
      ...(sets && { sets, moreSets, setCopies }),
      near: near ? { verb: near.verb, count: near.slugs.length, listIds: near.listIds } : undefined,
    };
  });
  const drawn = (side: (typeof sides)[number]) =>
    side.items.length + side.more + side.rules.length + (side.sets?.length ?? 0);
  if (sides.every((side) => drawn(side) === 0)) return null;

  if (!viewer) return { sides, match: undefined };
  const matched = roles.map(({ role, list, entries }) => ({
    role,
    swaps: offersSwaps(list),
    entries,
    index: indexFor(role, list, viewer),
  }));
  const youHave = matchCollections(matched.filter((side) => side.role === "want"));
  const youWant = matchCollections(matched.filter((side) => side.role !== "want"));
  return {
    ruleMatches: ruleMatchesOf(
      matched.filter((side) => side.role !== "want"),
      viewer.ruleWant,
    ),
    sides,
    match: {
      youHave: youHave.count,
      youWant: youWant.count,
      haveListIds: youHave.listIds,
      wantListIds: youWant.listIds,
    },
  };
}

export type EntryAsk = { id: number; price: number | null; isQyop: boolean; note: string | null };

export function stackAsk(copies: readonly EntryAsk[]) {
  const ask: { price?: { min: number; max: number }; qyop?: true; notes?: string[] } = {};
  const notes: string[] = [];
  for (const copy of copies.toSorted((a, b) => b.id - a.id)) {
    if (copy.isQyop) ask.qyop = true;
    else if (copy.price !== null) {
      ask.price = ask.price
        ? { min: Math.min(ask.price.min, copy.price), max: Math.max(ask.price.max, copy.price) }
        : { min: copy.price, max: copy.price };
    }
    const note = copy.note?.trim();
    if (note && !notes.includes(note)) notes.push(note);
  }
  if (notes.length > 0) ask.notes = notes;
  return ask;
}

const SIDE_PAGE = 200;

export function fullSide(
  role: "have" | "want" | "sale",
  list: ListState,
  entries: FeedEntry[],
  viewer: Viewer | null,
  { offset = 0, limit = SIDE_PAGE }: { offset?: number; limit?: number } = {},
) {
  const index = viewer ? indexFor(role, list, viewer) : null;
  const near = viewer ? nearOf(role, list, entries, viewer) : null;
  const objekts = entries.filter((entry) => entry.ruleId === undefined);
  const loose = objekts.filter((entry) => entry.set === undefined);
  const ratios = showsRatio(role, list);
  const { sets: ranked, toTile } = rankedSets(objekts, index, near?.index ?? null, ratios);
  const sets = ranked.map(toTile);
  const { stacks, toItem } = rankedStacks(loose, index, near?.index ?? null, ratios);
  const page = stacks.slice(offset, offset + limit);
  const matched = index
    ? new Set(loose.flatMap((entry) => (index.has(entry.slug) ? [entry.slug] : []))).size +
      sets.filter((set) => set.ringed).length
    : 0;
  return {
    items: page.map(toItem),
    copyIds: page.map(({ copies }) => copies.map((copy) => copy.id)),
    more: Math.max(0, stacks.length - offset - page.length),
    nextCursor: offset + page.length < stacks.length ? offset + page.length : undefined,
    copyCount: objekts.length,
    matched,
    near: near ? { verb: near.verb, count: near.slugs.length, listIds: near.listIds } : null,
    ...(offset === 0 && sets.length > 0 && { sets }),
  };
}

export function listMatchesOf(
  role: "have" | "want" | "sale",
  list: ListState,
  entries: FeedEntry[],
  viewer: Viewer,
) {
  const index = indexFor(role, list, viewer);
  const { count, listIds } = matchCollections([{ entries, index }]);
  const { slugs } = matchCollections([
    { entries: entries.filter((entry) => entry.ruleId === undefined), index },
  ]);
  const rules = ruleTiles(entries, index, { ratios: showsRatio(role, list) });
  const near = nearOf(role, list, entries, viewer);
  return {
    slugs,
    count,
    rules: rules.filter((rule) => rule.matched > 0),
    listIds,
    near: near
      ? {
          verb: near.verb,
          slugs: near.slugs,
          listIds: near.listIds,
          listIdsOf: Object.fromEntries(near.slugs.map((slug) => [slug, near.index.get(slug)!])),
        }
      : null,
  };
}
