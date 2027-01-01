import { type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { ownRatioSumOf, wantsOf } from "../schemas/offer-ask";
import { offersSwaps } from "../schemas/open-to";
import { compareSetSlugs, type SetNameParts, setNameParts } from "../schemas/set-name";
import {
  FEED_SETS,
  type PostType,
  PREVIEW_LIMIT,
  SET_TILE_SLUGS,
  SOLO_PREVIEW_LIMIT,
} from "../schemas/trade";
import {
  followedRatio,
  listRatioInForce,
  ownRatioOf,
  type PostSays,
  shownRatio,
} from "../schemas/trade-ratio";
import { isWhole, type SetRow, settleSets } from "./list-sets";
import { ruleSamples } from "./rule-samples";
import type { FeedEntry, ListState, Post, TradeList } from "./trade-posts";
import {
  indexFor,
  listsFor,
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

type RatioList = Pick<TradeList, "ratio">;

const listInForce = (list: RatioList, says: PostSays) =>
  listRatioInForce(list.ratio ?? null, { onTrade: true, says });

function atShownRatio(entries: FeedEntry[], list: RatioList, says: PostSays): FeedEntry[] {
  const inForce = listInForce(list, says);
  const follows = followedRatio(list.ratio ?? null, { onTrade: true, says });
  return entries.map((entry) => {
    const own = entry.ratio ?? null;
    const shown = ownRatioOf(own, follows) ?? inForce;
    if (shown === own) return entry;
    const { ratio: _ratio, ...rest } = entry;
    return shown === null ? rest : { ...rest, ratio: shown };
  });
}

// a list's ratio is on every tile that follows it, so there none stands out
const ownStandsOut = (list: RatioList, says: PostSays) => listInForce(list, says) === null;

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
    if (index && listsFor(index, entry)) tile.slugs.push(entry.slug);
    byRule.set(entry.ruleId, tile);
  }
  return [...byRule]
    .toSorted(([a], [b]) => a - b)
    .map(([ruleId, tile]) => {
      const matched = new Set(tile.slugs);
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
        samples: ruleSamples(tile.entries, index ? (slug) => matched.has(slug) : undefined),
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
  const fits = (found: SlugIndex | null, entry: FeedEntry) =>
    !!found && listsFor(found, entry) !== undefined;
  const sets = Array.from(bySet.values(), (members) => {
    const ringed = members.some((member) => fits(index, member));
    const rank = ringed ? 2 : members.some((member) => fits(near, member)) ? 1 : 0;
    return { set: members[0]!.set!, members, ringed, rank };
  }).toSorted((a, b) => b.rank - a.rank || b.set.id - a.set.id);
  const toTile = ({ set, members, ringed }: (typeof sets)[number]): SetTile => {
    const { id, size, price, asks } = set;
    const byName = members.toSorted((a, b) => compareSetSlugs(a.slug, b.slug));
    const marked = ringed ? index : near;
    const found = byName.filter((member) => fits(marked, member));
    const matches = found.map((member) => member.slug);
    const rest = byName.filter((member) => !fits(marked, member)).map((member) => member.slug);
    const tile: SetTile = {
      id,
      size,
      name: setNameParts(byName.map((member) => member.slug)),
      slugs: [...matches, ...rest],
      matched: matches.length,
    };
    const reprints = members.filter((member) => member.reprint).map((member) => member.slug);
    if (reprints.length > 0) tile.reprints = reprints;
    if (price !== null) tile.price = price;
    const wants = ratios ? wantsOf({ size, asks, ownRatioSum: ownRatioSumOf(members) }) : null;
    if (wants !== null) tile.asks = wants;
    if (ringed) tile.ringed = true;
    else if (near && found.length > 0) {
      tile.near = unique(found.flatMap((member) => listsFor(near, member) ?? []));
    }
    return tile;
  };
  return { sets, toTile };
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
  version?: ObjektVersion;
};

const stackKey = (entry: FeedEntry) => wantKey(entry.slug, entry.version);

function stackEntries(entries: FeedEntry[]) {
  const stacks = new Map<string, { newest: FeedEntry; copies: FeedEntry[] }>();
  for (const entry of entries) {
    const key = stackKey(entry);
    const stack = stacks.get(key);
    if (!stack) stacks.set(key, { newest: entry, copies: [entry] });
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
  ownFirst: boolean,
) {
  const stacks = stackEntries(entries)
    .map((stack) => {
      const rank = stack.copies.some((copy) => ringed && listsFor(ringed, copy))
        ? 2
        : stack.copies.some((copy) => near && listsFor(near, copy))
          ? 1
          : 0;
      const ratio = ratios ? highestRatio(stack.copies) : undefined;
      return { ...stack, rank, ratio, lead: ownFirst && ratio !== undefined ? 1 : 0 };
    })
    .toSorted((a, b) => b.rank - a.rank || b.lead - a.lead || b.newest.id - a.newest.id);
  const toItem = ({ newest, copies, rank, ratio }: (typeof stacks)[number]): PreviewItem => {
    const item: PreviewItem = { entryId: newest.id, slug: newest.slug, qty: copies.length };
    if (newest.version) item.version = newest.version;
    if (rank === 2) item.ringed = true;
    else if (rank === 1 && near) {
      item.near = unique(copies.flatMap((copy) => listsFor(near, copy) ?? []));
    }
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
  ownFirst = false,
) {
  const { sets: ranked, toTile } = rankedSets(entries, ringed, near, ratios);
  const sets = ranked.slice(0, FEED_SETS).map(toTile);
  for (const set of sets) {
    set.slugs = set.slugs.slice(0, SET_TILE_SLUGS);
    set.matched = Math.min(set.matched, SET_TILE_SLUGS);
  }
  const places = Math.max(0, limit - sets.length * TILE_PLACES_PER_SET);
  const loose = entries.filter((entry) => entry.set === undefined);
  const { stacks, toItem } = rankedStacks(loose, ringed, near, ratios, ownFirst);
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

export type VersionFilter = { chosen: ObjektVersion; reprintable: ReadonlySet<string> };

export type AskedSide = "sale" | "want" | null;

/** With a version chosen, the side that must show something: WTS and RS asks who sells a reprint. */
export function askedSideOf(type: PostType, version: VersionFilter | null): AskedSide {
  if (version === null) return null;
  if (type === "wts") return "sale";
  return type === "wtb" ? "want" : null;
}

type PostFilter = {
  slugs: ReadonlySet<string> | null;
  slug: string | null;
  onlyMatches: boolean;
  version: VersionFilter | null;
  asked: AskedSide;
};

export function keepsVersion(
  role: "have" | "want" | "sale",
  entry: FeedEntry,
  { chosen, reprintable }: VersionFilter,
) {
  if (entry.covered) return false;
  const said = entry.version ?? (entry.reprint ? "reprint" : undefined);
  if (said) return said === chosen;
  // surely Original, even with no copy named or one too new to be marked
  if (!reprintable.has(entry.slug)) return chosen === "original";
  if (role === "want") return true;
  return chosen === "original" && entry.objektId !== null && !entry.undecided;
}

function keptWhole(entries: readonly FeedEntry[], keep: (entry: FeedEntry) => boolean) {
  const sets = new Set(entries.filter(keep).flatMap((entry) => entry.set?.id ?? []));
  return entries.filter((entry) => (entry.set ? sets.has(entry.set.id) : keep(entry)));
}

const tileCount = (entries: readonly FeedEntry[]) =>
  new Set(entries.map((entry) => (entry.set ? `set ${entry.set.id}` : stackKey(entry)))).size;

/** Drops tiles whose rule was deleted after the entries were read. */
export function describedRules<D>(
  tiles: ReturnType<typeof ruleTiles>,
  defs: ReadonlyMap<number, D>,
  viewed: boolean,
) {
  return tiles.flatMap((tile) => {
    const rule = defs.get(tile.ruleId);
    if (!rule) return [];
    const matched = viewed ? tile.matched : null;
    return [{ ...tile, rule, matched, matchedSlugs: viewed ? tile.matchedSlugs : [] }];
  });
}

export function assemblePost<L extends TradeList>(
  post: Post<L>,
  entriesOf: (listId: number) => FeedEntry[],
  viewer: Viewer | null,
  filter: PostFilter,
  says: PostSays = null,
) {
  const roles = (["have", "sale", "want"] as const).flatMap((role) => {
    const list = post[role];
    return list ? [{ role, list, entries: atShownRatio(entriesOf(list.id), list, says) }] : [];
  });

  if (roles.every(({ entries }) => entries.length === 0)) return null;

  const limit = roles.length === 1 ? SOLO_PREVIEW_LIMIT : PREVIEW_LIMIT;
  const sides = roles.map(({ role, list, entries }) => {
    const index = viewer ? indexFor(role, list, viewer) : null;
    const near = viewer && !filter.onlyMatches ? nearOf(role, list, entries, viewer) : null;
    const { version } = filter;
    // on a want side the viewer gives, so they must hold a copy of the chosen version
    const givable = (found: SlugIndex, entry: FeedEntry) =>
      role === "want" && version?.reprintable.has(entry.slug)
        ? found.has(wantKey(entry.slug, version.chosen))
        : listsFor(found, entry) !== undefined;
    const isRelated = (entry: FeedEntry) =>
      (filter.slugs === null || filter.slugs.has(entry.slug)) &&
      (filter.slug === null || entry.slug === filter.slug) &&
      (version === null || keepsVersion(role, entry, version)) &&
      (!filter.onlyMatches || (!!index && givable(index, entry)));
    const related = keptWhole(entries, isRelated);
    const ratios = showsRatio(role, list);
    const rules = ruleTiles(related, index, { ratios, beforeFilters: entries });
    const { items, more, sets, moreSets, setCopies } = previewSide(
      related.filter((entry) => entry.ruleId === undefined),
      index,
      Math.max(0, limit - rules.length),
      near?.index ?? null,
      ratios,
      ownStandsOut(list, says),
    );
    const copyCount = related.length;
    const collectionCount = new Set(entries.map((entry) => entry.slug)).size;
    // must equal `fullSide`'s cards and sets, which the strip's "See all N" opens
    const allCount = tileCount(entries.filter((entry) => entry.ruleId === undefined));
    return {
      role,
      list,
      first: role === "want" ? undefined : firstSlug(entries),
      items,
      more,
      copyCount,
      others: entries.length - related.length,
      collectionCount,
      shownCount: tileCount(related),
      allCount,
      hasRules: entries.some((entry) => entry.ruleId !== undefined),
      rules,
      ...(sets && { sets, moreSets, setCopies }),
      near: near ? { verb: near.verb, count: near.slugs.length, listIds: near.listIds } : undefined,
    };
  });
  const drawn = (side: (typeof sides)[number]) =>
    side.items.length + side.more + side.rules.length + (side.sets?.length ?? 0);
  const { asked } = filter;
  if (sides.every((side) => (asked && side.role !== asked) || drawn(side) === 0)) return null;

  const ratio = shownRatio(says);
  if (!viewer) return { sides, ratio, match: undefined };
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
      viewer.handWant,
    ),
    sides,
    ratio,
    match: {
      youHave: youHave.count,
      youWant: youWant.count,
      haveListIds: youHave.listIds,
      wantListIds: youWant.listIds,
    },
  };
}

export type EntryAsk = { id: number; price: number | null; isQyop: boolean; note: string | null };

/** On a side that isn't a sale, a price or QYOP left on an entry is not an ask. */
export function stackAsk(copies: readonly EntryAsk[], sale: boolean) {
  const ask: { price?: { min: number; max: number }; qyop?: true; notes?: string[] } = {};
  const notes: string[] = [];
  for (const copy of copies.toSorted((a, b) => b.id - a.id)) {
    if (sale && copy.isQyop) ask.qyop = true;
    else if (sale && copy.price !== null) {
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
  list: ListState & RatioList,
  own: FeedEntry[],
  viewer: Viewer | null,
  {
    offset = 0,
    limit = SIDE_PAGE,
    says = null,
  }: { offset?: number; limit?: number; says?: PostSays } = {},
) {
  const entries = atShownRatio(own, list, says);
  const index = viewer ? indexFor(role, list, viewer) : null;
  const near = viewer ? nearOf(role, list, entries, viewer) : null;
  const objekts = entries.filter((entry) => entry.ruleId === undefined);
  const loose = objekts.filter((entry) => entry.set === undefined);
  const ratios = showsRatio(role, list);
  const { sets: ranked, toTile } = rankedSets(objekts, index, near?.index ?? null, ratios);
  const sets = ranked.map(toTile);
  const { stacks, toItem } = rankedStacks(
    loose,
    index,
    near?.index ?? null,
    ratios,
    ownStandsOut(list, says),
  );
  const page = stacks.slice(offset, offset + limit);
  const rules = offset === 0 ? ruleTiles(entries, index, { ratios }) : [];
  const matched = index
    ? new Set(loose.flatMap((entry) => (listsFor(index, entry) ? [stackKey(entry)] : []))).size +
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
    ...(rules.length > 0 && { rules }),
  };
}

export function listMatchesOf(
  role: "have" | "want" | "sale",
  list: ListState & RatioList,
  own: FeedEntry[],
  viewer: Viewer,
  says: PostSays = null,
) {
  const entries = atShownRatio(own, list, says);
  const index = indexFor(role, list, viewer);
  const { count, listIds } = matchCollections([{ entries, index }]);
  const objekts = entries.filter((entry) => entry.ruleId === undefined);
  const { slugs } = matchCollections([{ entries: objekts, index }]);
  const rules = ruleTiles(entries, index, { ratios: showsRatio(role, list) });
  const near = nearOf(role, list, entries, viewer);
  // the list page filters its entries by slug, so it is told which of those slugs' entries not to show
  const skipped = (shown: readonly string[], keep: (entry: FeedEntry) => boolean) => {
    const slugsShown = new Set(shown);
    return objekts.flatMap((entry) => (slugsShown.has(entry.slug) && !keep(entry) ? entry.id : []));
  };
  const nearEntries = near ? Map.groupBy(near.entries, (entry) => entry.slug) : undefined;
  const skip = skipped(slugs, (entry) => listsFor(index, entry) !== undefined);
  const nearSkip = near
    ? skipped(near.slugs, (entry) => !listsFor(index, entry) && !!listsFor(near.index, entry))
    : [];
  return {
    slugs,
    ...(skip.length > 0 && { skip }),
    count,
    rules: rules.filter((rule) => rule.matched > 0),
    listIds,
    near: near
      ? {
          verb: near.verb,
          slugs: near.slugs,
          ...(nearSkip.length > 0 && { skip: nearSkip }),
          listIds: near.listIds,
          listIdsOf: Object.fromEntries(
            near.slugs.map((slug) => [
              slug,
              unique(nearEntries!.get(slug)!.flatMap((entry) => listsFor(near.index, entry) ?? [])),
            ]),
          ),
        }
      : null,
  };
}
