import { OBJEKT_VERSIONS, copyKeys, type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { pickByOpenTo } from "../schemas/open-to";
import {
  type BrowseMatchMode,
  type NearVerb,
  type PickerTag,
  pickerTagKey,
} from "../schemas/trade";
import { exactWantsOf, isCovered } from "./exact-wants";
import type { FeedEntry, ListState } from "./trade-posts";
import { unique } from "./unique";

/**
 * A match key (`wantKey`) to the viewer's lists that have it on: a want list under what it asks
 * for, a have or sale list under every key of its copies.
 */
export type SlugIndex = ReadonlyMap<string, readonly number[]>;

function entryKeys({ slug, objektId, version, reprint, undecided, covered }: FeedEntry) {
  if (covered) return [];
  if (objektId === null) return [wantKey(slug, version)];
  return copyKeys(slug, undecided ? null : reprint ? "reprint" : "original");
}

export function listsFor(index: SlugIndex, entry: FeedEntry): readonly number[] | undefined {
  let found: readonly number[] | undefined;
  for (const key of entryKeys(entry)) {
    const listIds = index.get(key);
    if (listIds) found = found ? unique([...found, ...listIds]) : listIds;
  }
  return found;
}

/** The collections the sides' indexes hold between them, and the viewer's lists they are on. */
export function matchCollections(sides: { entries: FeedEntry[]; index: SlugIndex }[]) {
  const slugs = new Set<string>();
  const listIds = new Set<number>();
  for (const { entries, index } of sides) {
    for (const entry of entries) {
      const ids = listsFor(index, entry);
      if (!ids) continue;
      slugs.add(entry.slug);
      for (const id of ids) listIds.add(id);
    }
  }
  return { count: slugs.size, slugs: [...slugs], listIds: [...listIds] };
}

/** Whether a post's match line shows anything, so Only matches keeps it. */
export function matchesViewer(match: { youHave: number; youWant: number } | undefined) {
  return !!match && (match.youHave > 0 || match.youWant > 0);
}

/**
 * The viewer's have and sale lists (still-owned entries only) and want lists, by collection.
 * A have list matches a want list only when the want list takes swaps, and a sale list only
 * when it takes buying. So `tradeHave` drops the sale lists, `saleHave` keeps only them,
 * `tradeWant` drops the want lists that match buying only, and `saleWant` the want lists that
 * match swaps only.
 */
export type Viewer = {
  have: SlugIndex;
  want: SlugIndex;
  tradeHave: SlugIndex;
  saleHave: SlugIndex;
  tradeWant: SlugIndex;
  saleWant: SlugIndex;
  /** by match key, what the viewer wants only through a rule, none by hand: the rule and its list */
  ruleWant?: ReadonlyMap<string, readonly RuleWant[]>;
  /** every rule match by match key, wanted by hand too, so a narrowed viewer can work `ruleWant` out again */
  ruleRows?: ReadonlyMap<string, readonly RuleWant[]>;
  /** what the viewer wants by hand, by match key */
  handWant?: SlugIndex;
};

/** `rules` less the match keys wanted by hand: what is wanted only through a rule. */
export function ruleOnlyWant(
  rules: ReadonlyMap<string, readonly RuleWant[]>,
  hand: SlugIndex,
): Map<string, readonly RuleWant[]> {
  return new Map([...rules].filter(([key]) => !hand.has(key)));
}

export type RuleWant = { ruleId: number; listId: number };

export function wantIndexes(
  rows: readonly {
    listId: number;
    slug: string;
    ruleId: number | null;
    version: ObjektVersion | null;
  }[],
) {
  const exact = exactWantsOf(rows);
  const want = new Map<string, number[]>();
  const handWant = new Map<string, number[]>();
  const ruleRows = new Map<string, RuleWant[]>();
  const add = (index: Map<string, number[]>, key: string, listId: number) => {
    const listIds = index.get(key);
    if (!listIds) index.set(key, [listId]);
    else if (!listIds.includes(listId)) listIds.push(listId);
  };
  for (const row of rows) {
    if (isCovered(exact, row)) continue;
    const key = wantKey(row.slug, row.version);
    add(want, key, row.listId);
    if (row.ruleId === null) add(handWant, key, row.listId);
    else {
      const rules = ruleRows.get(key) ?? [];
      rules.push({ ruleId: row.ruleId, listId: row.listId });
      ruleRows.set(key, rules);
    }
  }
  return { want, handWant, ruleRows };
}

/** The mode a feed input asks for; none is Off. */
export function browseMode({ match }: { match?: BrowseMatchMode }): BrowseMatchMode {
  return match ?? "off";
}

/** `index` keeping only the lists `keep` passes, and only the collections left on one. */
export function narrowIndex(index: SlugIndex, keep: (listId: number) => boolean) {
  const narrowed = new Map<string, number[]>();
  for (const [slug, listIds] of index) {
    const kept = listIds.filter(keep);
    if (kept.length > 0) narrowed.set(slug, kept);
  }
  return narrowed;
}

/** The viewer's slugs by the post side they match. */
export type MatchIndex = {
  tradeWant: string[];
  saleWant: string[];
  have: string[];
  tradeHave: string[];
  saleHave: string[];
};

const slugOfKey = (key: string) => key.split("#", 1)[0]!;
const isKeyOf = (key: string, version: ObjektVersion) => key === wantKey(slugOfKey(key), version);

/**
 * For the SQL, which matches on slug: a superset that the sides then narrow by version.
 * `reprintOnly` leaves out what no reprint can match: wants for the original, copies with no mark.
 */
export function matchIndexOf(viewer: Viewer, reprintOnly = false): MatchIndex {
  const slugs = (index: SlugIndex, keep: (key: string) => boolean) =>
    unique([...index.keys()].filter((key) => !reprintOnly || keep(key)).map(slugOfKey));
  const wants = (index: SlugIndex) => slugs(index, (key) => !isKeyOf(key, "original"));
  const copies = (index: SlugIndex) => slugs(index, (key) => isKeyOf(key, "reprint"));
  return {
    tradeWant: wants(viewer.tradeWant),
    saleWant: wants(viewer.saleWant),
    have: copies(viewer.have),
    tradeHave: copies(viewer.tradeHave),
    saleHave: copies(viewer.saleHave),
  };
}

export function exactSlugsOf(want: SlugIndex) {
  return unique([...want.keys()].filter((key) => key !== slugOfKey(key)).map(slugOfKey));
}

export function marketWants(want: SlugIndex, listed: ReadonlySet<string>) {
  const bySlug: Record<string, number[]> = {};
  for (const [key, listIds] of want) {
    const slug = slugOfKey(key);
    if (key !== slug && !listed.has(key)) continue;
    bySlug[slug] = unique([...(bySlug[slug] ?? []), ...listIds]);
  }
  return bySlug;
}

function narrowRuleWant(
  ruleWant: ReadonlyMap<string, readonly RuleWant[]>,
  keep: (listId: number) => boolean,
) {
  const narrowed = new Map<string, RuleWant[]>();
  for (const [slug, rules] of ruleWant) {
    const kept = rules.filter((rule) => keep(rule.listId));
    if (kept.length > 0) narrowed.set(slug, kept);
  }
  return narrowed;
}

export function narrowViewer(
  viewer: Viewer,
  sides: { haveListIds: readonly number[]; wantListIds: readonly number[] },
): Viewer {
  const haveIds = new Set(sides.haveListIds);
  const wantIds = new Set(sides.wantListIds);
  const keepHave = (id: number) => haveIds.has(id);
  const keepWant = (id: number) => wantIds.has(id);
  return {
    have: narrowIndex(viewer.have, keepHave),
    tradeHave: narrowIndex(viewer.tradeHave, keepHave),
    saleHave: narrowIndex(viewer.saleHave, keepHave),
    want: narrowIndex(viewer.want, keepWant),
    tradeWant: narrowIndex(viewer.tradeWant, keepWant),
    saleWant: narrowIndex(viewer.saleWant, keepWant),
    ...(viewer.ruleRows && viewer.handWant
      ? (() => {
          const ruleRows = narrowRuleWant(viewer.ruleRows, keepWant);
          const handWant = narrowIndex(viewer.handWant, keepWant);
          return { ruleRows, handWant, ruleWant: ruleOnlyWant(ruleRows, handWant) };
        })()
      : { ruleWant: viewer.ruleWant && narrowRuleWant(viewer.ruleWant, keepWant) }),
  };
}

/**
 * The poster's collections the viewer wants only through a rule, once per want list that matched,
 * in the sides' order: For you names them under the strips, and a list's popover its own. `swap`
 * is a have list's, which counts toward Can swap. `ruleWant` has no collection wanted by hand as
 * Any; `handWant` leaves out the copies wanted by hand in their own version.
 */
export function ruleMatchesOf(
  sides: {
    role: "have" | "want" | "sale";
    /** the side's list offers swaps: a have list, or a sale list that takes them */
    swaps?: boolean;
    entries: FeedEntry[];
    index: SlugIndex;
  }[],
  ruleWant: ReadonlyMap<string, readonly RuleWant[]> | undefined,
  handWant: SlugIndex = new Map(),
) {
  if (!ruleWant || ruleWant.size === 0) return [];
  const found = new Map<string, RuleWant & { slug: string; swap: boolean }>();
  for (const { role, swaps = role === "have", entries, index } of sides) {
    for (const entry of entries) {
      const matchedLists = listsFor(index, entry);
      if (!matchedLists || listsFor(handWant, entry)) continue;
      for (const rule of entryKeys(entry).flatMap((asked) => ruleWant.get(asked) ?? [])) {
        if (!matchedLists.includes(rule.listId)) continue;
        const key = `${entry.slug}:${rule.listId}`;
        const seen = found.get(key);
        if (!seen) found.set(key, { slug: entry.slug, ...rule, swap: swaps });
        else if (swaps) seen.swap = true;
      }
    }
  }
  return [...found.values()];
}

function withoutIndex(index: SlugIndex, minus: SlugIndex, ruled?: ReadonlyMap<string, unknown>) {
  const left = new Map<string, readonly number[]>();
  for (const [slug, listIds] of index) {
    if (!minus.has(slug) && !ruled?.has(slug)) left.set(slug, listIds);
  }
  return left;
}

type NearIndexes = Record<"sell" | "swapWant" | "swapHave" | "buy", SlugIndex>;

const nearIndexCache = new WeakMap<Viewer, NearIndexes>();

function nearIndexes(viewer: Viewer): NearIndexes {
  let found = nearIndexCache.get(viewer);
  if (!found) {
    found = {
      sell: withoutIndex(viewer.tradeHave, viewer.saleHave),
      swapWant: withoutIndex(viewer.saleHave, viewer.tradeHave),
      swapHave: withoutIndex(viewer.saleWant, viewer.tradeWant, viewer.ruleWant),
      buy: withoutIndex(viewer.tradeWant, viewer.saleWant, viewer.ruleWant),
    };
    nearIndexCache.set(viewer, found);
  }
  return found;
}

/**
 * A side's near matches: the viewer's collections that would match it if one side's Open to
 * allowed it, and what the viewer would do. Each is what `indexFor` leaves out of a wider set, so
 * a match is never near. Null when the side is open both ways.
 */
export function nearFor(
  role: "have" | "want" | "sale",
  list: ListState,
  viewer: Viewer,
): { verb: NearVerb; index: SlugIndex } | null {
  const near = nearIndexes(viewer);
  if (role === "have") return { verb: "swap", index: near.swapHave };
  if (role === "sale") return list.takesSwaps ? null : { verb: "buy", index: near.buy };
  return pickByOpenTo<{ verb: NearVerb; index: SlugIndex } | null>(list, {
    buying: { verb: "sell", index: near.sell },
    both: null,
    swaps: { verb: "swap", index: near.swapWant },
  });
}

/**
 * A side's near collections, a rule's entries left out, and the viewer's lists they are on. An
 * entry that matches is never near: a copy can answer Any on one list and RS on another. Copies of
 * one collection share a tile, so one that matches takes the collection with it.
 */
export function nearOf(
  role: "have" | "want" | "sale",
  list: ListState,
  entries: FeedEntry[],
  viewer: Viewer,
) {
  const near = nearFor(role, list, viewer);
  if (!near) return null;
  const objekts = entries.filter((entry) => entry.ruleId === undefined);
  const index = indexFor(role, list, viewer);
  const matched = new Set(
    role === "want" ? [] : objekts.flatMap((entry) => (listsFor(index, entry) ? [entry.slug] : [])),
  );
  const left = objekts.filter((entry) => !matched.has(entry.slug) && !listsFor(index, entry));
  const { slugs, listIds } = matchCollections([{ entries: left, index: near.index }]);
  return slugs.length > 0
    ? { verb: near.verb, slugs, listIds, index: near.index, entries: left }
    : null;
}

const VERSIONS = [null, ...OBJEKT_VERSIONS];

export function pickerTags(
  copies: readonly { slug: string; objektId: string | null; version: ObjektVersion | null }[],
  sides: readonly { role: "have" | "want" | "sale"; list: ListState; entries: FeedEntry[] }[],
  viewer: Viewer,
  direction: "give" | "get",
) {
  const held = sides.map((side) => ({
    side,
    keys: new Set(side.entries.flatMap(entryKeys)),
    index: indexFor(side.role, side.list, viewer),
    near: nearFor(side.role, side.list, viewer),
  }));
  const tagOf = (slug: string, version: ObjektVersion | null): PickerTag | null => {
    const on = held.flatMap((side) => {
      const keys = copyKeys(slug, version).filter((key) => side.keys.has(key));
      return keys.length > 0 ? [{ ...side, keys }] : [];
    });
    if (on.some((side) => side.keys.some((key) => side.index.has(key)))) return null;
    const near = on.find((side) => side.keys.some((key) => side.near?.index.has(key)))?.near;
    if (near) return near.verb;
    return direction === "give" && !viewer.have.has(slug) ? "loose" : null;
  };
  const tags: Record<string, PickerTag> = {};
  for (const [slug, ofSlug] of Map.groupBy(copies, (copy) => copy.slug)) {
    const [shared, ...others] = new Set(VERSIONS.map((version) => tagOf(slug, version)));
    if (others.length === 0) {
      if (shared) tags[slug] = shared;
      continue;
    }
    for (const copy of ofSlug) {
      const tag = tagOf(slug, copy.version);
      if (tag) tags[pickerTagKey(slug, copy.objektId)] = tag;
    }
  }
  return tags;
}

/** What a post's side is matched and ringed against: the viewer's lists it can match. */
export function indexFor(role: "have" | "want" | "sale", list: ListState, viewer: Viewer) {
  if (role === "have") return viewer.tradeWant;
  if (role === "sale") return list.takesSwaps ? viewer.want : viewer.saleWant;
  return pickByOpenTo(list, {
    buying: viewer.saleHave,
    both: viewer.have,
    swaps: viewer.tradeHave,
  });
}
