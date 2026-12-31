import { db } from "@repo/db";
import { conversation, listEntries, lists, tradePost } from "@repo/db/schema";
import { copyVersion } from "@repo/lib/reprint";
import { and, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { holdsMessage, pairKey } from "../../../lib/chat-rules";
import {
  askedKeys,
  chooseGives,
  chooseSets,
  type CopyVersions,
  fitsKeys,
  fittingItems,
  fillMatches,
  itemsOnLists,
  postSides,
  matchesThrough,
  nearGroups,
  type PartnerEntry,
  withNearWants,
} from "../../../lib/offer-prefill";
import { anyClosedOnTrade, oneListOf } from "../../../lib/offer-recipient-rules";
import { itemFlags } from "../../../lib/offer-rules";
import { bestPairing, matchCounts } from "../../../lib/trade-person";
import type { Match } from "../../../lib/trade-rank";
import { postRowSql } from "../../../lib/trade-sql";
import { unique } from "../../../lib/unique";
import { type ChatTarget } from "../../../schemas/chat";
import {
  type CandidateCursor,
  type CandidateItem,
  type PartnerSet,
  type PickerNarrowing,
} from "../../../schemas/offer";
import type { NearVerb } from "../../../schemas/trade";
import { entryRatioOf, postOfListIn } from "../../../schemas/trade-ratio";
import { chatSafety, fetchPref } from "../../chat";
import { fetchExactWants } from "../../list/exact-wants";
import { anchoredSerialIds } from "../../objekt/serial-anchored";
import { personNear } from "../../trade/feed/near";
import { askableOnTrade, matchableList, postPartnerSql } from "../../trade/lists";
import { recountPartners, resolveCompareSides } from "../../trade/matches";
import {
  type Addressed,
  type IndexedObjekt,
  fetchCopies,
  fetchObjekts,
  linkedAddresses,
  openOfferHolders,
  partnerHasLists,
  partnerRowsOf,
  refuseOffer,
  reservedIds,
  resolveAddressed,
} from "../core";
import { mineCandidates } from "./mine";
import {
  type CandidatesPage,
  type PartnerRules,
  candidatesPage,
  collectionsOf,
  closedWantedAmong,
  openOfferOf,
  toCandidate,
} from "./shared";
import {
  partnerListChoices,
  postChoices,
  resolveTheirItems,
  theirCandidates,
  theirPickerPage,
} from "./theirs";

export async function offerCandidates(
  me: string,
  meCreatedAt: Date,
  input: {
    conversationId?: number;
    target?: ChatTarget;
    side: "mine" | "theirs" | "theirs-collection";
    cursor?: CandidateCursor;
    offset?: number;
  } & PickerNarrowing,
): Promise<CandidatesPage> {
  const addressed = await resolveAddressed(me, meCreatedAt, input);
  if (input.side !== "mine") {
    const safety = await (addressed.start?.safety ?? chatSafety(me, addressed.partnerId));
    if (safety.blocked || safety.partnerTradeBlocked) refuseOffer("not_accepting");
    if (input.side === "theirs-collection") return candidatesPage({ listed: false });
  }
  const withRules = input.side === "theirs" && input.offset === undefined;
  const [page, partnerRules] = await Promise.all([
    sidePage(me, addressed, input),
    withRules ? partnerRulesOf(addressed.partnerId) : undefined,
  ]);
  return partnerRules ? { ...page, partnerRules } : page;
}

async function sidePage(
  me: string,
  addressed: Addressed,
  input: Parameters<typeof offerCandidates>[2],
): Promise<CandidatesPage> {
  if (input.side === "mine") return mineCandidates(me, addressed, input.cursor, input);
  if (input.offset !== undefined) return theirPickerPage(me, addressed, input.offset, input);
  const [page, choices, openOffer] = await Promise.all([
    theirCandidates(me, addressed, { forBuilder: true }),
    partnerListChoices(addressed),
    openOfferOf(addressed.conversationId, me),
  ]);
  return {
    ...page,
    lists: choices.lists,
    wantLists: choices.wantLists,
    posts: choices.posts,
    openOffer,
  };
}

async function partnerRulesOf(partnerId: string): Promise<PartnerRules> {
  const [rows, hasLists, wants] = await Promise.all([
    partnerRowsOf(partnerId),
    partnerHasLists(partnerId),
    closedWantedAmong(partnerId, []),
  ]);
  return {
    wantedOnly: anyClosedOnTrade(rows),
    wantsOnTrade: wants !== null,
    onePost: hasLists,
    asksClosed: !hasLists,
  };
}

type SuggestInput = {
  partnerId: string;
  list?: string;
  mutual?: boolean;
  postId?: number;
  post?: string;
  lead?: string;
};

export async function suggestOffer(
  me: string,
  { partnerId, list, mutual, postId, post, lead }: SuggestInput,
): Promise<Suggestion> {
  if (partnerId === me) refuseOffer("self");
  const empty = {
    give: [] as CandidateItem[],
    get: [] as CandidateItem[],
    matched: { give: 0, get: 0 },
    near: [] as SuggestedNear[],
    postName: null as string | null,
    postSlug: null as string | null,
    postId: null as number | null,
    wantSlug: null as string | null,
    collections: {},
  };
  const named = postId !== undefined ? { postId } : post !== undefined ? { slug: post } : null;
  const { userLow, userHigh } = pairKey(me, partnerId);
  const [safety, sides, postLists, existing, pref, partnerLists] = await Promise.all([
    chatSafety(me, partnerId),
    resolveCompareSides(me, list, mutual ?? false),
    named === null ? null : postListsOf(partnerId, named),
    db
      .select({ id: conversation.id, lastMessageId: conversation.lastMessageId })
      .from(conversation)
      .where(and(eq(conversation.userLow, userLow), eq(conversation.userHigh, userHigh))),
    fetchPref(partnerId),
    named === null
      ? db
          .select({
            id: lists.id,
            slug: lists.slug,
            name: lists.name,
            listType: lists.listType,
            row: postRowSql("lists"),
          })
          .from(lists)
          .where(
            and(
              eq(lists.userId, partnerId),
              or(askableOnTrade, and(eq(lists.listType, "want"), eq(lists.discoverable, true))),
            ),
          )
          .orderBy(lists.id)
      : null,
  ]);
  if (safety.blocked || safety.tradeBlocked || safety.partnerTradeBlocked) return empty;
  if (named !== null && !postLists) return empty;
  const held = holdsMessage(existing[0]?.lastMessageId);
  if (!held && pref.allow === "nobody") return empty;
  if (sides.haveListIds.length === 0 && sides.wantListIds.length === 0) return empty;

  const [{ recounted }, nearLists] = await Promise.all([
    recountPartners(me, sides, "all", { ownerIds: [partnerId], skipHiddenPosts: false }),
    personNear(
      me,
      partnerId,
      list === undefined ? null : sides,
      postLists ? new Set([...postLists.offerIds, ...postLists.wantIds]) : undefined,
    ),
  ]);
  const partner = recounted.find((row) => row.userId === partnerId);
  const swapPair = partner ? matchCounts(partner).swapPair : null;
  const pairLead = swapPair && partner ? bestPairing(partner)?.theirLead : undefined;
  const filled = partner
    ? fillMatches(partner, swapPair, postLists ?? undefined)
    : { get: [], give: [] };
  const rowCut = named === null && !swapPair;
  const getAll = rowCut ? matchesThrough(partner?.theyHaveIWant ?? [], undefined) : filled.get;
  const giveAll = rowCut ? matchesThrough(partner?.iHaveTheyWant ?? [], undefined) : [];
  const leadPost = rowCut
    ? chooseList(
        getAll,
        (partnerLists ?? []).filter((row) => row.listType !== "want"),
        lead,
      )
    : null;
  const giveWant = rowCut
    ? chooseList(
        giveAll,
        (partnerLists ?? []).filter((row) => row.listType === "want"),
        lead,
      )
    : null;
  const onPostGet = leadPost
    ? getAll.filter((match) => match.partnerListIds.includes(leadPost.id))
    : filled.get;
  const giveOne = giveWant
    ? giveAll.filter((match) => match.partnerListIds.includes(giveWant.id))
    : [];
  const giveWins = rowCut && giveOne.length > onPostGet.length;
  const onePost = giveWins ? null : leadPost;
  const getMatches = giveWins ? [] : onPostGet;
  const giveMatches = rowCut ? (giveWins ? giveOne : []) : filled.give;
  const offerIds = onePost ? new Set([onePost.id]) : postLists?.offerIds;

  const addressed: Addressed = {
    partnerId,
    conversationId: existing[0]?.id ?? null,
    empty: !held,
    start: null,
  };
  const nearWanted = nearGroups(nearLists, {
    give: new Set(
      matchesThrough(partner?.iHaveTheyWant ?? [], postLists?.wantIds).map((match) => match.slug),
    ),
    get: new Set(
      matchesThrough(partner?.theyHaveIWant ?? [], postLists?.offerIds).map((match) => match.slug),
    ),
  });
  const matchedRow = giveWins
    ? giveWant!.row
    : (onePost?.row ?? postLists?.row ?? swapPair?.theirPostId ?? null);
  const theirsRead =
    getMatches.length > 0 || nearWanted.some((group) => group.side === "get")
      ? resolveTheirItems(me, addressed)
      : null;
  const [theirs, mine, offered, [pairPost], [matchedPost], near] = await Promise.all([
    getMatches.length === 0 ? null : theirsRead,
    giveMatches.length === 0 ? NO_COPIES : myCopies(me, giveMatches, addressed.conversationId),
    partnerEntries(
      partnerId,
      getMatches.flatMap((match) => match.partnerListIds),
      getMatches.map((match) => match.slug),
    ),
    !onePost && !postLists && pairLead !== undefined && getMatches.length > 0
      ? db
          .select({ slug: lists.slug, name: lists.name })
          .from(lists)
          .where(and(eq(lists.id, pairLead), eq(lists.userId, partnerId)))
      : [],
    matchedRow === null ? [] : postChoices(addressed, matchedRow),
    nearPicks(me, addressed, nearWanted, theirsRead),
  ]);
  const give = givePicks(
    mine,
    giveMatches,
    giveWins ? new Set([giveWant!.id]) : postLists?.wantIds,
  );
  const got = getPicks(
    theirs,
    offered,
    getMatches.map((match) => ({
      ...match,
      partnerListIds: match.partnerListIds.filter((id) => !offerIds || offerIds.has(id)),
    })),
  );
  const listName = giveWins
    ? giveWant!.name
    : (onePost?.name ?? pairPost?.name ?? postLists?.name ?? null);
  return {
    give: give.items,
    get: got.items,
    matched: { give: give.matched, get: got.matched },
    ...(got.sets.length > 0 && { sets: got.sets }),
    ...(got.leftOut > 0 && { leftOut: got.leftOut }),
    near,
    postName: listName && (matchedPost?.name ?? listName),
    wantSlug: giveWins ? giveWant!.slug : null,
    postSlug: onePost?.slug ?? pairPost?.slug ?? postLists?.slug ?? null,
    postId: giveWins
      ? giveWant!.row
      : (onePost?.row ?? (pairPost ? swapPair!.theirPostId : null) ?? postLists?.row ?? null),
    collections: await collectionsOf(
      [
        ...give.items,
        ...got.items,
        ...near.flatMap((group) => group.items),
        ...[...got.sets, ...near.flatMap((group) => group.sets ?? [])].flatMap((set) => set.items),
      ].map((item) => item.collectionSlug),
    ),
  };
}

type TheirItems = Awaited<ReturnType<typeof resolveTheirItems>>;

function getPicks(
  theirs: TheirItems | null,
  offered: readonly PartnerEntry[],
  matches: readonly Pick<Match, "slug" | "myListIds" | "partnerListIds" | "wants">[],
) {
  return chooseSets(
    matches.map((match) => {
      const { slug, partnerListIds } = match;
      const keys = askedKeys(match, match.myListIds);
      const on = itemsOnLists(theirs?.items ?? [], offered, slug, new Set(partnerListIds));
      return {
        slug,
        ...(theirs ? fittingItems(on, keys, theirs.versions) : { items: on }),
        lists: new Set(partnerListIds.flatMap((id) => theirs?.listSlugs.get(id) ?? [])),
        setFits: (set: PartnerSet) =>
          theirs?.setMembers
            .get(set.id)
            ?.some((member) => member.slug === slug && fitsKeys(slug, member.version, keys)) ??
          false,
      };
    }),
    theirs?.sets ?? [],
  );
}

function chooseList<T extends { id: number; slug: string }>(
  matches: readonly { partnerListIds: readonly number[] }[],
  candidates: readonly T[],
  lead: string | undefined,
) {
  const chosen = oneListOf(matches, candidates, lead);
  return candidates.find((row) => row.id === chosen) ?? null;
}

type Suggestion = {
  give: CandidateItem[];
  get: CandidateItem[];
  matched: { give: number; get: number };
  sets?: PartnerSet[];
  leftOut?: number;
  near: SuggestedNear[];
  /** the post's own name; without it, its list's */
  postName: string | null;
  postSlug: string | null;
  /** the post (`trade_post` row) the matches came from */
  postId: number | null;
  /** the want list You give's matches came from, when You give won */
  wantSlug: string | null;
  collections: Awaited<ReturnType<typeof collectionsOf>>;
};

export type SuggestedNear = {
  side: "give" | "get";
  verb: NearVerb;
  items: CandidateItem[];
  sets?: PartnerSet[];
};

async function nearPicks(
  me: string,
  addressed: Addressed,
  wanted: ReturnType<typeof nearGroups>,
  theirsRead: ReturnType<typeof resolveTheirItems> | null,
): Promise<SuggestedNear[]> {
  if (wanted.length === 0) return [];
  const gives = wanted.filter((group) => group.side === "give").flatMap((group) => group.matches);
  const gets = wanted.filter((group) => group.side === "get").flatMap((group) => group.matches);
  const [mine, theirs, offered, exact] = await Promise.all([
    gives.length === 0 ? NO_COPIES : myCopies(me, gives, addressed.conversationId),
    gets.length === 0 ? null : theirsRead,
    partnerEntries(
      addressed.partnerId,
      gets.flatMap((match) => match.partnerListIds),
      gets.map((match) => match.slug),
    ),
    fetchExactWants(
      unique([
        ...gives.flatMap((match) => match.partnerListIds),
        ...gets.flatMap((match) => match.myListIds),
      ]),
      unique([...gives, ...gets].map((match) => match.slug)),
    ),
  ]);
  return wanted.flatMap(({ side, verb, matches }): SuggestedNear[] => {
    if (side === "get") {
      const { items, sets } = getPicks(theirs, offered, withNearWants(matches, side, exact));
      if (items.length + sets.length === 0) return [];
      return [{ side, verb, items, ...(sets.length > 0 && { sets }) }];
    }
    const { items } = givePicks(mine, withNearWants(matches, side, exact));
    return items.length > 0 ? [{ side, verb, items }] : [];
  });
}

async function postListsOf(partnerId: string, named: { postId: number } | { slug: string }) {
  const columns = { id: lists.id, slug: lists.slug, name: lists.name, listType: lists.listType };
  const where = and(eq(lists.userId, partnerId), eq(lists.discoverable, true), matchableList);
  if ("postId" in named) {
    const rows = await db
      .select({ ...columns, lead: sql<boolean>`${lists.id} = ${tradePost.leadListId}` })
      .from(tradePost)
      .innerJoin(lists, or(eq(lists.id, tradePost.leadListId), eq(lists.id, tradePost.wantListId)))
      .where(and(eq(tradePost.id, named.postId), eq(tradePost.userId, partnerId), where));
    const lead = rows.find((row) => row.lead);
    if (!lead) return null;
    return { ...postSides(rows), slug: lead.slug, row: named.postId };
  }
  const slug = named.slug;
  const pair = alias(lists, "named");
  const rows = await db
    .select({ ...columns, row: postRowSql("lists") })
    .from(lists)
    .where(
      and(
        where,
        or(
          eq(lists.slug, slug),
          inArray(
            lists.id,
            db
              .select({ id: postPartnerSql("named") })
              .from(pair)
              .where(eq(pair.slug, slug)),
          ),
        ),
      ),
    );
  const own = rows.find((row) => row.slug === slug);
  if (!own) return null;
  return { ...postSides(rows), slug, row: own.row };
}

async function partnerEntries(partnerId: string, ids: number[], slugs: string[]) {
  if (ids.length === 0 || slugs.length === 0) return [];
  const [posts, rows] = await Promise.all([
    partnerRowsOf(partnerId),
    db
      .select({
        listId: lists.id,
        listSlug: lists.slug,
        hideSerial: lists.hideSerial,
        collectionSlug: listEntries.collectionSlug,
        objektId: listEntries.objektId,
        listType: lists.listType,
        ownRatio: listEntries.ratio,
        listRatio: lists.ratio,
      })
      .from(listEntries)
      .innerJoin(lists, eq(lists.id, listEntries.listId))
      .where(
        and(
          inArray(lists.id, unique(ids)),
          inArray(listEntries.collectionSlug, slugs),
          isNull(listEntries.bundleId),
        ),
      )
      .orderBy(listEntries.id),
  ]);
  const postOf = new Map(unique(ids).map((id) => [id, postOfListIn(posts, id)]));
  return rows.flatMap(({ listType, ownRatio, listRatio, ...row }): PartnerEntry[] =>
    row.collectionSlug === null
      ? []
      : [
          {
            ...row,
            collectionSlug: row.collectionSlug,
            ratio:
              listType === "have"
                ? entryRatioOf(ownRatio, { ratio: listRatio, post: postOf.get(row.listId)! })
                : null,
          },
        ],
  );
}

async function myCopies(
  me: string,
  matches: Pick<Match, "slug" | "myListIds">[],
  conversationId: number | null,
) {
  const listIds = unique(matches.flatMap((match) => match.myListIds));
  const slugs = unique(matches.map((match) => match.slug));
  const entries = await db
    .select({
      listSlug: lists.slug,
      collectionSlug: listEntries.collectionSlug,
      objektId: listEntries.objektId,
    })
    .from(listEntries)
    .innerJoin(lists, eq(lists.id, listEntries.listId))
    .where(and(inArray(listEntries.listId, listIds), inArray(listEntries.collectionSlug, slugs)))
    .orderBy(listEntries.id);
  const offering = entries.filter((entry) => entry.collectionSlug !== null);
  const addresses = [...((await linkedAddresses([me])).get(me) ?? [])];
  const [tokens, copies] = await Promise.all([
    fetchObjekts(offering.flatMap((e) => (e.objektId ? [e.objektId] : []))),
    fetchCopies(
      unique(offering.flatMap((e) => (e.objektId === null ? [e.collectionSlug!] : []))),
      addresses,
    ),
  ]);
  const owned = new Set(addresses);
  const found = new Map<string, { objekt: IndexedObjekt; listSlug: string }>();
  for (const entry of offering) {
    const held = entry.objektId
      ? [tokens.get(entry.objektId)].filter((o) => o?.slug === entry.collectionSlug)
      : copies.filter((o) => o.slug === entry.collectionSlug);
    for (const objekt of held) {
      if (objekt && owned.has(objekt.owner) && !found.has(objekt.id)) {
        found.set(objekt.id, { objekt, listSlug: entry.listSlug });
      }
    }
  }
  const ids = [...found.keys()];
  const [reserved, holders, anchored] = await Promise.all([
    reservedIds(ids),
    openOfferHolders(ids, me),
    anchoredSerialIds(ids),
  ]);
  const versions: CopyVersions = {
    byId: new Map([...found.values()].map(({ objekt }) => [objekt.id, copyVersion(objekt)])),
    bySlug: new Map(),
  };
  return {
    items: [...found.values()].map(({ objekt, listSlug }) =>
      toCandidate(objekt, itemFlags(objekt, reserved, holders, conversationId), anchored, listSlug),
    ),
    versions,
  };
}

const NO_COPIES = { items: [], versions: { byId: new Map(), bySlug: new Map() } };

function givePicks(
  mine: Awaited<ReturnType<typeof myCopies>>,
  matches: readonly Pick<Match, "slug" | "partnerListIds" | "wants">[],
  listsOf?: ReadonlySet<number>,
) {
  return chooseGives(
    matches.map((match) => {
      const narrowed = match.partnerListIds.filter((id) => !listsOf || listsOf.has(id));
      const keys = askedKeys(match, narrowed.length > 0 ? narrowed : match.partnerListIds);
      const own = mine.items.filter((item) => item.collectionSlug === match.slug);
      return { slug: match.slug, items: fittingItems(own, keys, mine.versions).items };
    }),
  );
}
