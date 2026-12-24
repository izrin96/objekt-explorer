import type { ListType } from "../schemas/list";
import { type CandidateItem, OFFER_SIDE_LIMIT, type PartnerSet } from "../schemas/offer";
import type { MatchCounts, NearVerb } from "../schemas/trade";
import { entryObjektId, type ListEntryRef, matchEntry } from "./offer-rules";
import { bestPairing, type MatchPosts } from "./trade-person";
import type { Match } from "./trade-rank";

type OfferMatch = Pick<Match, "slug" | "myListIds" | "partnerListIds" | "trade">;

export type MatchCandidates = { slug: string; items: readonly CandidateItem[] };

const sendable = (item: CandidateItem) => item.transferable && !item.reserved;

function giveChoice(items: readonly CandidateItem[]) {
  let best: CandidateItem | undefined;
  for (const item of items) {
    if (!sendable(item)) continue;
    if (!best) {
      best = item;
      continue;
    }
    const free = item.inOpenOffer.length === 0;
    const bestFree = best.inOpenOffer.length === 0;
    if (free !== bestFree ? free : (item.serial ?? -1) > (best.serial ?? -1)) best = item;
  }
  return best;
}

function getChoice(items: readonly CandidateItem[]) {
  let best: CandidateItem | undefined;
  for (const item of items) {
    if (!sendable(item)) continue;
    if (item.objektId === null) return item;
    if (!best || (item.serial ?? Infinity) < (best.serial ?? Infinity)) best = item;
  }
  return best;
}

function pick(matches: readonly MatchCandidates[], choose: typeof giveChoice) {
  const chosen = matches.flatMap((match) => {
    const item = choose(match.items);
    return item ? [item] : [];
  });
  return { items: chosen.slice(0, OFFER_SIDE_LIMIT), matched: chosen.length };
}

/**
 * One copy per matched collection on each side, up to the side limit. `matched` counts the
 * collections that had a copy to add, before the limit, so the builder can say what didn't fit.
 */
export function chooseMatchPicks(
  give: readonly MatchCandidates[],
  get: readonly MatchCandidates[],
) {
  const gave = pick(give, giveChoice);
  const got = pick(get, getChoice);
  return {
    give: gave.items,
    get: got.items,
    matched: { give: gave.matched, get: got.matched },
  };
}

/**
 * You get's picks: a loose copy of each matched collection, else the whole set with the lowest id
 * that holds it, can be asked for and has room. `lists` are the slugs of the lists a match may
 * take from. `matched` counts collections, and `leftOut` those of them that found no room.
 */
export function chooseSets(
  matches: readonly (MatchCandidates & { lists: ReadonlySet<string> })[],
  sets: readonly PartnerSet[],
) {
  const holding = new Map<string, PartnerSet[]>();
  for (const set of sets.toSorted((a, b) => a.id - b.id)) {
    if (!set.open) continue;
    for (const slug of new Set(set.items.map((item) => item.collectionSlug))) {
      holding.set(slug, [...(holding.get(slug) ?? []), set]);
    }
  }
  const loose = new Map<string, CandidateItem>();
  const taken: PartnerSet[] = [];
  const brought = new Set<string>();
  const matched: string[] = [];
  let used = 0;
  for (const { slug, items, lists } of matches) {
    const item = getChoice(items);
    const able = (holding.get(slug) ?? []).filter((set) => lists.has(set.listSlug));
    if (!item && able.length === 0) continue;
    matched.push(slug);
    if (brought.has(slug)) continue;
    if (item) {
      if (used === OFFER_SIDE_LIMIT) continue;
      loose.set(slug, item);
      used++;
      continue;
    }
    for (const set of able) {
      const slugs = new Set(set.items.map((member) => member.collectionSlug));
      const replaced = [...slugs].filter((member) => loose.has(member));
      const after = used + set.size - replaced.length;
      if (after > OFFER_SIDE_LIMIT) continue;
      for (const member of replaced) loose.delete(member);
      for (const member of slugs) brought.add(member);
      taken.push(set);
      used = after;
      break;
    }
  }
  return {
    items: [...loose.values()],
    sets: taken,
    matched: matched.length,
    leftOut: matched.filter((slug) => !loose.has(slug) && !brought.has(slug)).length,
  };
}

export function postSides(rows: readonly { id: number; name: string; listType: ListType }[]) {
  const offers = rows.filter((row) => row.listType !== "want");
  const own = offers[0] ?? rows[0];
  return {
    offerIds: new Set(offers.map((row) => row.id)),
    wantIds: new Set(rows.filter((row) => row.listType === "want").map((row) => row.id)),
    name: own?.name ?? null,
  };
}

export function matchesThrough<M extends OfferMatch>(
  matches: readonly M[],
  ids: ReadonlySet<number> | undefined,
) {
  return ids
    ? matches.filter((match) => match.partnerListIds.some((id) => ids.has(id)))
    : [...matches];
}

type FillMatch = OfferMatch & Pick<Match, "swapMyListIds" | "swapPartnerListIds">;

export function fillMatches<M extends FillMatch>(
  matched: {
    theyHaveIWant: readonly M[];
    iHaveTheyWant: readonly M[];
    posts: MatchPosts;
  },
  swapPair: MatchCounts["swapPair"],
  post?: { offerIds: ReadonlySet<number>; wantIds: ReadonlySet<number> },
): { get: M[]; give: M[] } {
  const best = swapPair ? bestPairing(matched) : null;
  if (swapPair && best && (!post || post.offerIds.has(best.theirLead))) {
    const mine = new Set(swapPair.myListIds);
    const inPair = (matches: readonly M[]) =>
      matches.flatMap((match) => {
        const myListIds = match.swapMyListIds.filter((id) => mine.has(id));
        const partnerListIds = match.swapPartnerListIds.filter((id) =>
          matched.posts.theirs[id]?.includes(best.theirPost),
        );
        return myListIds.length > 0 && partnerListIds.length > 0
          ? [{ ...match, myListIds, partnerListIds }]
          : [];
      });
    return { get: inPair(matched.theyHaveIWant), give: inPair(matched.iHaveTheyWant) };
  }
  const get = matchesThrough(matched.theyHaveIWant, post?.offerIds);
  const give = matchesThrough(matched.iHaveTheyWant, post?.wantIds);
  return get.length >= give.length ? { get, give: [] } : { get: [], give };
}

export type PartnerEntry = ListEntryRef & {
  listId: number;
  ratio: number | null;
};

export function itemsOnLists(
  items: readonly CandidateItem[],
  entries: readonly PartnerEntry[],
  slug: string,
  listIds: ReadonlySet<number>,
) {
  const offered = entries.filter((e) => e.collectionSlug === slug && listIds.has(e.listId));
  const asAny = offered.filter((e) => entryObjektId(e) === null);
  return items.flatMap((item) => {
    if (item.collectionSlug !== slug) return [];
    const entry = matchEntry(
      {
        collectionSlug: slug,
        objektId: item.objektId ?? undefined,
        listSlug: item.listSlug ?? undefined,
      },
      item.objektId === null ? asAny : offered,
    );
    if (!entry) return [];
    const { ratio: _, ratioVaries: __, ...rest } = item;
    const ratio = item.objektId === null ? null : entry.ratio;
    return [{ ...rest, listSlug: entry.listSlug, ...(ratio !== null && { ratio }) }];
  });
}

export type NearList = {
  listId: number;
  role: "have" | "want" | "sale";
  verb: NearVerb;
  slugs: readonly string[];
  index: ReadonlyMap<string, readonly number[]>;
};

export function nearGroups(
  nearLists: readonly NearList[],
  matched: { give: ReadonlySet<string>; get: ReadonlySet<string> },
) {
  const groups = new Map<string, { side: "give" | "get"; verb: NearVerb; matches: OfferMatch[] }>();
  for (const near of nearLists) {
    const side = near.role === "want" ? "give" : "get";
    const key = `${side}:${near.verb}`;
    const group = groups.get(key) ?? { side, verb: near.verb, matches: [] };
    for (const slug of near.slugs) {
      if (matched[side].has(slug)) continue;
      const seen = group.matches.find((match) => match.slug === slug);
      if (seen) seen.partnerListIds.push(near.listId);
      else {
        group.matches.push({
          slug,
          myListIds: [...(near.index.get(slug) ?? [])],
          partnerListIds: [near.listId],
          trade: near.verb === "swap",
        });
      }
    }
    groups.set(key, group);
  }
  return [...groups.values()].filter((group) => group.matches.length > 0);
}
