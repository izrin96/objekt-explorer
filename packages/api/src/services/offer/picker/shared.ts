import { toIndexedArtist } from "@repo/cosmo/types/common";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { listEntries, listRule, lists, offer, offerItem, tradePost } from "@repo/db/schema";
import { copyVersion, reprintField } from "@repo/lib/reprint";
import { isSerialEstimated, shownSerial } from "@repo/lib/serial";
import { type SQL, and, asc, desc, eq, gt, inArray, lt, notInArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { wantRatiosOf } from "../../../lib/offer-ask";
import { NOTHING_ASKED, partnerWantsFrom, wantKeysAsked } from "../../../lib/offer-recipient-rules";
import { isWantOnTrade, type itemFlags } from "../../../lib/offer-rules";
import { type MemberRanks, UNRANKED, cursorFor } from "../../../lib/picker-sort";
import {
  collectionNoAfter,
  collectionNoOrder,
  groupedAfter,
  groupedOrder,
  isNotIn,
} from "../../../lib/picker-sort-sql";
import { unique } from "../../../lib/unique";
import { type CollectionFilters } from "../../../schemas/common/filters";
import {
  CANDIDATE_PAGE_SIZE,
  type CandidateCursor,
  type CandidateItem,
  type PartnerList,
  type PartnerPost,
  type PartnerSet,
  type PerList,
  type SalePrices,
} from "../../../schemas/offer";
import type { WantRatios } from "../../../schemas/offer-ask";
import type { PickerTag } from "../../../schemas/trade";
import { postOfListIn } from "../../../schemas/trade-ratio";
import { fetchCollectionsBySlug } from "../../list/collections";
import { isReprint } from "../../objekt/reprint";
import { openOffersWhere } from "../cancel";
import { type IndexedObjekt, lowerOwner, objektColumns } from "../core";
import { myWantsWhere, wantKeysOn } from "../wanted-versions";

export function toCandidate(
  objekt: IndexedObjekt,
  flags: ReturnType<typeof itemFlags>,
  anchored: ReadonlySet<string>,
  listSlug: string | null,
  ratio: number | null = null,
): CandidateItem {
  return {
    collectionSlug: objekt.slug,
    objektId: objekt.id,
    serial: shownSerial(objekt.serial),
    serialEstimated: isSerialEstimated(objekt.mintedAt, anchored.has(objekt.id)),
    ...reprintField(objekt.reprint),
    ...(copyVersion(objekt) === null && { undecided: true as const }),
    ...flags,
    listSlug,
    copies: null,
    bySerial: false,
    ...(ratio !== null && { ratio }),
  };
}

export async function collectionsOf(slugs: string[]) {
  const rows = await fetchCollectionsBySlug(unique(slugs), []);
  return Object.fromEntries(rows.map((row) => [row.slug, row]));
}

export type CandidatesPage = {
  items: CandidateItem[];
  suggested: CandidateItem[];
  nextCursor: CandidateCursor | null;
  nextOffset: number | null;
  listed: boolean;
  /** theirs: false when the partner has no list to ask through; read as true when absent */
  partnerLists?: boolean;
  /** theirs, whole list only: the List choice's lists */
  lists?: PartnerList[];
  /** theirs, whole list only: the partner's want lists on Trade with entries; `buy` is true for a Buy post, a want list that leads its own post */
  wantLists?: { slug: string; name: string; buy: boolean }[];
  /** theirs, whole list only: the partner's posts an offer can be on, in Offer on's order */
  posts?: PartnerPost[];
  /** the partner's offer rules as they apply now, for the builder to follow */
  partnerRules?: PartnerRules;
  /** theirs, whole list only: each sale list's asks, by objekt on lists that show serials and by collection */
  salePrices?: SalePrices;
  /** theirs, whole list only: the conversation's open offer, which sending another one ends */
  openOffer?: OpenOffer | null;
  /** theirs, whole list only: what each list offers of a collection on two or more; absent, `items` is right for every list */
  perList?: PerList;
  sets?: PartnerSet[];
  wanted: string[];
  /** with Only what they want on: each near or loose copy's tag, by collection */
  tags?: Record<string, PickerTag>;
  /** mine, with a want list named: how many copies of each collection here it asks for by hand */
  wantCounts?: Record<string, number>;
  wantRatios?: WantRatios;
  /** mine, grouped: the collections here that are wanted only through a rule */
  byRule?: string[];
  collections: Awaited<ReturnType<typeof collectionsOf>>;
};

export type OpenOffer = { id: number; conversationId: number; mine: boolean };

export type PartnerRules = {
  /** Only offers with what I want: gives come from one want list (`web-trade-offers`); a post without one takes no objekts */
  wantedOnly: boolean;
  /** a want list on Trade with entries, which an offer on no post gives from under `wantedOnly` */
  wantsOnTrade: boolean;
  /** asks come from one post: a have or sale list on Trade, and Let people ask from more than one post off */
  onePost: boolean;
  /** no have or sale list on Trade, and Let people ask for anything I hold off */
  asksClosed: boolean;
};

export const candidatesPage = (page: Partial<CandidatesPage>): CandidatesPage => ({
  items: [],
  suggested: [],
  nextCursor: null,
  nextOffset: null,
  listed: true,
  wanted: [],
  collections: {},
  ...page,
});

export function collectionWhere(filters: Partial<CollectionFilters> | undefined) {
  if (!filters) return [];
  return [
    filters.artist?.length
      ? inArray(collections.artist, filters.artist.map(toIndexedArtist))
      : undefined,
    filters.member?.length ? inArray(collections.member, filters.member) : undefined,
    filters.season?.length ? inArray(collections.season, filters.season) : undefined,
    filters.class?.length ? inArray(collections.class, filters.class) : undefined,
    filters.on_offline?.length ? inArray(collections.onOffline, filters.on_offline) : undefined,
    filters.collection?.length ? inArray(collections.collectionNo, filters.collection) : undefined,
  ];
}

/**
 * The specific objekts the open offer sent to `me` in this conversation gives. A counter may
 * keep them on its get side: the partner put them up, so they need no list.
 */
export async function counteredGives(conversationId: number | null, me: string) {
  if (conversationId === null) return null;
  const rows = await db
    .select({ offerId: offer.id, objektId: offerItem.objektId, slug: offerItem.collectionSlug })
    .from(offer)
    .innerJoin(offerItem, and(eq(offerItem.offerId, offer.id), eq(offerItem.side, "give")))
    .where(
      and(
        eq(offer.conversationId, conversationId),
        eq(offer.status, "open"),
        eq(offer.toUserId, me),
        gt(offer.expiresAt, sql`now()`),
      ),
    );
  if (rows.length === 0) return null;
  return {
    offerId: rows[0]!.offerId,
    objekts: new Map(rows.flatMap((row) => (row.objektId ? [[row.objektId, row.slug]] : []))),
  };
}

export async function openOfferOf(
  conversationId: number | null,
  me: string,
): Promise<OpenOffer | null> {
  if (conversationId === null) return null;
  const [open] = await db
    .select({ id: offer.id, fromUserId: offer.fromUserId })
    .from(offer)
    .where(openOffersWhere(eq(offer.conversationId, conversationId)));
  return open ? { id: open.id, conversationId, mine: open.fromUserId === me } : null;
}

export async function openOfferItems(conversationId: number | null) {
  if (conversationId === null) return null;
  const rows = await db
    .select({
      offerId: offer.id,
      createdAt: offer.createdAt,
      objektId: offerItem.objektId,
      sentAt: offerItem.sentAt,
      giverId: sql<string>`CASE WHEN ${offerItem.side} = 'give' THEN ${offer.fromUserId} ELSE ${offer.toUserId} END`,
    })
    .from(offer)
    .innerJoin(offerItem, eq(offerItem.offerId, offer.id))
    .where(
      and(
        eq(offer.conversationId, conversationId),
        eq(offer.status, "open"),
        gt(offer.expiresAt, sql`now()`),
      ),
    );
  const [first] = rows;
  return first ? { offerId: first.offerId, createdAt: first.createdAt, items: rows } : null;
}

/**
 * What the open offer sent to `me` in this conversation asks of `me`, by objekt and by any
 * copy: a counter may still give them under Only offers with what I want, since the partner
 * asked for them.
 */
export async function counteredAsks(conversationId: number | null, me: string) {
  if (conversationId === null) return NOTHING_ASKED;
  const rows = await db
    .select({ objektId: offerItem.objektId, slug: offerItem.collectionSlug })
    .from(offer)
    .innerJoin(offerItem, and(eq(offerItem.offerId, offer.id), eq(offerItem.side, "get")))
    .where(
      and(
        eq(offer.conversationId, conversationId),
        eq(offer.status, "open"),
        eq(offer.toUserId, me),
        gt(offer.expiresAt, sql`now()`),
      ),
    );
  return {
    objektIds: new Set(rows.flatMap((row) => (row.objektId ? [row.objektId] : []))),
    anyCopySlugs: new Set(rows.flatMap((row) => (row.objektId ? [] : [row.slug]))),
  };
}

/** Of `slugs`, those on the want list `wantListId`, or null when it holds no entry. */
export function wantListWantedAmong(wantListId: number, slugs: string[]) {
  return wantedOn(
    and(eq(lists.id, wantListId), eq(lists.listType, "want"), eq(lists.discoverable, true)),
    slugs,
  );
}

/** Of `slugs`, those on the want lists `ids` on Trade, or null when none of them holds an entry. */
export function wantListsWantedAmong(ids: readonly number[], slugs: string[]) {
  return wantedOn(
    and(inArray(lists.id, [...ids]), eq(lists.listType, "want"), eq(lists.discoverable, true)),
    slugs,
  );
}

function closedWantsWhere(userId: string) {
  return and(
    sql`${lists.id} IN (SELECT coalesce(${tradePost.wantListId}, ${tradePost.leadListId})
      FROM ${tradePost}
      WHERE ${tradePost.userId} = ${userId} AND NOT ${tradePost.openToOffers}
        AND CASE WHEN ${tradePost.wantListId} IS NOT NULL THEN ${tradePost.wantOnTrade}
          ELSE ${tradePost.leadOnTrade} END)`,
    eq(lists.userId, userId),
    eq(lists.listType, "want"),
    eq(lists.discoverable, true),
  );
}

/** Of `slugs`, those on the closed posts' want lists, or null when none of them holds an entry. */
export function closedWantedAmong(userId: string, slugs: string[]) {
  return wantedOn(closedWantsWhere(userId), slugs);
}

export async function partnerWantsOf(userId: string, closedOnly: boolean) {
  const rows = await db
    .select({
      listId: listEntries.listId,
      slug: listEntries.collectionSlug,
      version: listEntries.version,
      byHand: sql<boolean>`bool_or(${listEntries.ruleId} IS NULL)`,
    })
    .from(listEntries)
    .innerJoin(lists, eq(lists.id, listEntries.listId))
    .where(
      closedOnly
        ? closedWantsWhere(userId)
        : and(eq(lists.userId, userId), eq(lists.listType, "want"), eq(lists.discoverable, true)),
    )
    .groupBy(listEntries.listId, listEntries.collectionSlug, listEntries.version);
  return partnerWantsFrom(rows.flatMap((row) => (row.slug ? [{ ...row, slug: row.slug }] : [])));
}

async function wantedOn(where: SQL | undefined, slugs: string[]) {
  const [any] = await db
    .select({ id: listEntries.id })
    .from(listEntries)
    .innerJoin(lists, eq(lists.id, listEntries.listId))
    .where(where)
    .limit(1);
  if (!any) return null;
  if (slugs.length === 0) return new Set<string>();
  return wantKeysOn(where, slugs);
}

export async function myWantsOf(userId: string) {
  const rows = await db
    .selectDistinct({
      listId: listEntries.listId,
      slug: listEntries.collectionSlug,
      version: listEntries.version,
    })
    .from(listEntries)
    .innerJoin(lists, eq(lists.id, listEntries.listId))
    .where(myWantsWhere(userId));
  const wants = rows.flatMap((row) => (row.slug ? [{ ...row, slug: row.slug }] : []));
  return { slugs: unique(wants.map((want) => want.slug)), keys: wantKeysAsked(wants) };
}

function postsHolding(where: SQL) {
  const lead = alias(lists, "lead");
  return db
    .select({
      leadListId: tradePost.leadListId,
      wantListId: tradePost.wantListId,
      leadOnTrade: tradePost.leadOnTrade,
      wantOnTrade: tradePost.wantOnTrade,
      matchHave: tradePost.matchHave,
      ratioGive: tradePost.ratioGive,
      ratioGet: tradePost.ratioGet,
      leadType: lead.listType,
    })
    .from(lists)
    .innerJoin(
      tradePost,
      or(eq(tradePost.leadListId, lists.id), eq(tradePost.wantListId, lists.id)),
    )
    .innerJoin(lead, eq(lead.id, tradePost.leadListId))
    .where(where)
    .orderBy(tradePost.id);
}

async function readWantList(where: SQL, slugs?: string[]) {
  const [posts, rows] = await Promise.all([
    postsHolding(where),
    db
      .select({
        list: {
          id: lists.id,
          userId: lists.userId,
          listType: lists.listType,
          discoverable: lists.discoverable,
          matchHave: lists.matchHave,
          ratio: lists.ratio,
        },
        slug: listEntries.collectionSlug,
        ruleId: listEntries.ruleId,
        ratio: listEntries.ratio,
        ruleRatio: listRule.ratio,
        version: listEntries.version,
      })
      .from(lists)
      .leftJoin(
        listEntries,
        and(
          eq(listEntries.listId, lists.id),
          slugs ? inArray(listEntries.collectionSlug, slugs) : undefined,
        ),
      )
      .leftJoin(listRule, eq(listRule.id, listEntries.ruleId))
      .where(where),
  ]);
  const entries = rows.flatMap(({ list: _, slug, ...entry }) => (slug ? [{ slug, ...entry }] : []));
  const list = rows[0]?.list;
  return {
    list: list ? { ...list, post: postOfListIn(posts, list.id) } : null,
    entries,
    slugs: entries.map((entry) => entry.slug),
  };
}

export const wantListOf = (slug: string) => readWantList(eq(lists.slug, slug));

export async function wantRatiosOn(wantListId: number, slugs: string[]) {
  const { list, entries } = await readWantList(eq(lists.id, wantListId), unique(slugs));
  return list && isWantOnTrade(list) ? wantRatiosOf(list, entries) : null;
}

type OwnedNarrowing = {
  filters?: Partial<CollectionFilters>;
  slugs?: readonly string[] | null;
  where?: SQL;
};

/** The objekt's collection is held twice or more, transferable, over all the addresses together. */
export function isExtra(addresses: string[]) {
  const held = alias(objekts, "held");
  return inArray(
    objekts.collectionId,
    indexer
      .select({ id: held.collectionId })
      .from(held)
      .where(and(inArray(held.owner, addresses), eq(held.transferable, true)))
      .groupBy(held.collectionId)
      .having(sql`count(*) >= 2`),
  );
}

/** What the addresses hold, narrowed; the callers add ordering and limits. */
export function ownedQuery(
  addresses: string[],
  { filters, slugs, where }: OwnedNarrowing,
  extra?: SQL,
) {
  return indexer
    .select(objektColumns)
    .from(objekts)
    .innerJoin(collections, eq(collections.id, objekts.collectionId))
    .where(
      and(
        inArray(objekts.owner, addresses),
        ...collectionWhere(filters),
        slugs ? inArray(collections.slug, [...slugs]) : undefined,
        where,
        extra,
      ),
    );
}

/** The addresses' objekts, newest received first, one page after `cursor`. */
export async function ownedPage(
  addresses: string[],
  cursor: CandidateCursor | undefined,
  narrowing: OwnedNarrowing,
) {
  const after = cursorFor("default", cursor);
  const rows = await ownedQuery(
    addresses,
    narrowing,
    after
      ? or(
          lt(objekts.receivedAt, after.receivedAt),
          and(eq(objekts.receivedAt, after.receivedAt), lt(objekts.id, after.id)),
        )
      : undefined,
  )
    .orderBy(desc(objekts.receivedAt), desc(objekts.id))
    .limit(CANDIDATE_PAGE_SIZE + 1);
  const page = rows.slice(0, CANDIDATE_PAGE_SIZE).map(lowerOwner);
  const last = page.at(-1);
  return {
    page,
    nextCursor:
      rows.length > CANDIDATE_PAGE_SIZE && last
        ? { receivedAt: new Date(last.receivedAt).toISOString(), id: last.id }
        : null,
  };
}

export type PickerOrder = { sort: "default" } | { sort: "collectionNo"; ranks: MemberRanks };

/**
 * The addresses' objekts as whole collections, newest-received collection first, one page after
 * `cursor`: collections are added while they fit `CANDIDATE_PAGE_SIZE`, and one over it is a page
 * of its own. The cursor is the last collection's newest `receivedAt` and its slug.
 *
 * With `first`, its collections come before all the others whatever the sort, and the cursor says
 * in `byRule` which side it ended on. A `cursor` without it was cut ungrouped, and its next page is
 * too.
 */
export async function ownedGroupPage(
  addresses: string[],
  cursor: CandidateCursor | undefined,
  {
    filters,
    slugs,
    where,
    groupsWhere,
    exclude,
    order = { sort: "default" },
    first,
  }: OwnedNarrowing & {
    /** a condition on whole collections; one on copies goes in `where` */
    groupsWhere?: SQL;
    exclude?: readonly string[];
    order?: PickerOrder;
    first?: readonly string[];
  },
) {
  const mine = and(inArray(objekts.owner, addresses), where);
  // aggregated over `objekt` alone: joining `collection` first makes the planner scan it
  const g = indexer.$with("g").as(
    indexer
      .select({
        collectionId: objekts.collectionId,
        received: sql<string>`max(${objekts.receivedAt})`.as("received"),
        n: sql<number>`count(*)::int`.as("n"),
      })
      .from(objekts)
      .where(and(mine, groupsWhere))
      .groupBy(objekts.collectionId),
  );
  const byNo = order.sort === "collectionNo";
  const after = byNo ? cursorFor("collectionNo", cursor) : cursorFor("default", cursor);
  const roster = byNo
    ? sql`unnest(${sql.param([...order.ranks.keys()])}::text[], ${sql.param([...order.ranks.values()])}::int[]) AS r(name, rank)`
    : null;
  const rank = byNo ? sql<number>`coalesce(r.rank, ${UNRANKED}::int)` : sql<number>`0`;
  const lead = after && after.byRule === undefined ? undefined : first;
  const outside = (slug: SQL) => (lead ? isNotIn(slug, lead) : null);
  const windowOrder = groupedOrder(
    outside(sql`${collections.slug}`),
    byNo
      ? collectionNoOrder({
          no: sql`${collections.collectionNo}`,
          rank,
          received: sql`${g.received}`,
          slug: sql`${collections.slug}`,
        })
      : sql`${g.received} desc, ${collections.slug} desc`,
  );
  let wFrom = indexer
    .select({
      collectionId: g.collectionId,
      slug: collections.slug,
      collectionNo: collections.collectionNo,
      member: collections.member,
      rank: rank.as("rank"),
      received: g.received,
      n: g.n,
      before:
        sql<number>`coalesce(sum(${g.n}) over (order by ${windowOrder} rows between unbounded preceding and 1 preceding), 0)::int`.as(
          "before",
        ),
    })
    .from(g)
    .innerJoin(collections, eq(collections.id, g.collectionId))
    .$dynamic();
  if (roster) wFrom = wFrom.leftJoin(roster, sql`r.name = lower(${collections.member})`);
  const w = indexer.$with("w").as(
    wFrom.where(
      and(
        ...collectionWhere(filters),
        slugs ? inArray(collections.slug, [...slugs]) : undefined,
        exclude?.length ? notInArray(collections.slug, [...exclude]) : undefined,
        !after
          ? undefined
          : groupedAfter(
              outside(sql`${collections.slug}`),
              after.byRule,
              "sort" in after
                ? collectionNoAfter(
                    {
                      no: sql`${collections.collectionNo}`,
                      rank,
                      received: sql`${g.received}`,
                      slug: sql`${collections.slug}`,
                    },
                    after,
                  )
                : sql`(${g.received}, ${collections.slug}) < (${after.receivedAt}::timestamptz, ${after.id}::text)`,
            ),
      ),
    ),
  );
  const p = indexer.$with("p").as(
    indexer
      .select()
      .from(w)
      .where(sql`${w.before} = 0 or ${w.before} + ${w.n} <= ${CANDIDATE_PAGE_SIZE}`),
  );
  const rows = await indexer
    .with(g, w, p)
    .select({
      id: objekts.id,
      owner: objekts.owner,
      transferable: objekts.transferable,
      serial: objekts.serial,
      mintedAt: objekts.mintedAt,
      reprint: isReprint,
      slug: p.slug,
      receivedAt: objekts.receivedAt,
      collectionNo: p.collectionNo,
      member: p.member,
      groupRank: p.rank,
      groupReceivedAt: sql<string>`${p.received}::text`,
      more: sql<boolean>`exists (select 1 from ${w} where ${w.before} > 0 and ${w.before} + ${w.n} > ${CANDIDATE_PAGE_SIZE})`,
    })
    .from(p)
    .innerJoin(objekts, and(eq(objekts.collectionId, p.collectionId), mine))
    .orderBy(
      ...(lead ? [isNotIn(sql`${p.slug}`, lead)] : []),
      ...(byNo
        ? [
            collectionNoOrder({
              no: sql`${p.collectionNo}`,
              rank: sql`${p.rank}`,
              received: sql`${p.received}`,
              slug: sql`${p.slug}`,
            }),
          ]
        : [desc(p.received), desc(p.slug)]),
      asc(objekts.serial),
      asc(objekts.id),
    );
  const last = rows.at(-1);
  const group = lead && last ? { byRule: !lead.includes(last.slug) } : undefined;
  return {
    page: rows.map(({ groupReceivedAt: _, groupRank: __, more: ___, ...row }) => lowerOwner(row)),
    nextCursor: !last?.more
      ? null
      : byNo
        ? {
            sort: "collectionNo" as const,
            no: last.collectionNo,
            rank: last.groupRank,
            receivedAt: last.groupReceivedAt,
            slug: last.slug,
            ...group,
          }
        : { receivedAt: last.groupReceivedAt, id: last.slug, ...group },
  };
}
