import { realNickname, truncateAddress } from "@repo/lib/address";
import {
  copyKeys,
  copyVersion,
  OBJEKT_VERSIONS,
  type ObjektVersion,
  wantKey,
} from "@repo/lib/reprint";

import { type ListType, pickedSides, tradeSideOf } from "../schemas/list";
import { offersSwaps, type OpenToFlags, pickByOpenTo } from "../schemas/open-to";
import {
  countsFit,
  type MatchCounts,
  type MutualRank,
  mutualOf,
  type OneWayRank,
  type TradeFilter,
} from "../schemas/trade";
import { type AddressRef, defaultProfile, type LinkedProfile } from "../schemas/trade-person";
import { DAY_MS } from "./time";
import {
  type MatchPosts,
  matchCounts,
  type PostLeads,
  type PostOf,
  type SwapLists,
} from "./trade-person";
import { type PostRow, sideStateOf } from "./trade-post-state";
import { unique } from "./unique";

export const PARTNER_LIMIT = 50;
export const CANDIDATE_LIMIT = 200;
/** the candidates For you's Mutual and One way rankings read, cut with Mutual people first */
export const FEED_CANDIDATE_LIMIT = 1000;
export const IDLE_DAYS = 30;
/** past this many collections, starting from them reads no faster than every list on Trade */
const COLLECTIONS_FIRST_MAX = 1000;

export type ViewerCollections = { want: string[]; have: string[] };

export const startsFromCollections = ({ want, have }: ViewerCollections) =>
  want.length + have.length <= COLLECTIONS_FIRST_MAX;

export type MyList = {
  id: number;
  listType: ListType;
  linkedListId: number | null;
  takesSwaps?: boolean | null;
};

/**
 * The lists each direction matches from: every one of the user's, or a named list and the list
 * it links to (see {@link pickedSides}). A one-way filter compares only its own direction.
 * A list that is not one of the user's have, sale or want lists is ignored.
 */
export function matchSides(myLists: MyList[], listId: number | null, filter: TradeFilter) {
  const named = myLists.find((list) => list.id === listId && tradeSideOf(list.listType) !== null);
  const ofSide = (type: "have" | "want") =>
    myLists.filter((list) => tradeSideOf(list.listType) === type).map((list) => list.id);
  const sides = named
    ? pickedSides(named, myLists)
    : { haveListIds: ofSide("have"), wantListIds: ofSide("want") };
  return {
    listId: named?.id ?? null,
    haveListIds: filter === "they_have" ? [] : sides.haveListIds,
    wantListIds: filter === "they_want" ? [] : sides.wantListIds,
  };
}

/**
 * The user's posts as Can swap reads them: each of the user's pair rows whose two lists are among
 * `myLists` on opposite sides ({@link pickedSides}' rule), keyed by the row on both halves when its
 * have or sale half offers swaps by its side in the row ({@link sideStateOf}), as `partner_post`
 * keys the partner's. On Trade or off, as `pickedSides` pairs them. A list with no such row has
 * no key; a list in two has two.
 */
export function viewerPostOf(
  myLists: (MyList & OpenToFlags & { takesSwaps: boolean })[],
  rows: PostRow[],
): { postOf: PostOf; postLeads: PostLeads } {
  const byId = new Map(myLists.map((list) => [list.id, list]));
  const postOf: Partial<Record<number, number[]>> = {};
  const postLeads: Partial<Record<number, number>> = {};
  for (const row of rows) {
    const lead = byId.get(row.leadListId);
    const want = row.wantListId === null ? undefined : byId.get(row.wantListId);
    if (!lead || !want) continue;
    if (tradeSideOf(lead.listType) !== "have" || tradeSideOf(want.listType) !== "want") continue;
    if (!offersSwaps({ listType: lead.listType, takesSwaps: sideStateOf(row, lead).takesSwaps })) {
      continue;
    }
    for (const list of [lead, want]) (postOf[list.id] ??= []).push(row.id);
    postLeads[row.id] = lead.id;
  }
  return { postOf, postLeads };
}

type Verdict = "ok" | "not_owned" | "not_transferable";
type DropReason = Exclude<Verdict, "ok">;

/** A have or sale entry: one specific objekt, or (with no `objektId`) any copy of its collection. */
export type OwnedEntry = { listId: number; slug: string; objektId: string | null };

/** `version` is set by {@link withVersions}; without it the copy answers a want of Any only. */
export type HeldObjekt = {
  owner: string;
  transferable: boolean;
  mintedAt?: number;
  version?: ObjektVersion | null;
};

/**
 * What the indexer says about the entries in play. `objekts` is keyed by token id;
 * `copies` by `<owner>:<slug>`, true when at least one of that owner's copies is
 * transferable. Owners are lowercase.
 */
export type Holdings = {
  objekts: ReadonlyMap<string, HeldObjekt>;
  copies: ReadonlyMap<string, boolean>;
};

export function withVersions(
  holdings: Holdings,
  tokenIds: Iterable<string>,
  reprints: ReadonlySet<string>,
  undecidedSince: number,
): Holdings {
  const ids = [...tokenIds];
  if (ids.length === 0) return holdings;
  const objekts = new Map(holdings.objekts);
  for (const id of ids) {
    const held = objekts.get(id);
    if (held?.mintedAt === undefined) continue;
    const copy = { reprint: reprints.has(id), mintedAt: held.mintedAt };
    objekts.set(id, { ...held, version: copyVersion(copy, undecidedSince) });
  }
  return { ...holdings, objekts };
}

export function entryKeys(entry: OwnedEntry, holdings: Holdings): string[] {
  const held = entry.objektId === null ? undefined : holdings.objekts.get(entry.objektId);
  return copyKeys(entry.slug, held?.version);
}

export function groupByMatchKey<T extends OwnedEntry>(entries: T[], holdings: Holdings) {
  const groups = new Map<string, T[]>();
  for (const entry of entries) {
    for (const key of entryKeys(entry, holdings)) {
      const group = groups.get(key);
      if (group) group.push(entry);
      else groups.set(key, [entry]);
    }
  }
  return groups;
}

export const copyKey = (owner: string, slug: string) => `${owner}:${slug}`;

export type CopyPair = { owner: string; slug: string };

/**
 * Every (address, collection) `entryVerdict` reads `copies` for, each once: an any-copy entry
 * (no `objektId`) at each of its addresses; a specific one reads `objekts` instead. A caller
 * judging whether someone holds any copy at all passes the entry with `objektId: null`.
 */
export function copyPairsOf(
  entries: Iterable<{
    slug: string;
    objektId: string | null;
    addresses: Iterable<string>;
  }>,
): CopyPair[] {
  const pairs = new Map<string, CopyPair>();
  for (const { slug, objektId, addresses } of entries) {
    if (objektId !== null) continue;
    for (const owner of addresses) pairs.set(copyKey(owner, slug), { owner, slug });
  }
  return [...pairs.values()];
}

const VERDICT_RANK: Record<Verdict, number> = { ok: 2, not_transferable: 1, not_owned: 0 };

export function entryVerdict(
  entry: OwnedEntry,
  addresses: ReadonlySet<string>,
  holdings: Holdings,
): Verdict {
  if (entry.objektId !== null) {
    const objekt = holdings.objekts.get(entry.objektId);
    if (!objekt || !addresses.has(objekt.owner)) return "not_owned";
    return objekt.transferable ? "ok" : "not_transferable";
  }

  let held = false;
  for (const address of addresses) {
    const transferable = holdings.copies.get(copyKey(address, entry.slug));
    if (transferable) return "ok";
    if (transferable === false) held = true;
  }
  return held ? "not_transferable" : "not_owned";
}

/** One collection's entries across the owner's lists: the best verdict wins, and `listIds` are the lists that can trade it. */
export function collectionVerdict(
  entries: OwnedEntry[],
  addresses: ReadonlySet<string>,
  holdings: Holdings,
): { verdict: Verdict; listIds: number[] } {
  let best: Verdict = "not_owned";
  const listIds = new Set<number>();
  for (const entry of entries) {
    const verdict = entryVerdict(entry, addresses, holdings);
    if (verdict === "ok") listIds.add(entry.listId);
    if (VERDICT_RANK[verdict] > VERDICT_RANK[best]) best = verdict;
  }
  return { verdict: best, listIds: [...listIds] };
}

export function groupBySlug<T extends { slug: string }>(entries: T[]): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const entry of entries) {
    const group = groups.get(entry.slug);
    if (group) group.push(entry);
    else groups.set(entry.slug, [entry]);
  }
  return groups;
}

/**
 * `trade` is false when only a sale list makes the match, so it is no swap. `swapMyListIds` and
 * `swapPartnerListIds` are the lists `trade` holds through, empty when it doesn't. `wants` says
 * what each want list asks for, as `wantKey`; absent when all of them take either version.
 * `swapPairs` says which of the swap lists fit which, when they go by more than one key.
 */
export type Match = {
  slug: string;
  myListIds: number[];
  partnerListIds: number[];
  trade: boolean;
  swapMyListIds: number[];
  swapPartnerListIds: number[];
  wants?: { listId: number; key: string }[];
  swapPairs?: SwapLists[];
};
export type Dropped = {
  slug: string;
  direction: "theyHaveIWant" | "iHaveTheyWant";
  reason: DropReason;
};

/** A list that wants both versions has an entry for each. */
export type TheyWant = {
  listId: number;
  slug: string;
  version?: ObjektVersion | null;
} & OpenToFlags;

export type Candidate = {
  userId: string;
  /** each matched list's last change, keyed by list id */
  listUpdatedAt: Record<string, string>;
  /**
   * their have and sale entries on collections I want: `swap` when my want list takes it as a
   * swap, `sale` when it buys it. A Sell or swap entry can be both. A cached entry from before
   * `swap` existed reads `swap` as `!sale`.
   */
  theyHave: (OwnedEntry & { sale: boolean; swap?: boolean })[];
  theyWant: TheyWant[];
  /** their matched lists that sit in a post that can swap, keyed as {@link PostOf} */
  postOf: Record<string, number[]>;
  /** each of those posts' lead, by row, as {@link PostLeads} */
  postLeads: Record<string, number>;
};

/**
 * A candidate's post keys narrowed to its matched lists (`listIds`), and the leads of the keys
 * left: the read computes them for every partner list, apart from the matches.
 */
export function keyMatchedLists(
  postOf: Record<string, number[]>,
  postLeads: Record<string, number>,
  listIds: Iterable<string>,
): Pick<Candidate, "postOf" | "postLeads"> {
  const matched = new Set(listIds);
  const kept = Object.entries(postOf).filter(([id]) => matched.has(id));
  const keys = new Set(kept.flatMap(([, rows]) => rows.map(String)));
  return {
    postOf: Object.fromEntries(kept),
    postLeads: Object.fromEntries(Object.entries(postLeads).filter(([key]) => keys.has(key))),
  };
}

/**
 * A person as the candidates read gives them: `lists` holds each of their lists on Trade, matched
 * or not. The matched entries come as columns, each in the same order, slug then list, and null
 * when there are none.
 */
export type CandidateRow = {
  user_id: string;
  lists: Record<string, { updatedAt: string } & OpenToFlags>;
  post_of: Record<string, number[]>;
  post_leads: Record<string, number>;
  have_slugs: string[] | null;
  have_lists: number[] | null;
  have_objekts: (string | null)[] | null;
  have_swap: boolean[] | null;
  have_sale: boolean[] | null;
  want_slugs: string[] | null;
  want_lists: number[] | null;
};

export function toCandidate(row: CandidateRow): Candidate {
  const wantLists = row.want_lists ?? [];
  const matched = unique([...(row.have_lists ?? []), ...wantLists]);
  return {
    userId: row.user_id,
    listUpdatedAt: Object.fromEntries(
      matched.map((id) => [id, new Date(row.lists[id]!.updatedAt).toISOString()]),
    ),
    ...keyMatchedLists(row.post_of, row.post_leads, matched.map(String)),
    theyHave: (row.have_slugs ?? []).map((slug, i) => ({
      listId: row.have_lists![i]!,
      slug,
      objektId: row.have_objekts![i]!,
      swap: row.have_swap![i]!,
      sale: row.have_sale![i]!,
    })),
    // a list that wants both versions has two entries of the slug, side by side in the order
    theyWant: (row.want_slugs ?? []).flatMap((slug, i, slugs) => {
      const listId = wantLists[i]!;
      if (slug === slugs[i - 1] && listId === wantLists[i - 1]) return [];
      const { matchHave, matchSale } = row.lists[listId]!;
      return [{ slug, listId, matchHave, matchSale }];
    }),
  };
}

type Recounted = {
  userId: string;
  updatedAt: string;
  theyHaveIWant: Match[];
  iHaveTheyWant: Match[];
  dropped: Dropped[];
  posts: MatchPosts;
};

export type MyWant = { listId: number } & OpenToFlags;

type Judged = ReturnType<typeof collectionVerdict>;

/** My have side by match key, already judged: over my have and sale lists, over the lists offering swaps (have, and sale lists that take swaps), and over my sale lists alone. */
export type MyHaves = {
  all: ReadonlyMap<string, Judged>;
  trade: ReadonlyMap<string, Judged>;
  sale: ReadonlyMap<string, Judged>;
};

function namedWants(wants: { listId: number; key: string }[], slug: string) {
  return wants.some(({ key }) => key !== slug) ? { wants } : {};
}

function swapPairsBy(groups: ({ key: string } & SwapLists)[]) {
  return new Set(groups.map(({ key }) => key)).size > 1
    ? { swapPairs: groups.map(({ mine, theirs }) => ({ mine, theirs })) }
    : {};
}

/**
 * The candidate's matches after the ownership check, one for each collection. `myWants` maps a
 * `wantKey` to my want lists asking for it. A partner's want list is judged against
 * `myHaves.trade` when it is open to swaps only, `myHaves.sale` when it is open to buying only and
 * `myHaves.all` otherwise. A partner's have list is answered only by my want lists open to swaps,
 * and a partner's sale list only by my want lists open to buying. A want no copy fits gives neither
 * a match nor a drop: nothing may hint at the other version.
 */
export function recount(
  candidate: Candidate,
  partnerAddresses: ReadonlySet<string>,
  holdings: Holdings,
  myWants: ReadonlyMap<string, MyWant[]>,
  myHaves: MyHaves,
  myPosts: { postOf: PostOf; postLeads: PostLeads },
): Recounted {
  const theyHaveIWant: Match[] = [];
  const iHaveTheyWant: Match[] = [];
  const dropped: Dropped[] = [];

  for (const [slug, entries] of groupBySlug(candidate.theyHave)) {
    const exactKeys = OBJEKT_VERSIONS.map((version) => wantKey(slug, version)).filter((key) =>
      myWants.has(key),
    );
    const keys = exactKeys.length === 0 || myWants.has(slug) ? [slug, ...exactKeys] : exactKeys;
    const answers = keys.flatMap((key) => {
      const fits = key === slug ? entries : entries.filter((e) => answersKey(e, key, holdings));
      return fits.length > 0
        ? [{ key, ...judgeTheirs(fits, partnerAddresses, holdings, myWants.get(key) ?? []) }]
        : [];
    });
    const matched = answers.filter((answer) => answer.swaps || answer.buys);
    if (matched.length === 0) {
      const drops = answers.flatMap(({ drop }) => drop ?? []);
      if (drops.length > 0) {
        dropped.push({ slug, direction: "theyHaveIWant", reason: bestDrop(drops) });
      }
      continue;
    }
    const swapped = matched.filter((answer) => answer.swaps);
    theyHaveIWant.push({
      slug,
      myListIds: unique(matched.flatMap((answer) => answer.myListIds)),
      partnerListIds: unique(matched.flatMap((answer) => answer.partnerListIds)),
      trade: swapped.length > 0,
      swapMyListIds: unique(swapped.flatMap((answer) => answer.swapMyListIds)),
      swapPartnerListIds: unique(swapped.flatMap((answer) => answer.swapPartnerListIds)),
      ...swapPairsBy(
        swapped.map(({ key, swapMyListIds, swapPartnerListIds }) => ({
          key,
          mine: swapMyListIds,
          theirs: swapPartnerListIds,
        })),
      ),
      ...namedWants(
        matched.flatMap(({ key, myListIds }) => myListIds.map((listId) => ({ listId, key }))),
        slug,
      ),
    });
  }

  const havesByOpenTo = { buying: myHaves.sale, both: myHaves.all, swaps: myHaves.trade };
  for (const [slug, entries] of groupBySlug(candidate.theyWant)) {
    const judged = entries.flatMap((entry) => {
      const key = wantKey(slug, entry.version);
      const mine = pickByOpenTo(entry, havesByOpenTo).get(key);
      const swap = entry.matchHave ? myHaves.trade.get(key) : undefined;
      return mine ? [{ listId: entry.listId, key, mine, swap }] : [];
    });
    if (judged.length === 0) continue;
    const ok = judged.filter(({ mine }) => mine.verdict === "ok");
    if (ok.length > 0) {
      const swapped = ok.flatMap(({ listId, key, swap }) =>
        swap?.verdict === "ok" ? [{ listId, key, mine: swap }] : [],
      );
      iHaveTheyWant.push({
        slug,
        myListIds: unique(ok.flatMap(({ mine }) => mine.listIds)),
        partnerListIds: unique(ok.map(({ listId }) => listId)),
        trade: swapped.length > 0,
        swapMyListIds: unique(swapped.flatMap(({ mine }) => mine.listIds)),
        swapPartnerListIds: unique(swapped.map(({ listId }) => listId)),
        ...swapPairsBy(
          swapped.map(({ listId, key, mine }) => ({ key, mine: mine.listIds, theirs: [listId] })),
        ),
        ...namedWants(
          ok.map(({ listId, key }) => ({ listId, key })),
          slug,
        ),
      });
    } else {
      dropped.push({
        slug,
        direction: "iHaveTheyWant",
        reason: bestDrop(judged.map(({ mine }) => mine.verdict)),
      });
    }
  }

  const contributing = new Set(
    [...theyHaveIWant, ...iHaveTheyWant].flatMap((match) => match.partnerListIds),
  );
  const changes = Object.entries(candidate.listUpdatedAt);
  const updatedAt = (
    changes.some(([id]) => contributing.has(Number(id)))
      ? changes.filter(([id]) => contributing.has(Number(id)))
      : changes
  ).reduce((latest, [, at]) => (at > latest ? at : latest), "");

  return {
    userId: candidate.userId,
    updatedAt,
    theyHaveIWant,
    iHaveTheyWant,
    dropped,
    posts: {
      mine: myPosts.postOf,
      theirs: candidate.postOf,
      leads: { ...myPosts.postLeads, ...candidate.postLeads },
    },
  };
}

function answersKey(entry: OwnedEntry, key: string, holdings: Holdings) {
  return entryKeys(entry, holdings).includes(key);
}

function judgeTheirs(
  entries: Candidate["theyHave"],
  addresses: ReadonlySet<string>,
  holdings: Holdings,
  mine: readonly MyWant[],
) {
  const { verdict } = collectionVerdict(entries, addresses, holdings);
  const judgeOffers = (keep: (entry: (typeof entries)[number]) => boolean) =>
    collectionVerdict(entries.filter(keep), addresses, holdings);
  const haves = judgeOffers((entry) => entry.swap ?? !entry.sale);
  const sales = judgeOffers((entry) => entry.sale);
  const takesSwaps = mine.some((want) => want.matchHave);
  const takesBuying = mine.some((want) => want.matchSale);
  const swaps = takesSwaps && haves.verdict === "ok";
  const buys = takesBuying && sales.verdict === "ok";
  const relevant = [
    ...(takesSwaps ? [haves.verdict] : []),
    ...(takesBuying ? [sales.verdict] : []),
  ];
  const drop =
    verdict !== "ok" ? verdict : !swaps && !buys && relevant.length > 0 ? bestDrop(relevant) : null;
  return {
    swaps,
    buys,
    drop,
    myListIds: mine
      .filter((want) => (swaps && want.matchHave) || (buys && want.matchSale))
      .map((want) => want.listId),
    partnerListIds: unique([...(swaps ? haves.listIds : []), ...(buys ? sales.listIds : [])]),
    swapMyListIds: swaps ? mine.filter((want) => want.matchHave).map((want) => want.listId) : [],
    swapPartnerListIds: swaps ? haves.listIds : [],
  };
}

function bestDrop(verdicts: Verdict[]): DropReason {
  return verdicts.includes("not_transferable") ? "not_transferable" : "not_owned";
}

export function isIdle(updatedAt: string, now: Date) {
  return now.getTime() - new Date(updatedAt).getTime() >= IDLE_DAYS * DAY_MS;
}

type Rankable = Parameters<typeof matchCounts>[0] & { updatedAt: string };

/** Active before idle, then the mutual score, the sum, and the most recent change. */
export function rankPartners<T extends Rankable>(partners: T[], filter: TradeFilter, now: Date) {
  return partners
    .flatMap((p) => {
      const counts = matchCounts(p);
      return countsFit(filter, counts)
        ? [
            {
              partner: p,
              idle: isIdle(p.updatedAt, now),
              mutual: mutualOf(counts),
              sum: counts.theyHave + counts.youHave,
              at: new Date(p.updatedAt).getTime(),
            },
          ]
        : [];
    })
    .toSorted(
      (x, y) =>
        Number(x.idle) - Number(y.idle) || y.mutual - x.mutual || y.sum - x.sum || y.at - x.at,
    )
    .slice(0, PARTNER_LIMIT)
    .map(({ partner, idle }) => ({ partner, idle }));
}

type Ranked = { userId: string; updatedAt: string; counts: MatchCounts };

export function toRanked(
  partner: Parameters<typeof matchCounts>[0] & { userId: string; updatedAt: string },
): Ranked {
  return { userId: partner.userId, updatedAt: partner.updatedAt, counts: matchCounts(partner) };
}

/** A person's place in For you's One way ranking: the sum of both counts, last change, then id for a total order. */
export function oneWayRankOf(partner: Ranked): OneWayRank {
  return {
    sum: partner.counts.theyHave + partner.counts.youHave,
    at: new Date(partner.updatedAt).getTime(),
    userId: partner.userId,
  };
}

/** A person's place in the Mutual ranking: the score first, then the One way tuple. */
export function mutualRankOf(partner: Ranked): MutualRank {
  return { mutual: mutualOf(partner.counts), ...oneWayRankOf(partner) };
}

function compareRanks(a: OneWayRank & { mutual?: number }, b: OneWayRank & { mutual?: number }) {
  return (
    (b.mutual ?? 0) - (a.mutual ?? 0) ||
    b.sum - a.sum ||
    b.at - a.at ||
    (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0)
  );
}

/** Browse's Mutual order: For you's ranking without its idle tier, since idle posts aren't listed. */
export function mutualOrder<T extends Ranked>(partners: T[]): T[] {
  return partners.toSorted((a, b) => compareRanks(mutualRankOf(a), mutualRankOf(b)));
}

/** Everyone who is Mutual with the viewer, in Mutual order. */
export function mutualPeople<T extends Ranked>(partners: T[]): T[] {
  return mutualOrder(partners.filter((partner) => mutualOf(partner.counts) > 0));
}

/** Everyone who matches the viewer in either direction, most matches first, with no idle tier and no slice. */
export function oneWayPeople<T extends Ranked>(partners: T[]): T[] {
  return partners
    .filter((partner) => partner.counts.theyHave + partner.counts.youHave > 0)
    .toSorted((a, b) => compareRanks(oneWayRankOf(a), oneWayRankOf(b)));
}

export type PartnerIdentity = {
  /** what to call the partner: a Cosmo nickname, a shortened address or the account name */
  name: string;
  /** the profile `name` stands for, when it stands for one */
  address: string | null;
  /** that profile's Cosmo nickname; null when it has none, so a link uses the address */
  nickname: string | null;
  /** on Trade, the partner's other bound addresses among the matched lists; in chat, their other profiles */
  also: AddressRef[];
};

/** Each account's linked addresses, lowercase. */
export function addressesByUser(rows: readonly { userId: string | null; address: string }[]) {
  const map = new Map<string, Set<string>>();
  for (const row of rows) {
    if (!row.userId) continue;
    const set = map.get(row.userId) ?? new Set<string>();
    set.add(row.address.toLowerCase());
    map.set(row.userId, set);
  }
  return map;
}

/** Each address's Cosmo nickname, keyed lowercase. */
export function nicknamesByAddress(rows: readonly AddressRef[]) {
  return new Map(rows.map((row) => [row.address.toLowerCase(), row.nickname]));
}

/**
 * Named by the profile of the list with the most matches: its nickname, else its shortened
 * address. When that list is filed under no profile, the account's default profile names
 * it, else the account name. A list on an address outside `addresses`, the account's own, counts
 * as filed under none, since another account may hold it.
 */
export function toPartnerIdentity(
  accountName: string,
  matchedLists: { profileAddress: string | null; matches: number }[],
  addresses: LinkedProfile[],
): PartnerIdentity {
  const nicknames = nicknamesByAddress(addresses);
  const refOf = (address: string): AddressRef => ({
    address,
    nickname: nicknames.get(address) ?? null,
  });

  const ranked = matchedLists
    .map(({ profileAddress, matches }) => {
      const address = profileAddress?.toLowerCase() ?? null;
      return { address: address !== null && nicknames.has(address) ? address : null, matches };
    })
    .toSorted(
      (x, y) => y.matches - x.matches || Number(y.address !== null) - Number(x.address !== null),
    );
  const bestAddress = ranked[0]?.address ?? null;
  const nickname = bestAddress ? realNickname(bestAddress, refOf(bestAddress).nickname) : null;
  const others = new Set(ranked.flatMap((list) => list.address ?? []));
  if (bestAddress) others.delete(bestAddress);

  if (!bestAddress) {
    const fallback = defaultProfile(addresses);
    if (fallback) return { ...nameProfile(fallback), also: [] };
  }

  return {
    name: nickname ?? (bestAddress ? truncateAddress(bestAddress) : accountName),
    address: bestAddress,
    nickname,
    also: [...others].map(refOf),
  };
}

/** A profile's name: its Cosmo nickname whatever Hide Cosmo ID says, else its shortened address. */
export function nameProfile(profile: AddressRef) {
  const address = profile.address.toLowerCase();
  const nickname = realNickname(address, profile.nickname);
  return { name: nickname ?? truncateAddress(address), address, nickname };
}
