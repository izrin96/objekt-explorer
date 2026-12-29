import { db } from "@repo/db";
import { listEntries, lists, tradePost } from "@repo/db/schema";
import { UNDECIDED_MS, wantKey } from "@repo/lib/reprint";
import { and, eq, inArray, or } from "drizzle-orm";

import { wantedVersions } from "../../../lib/exact-wants";
import { matchCounts } from "../../../lib/trade-person";
import {
  addressesByUser,
  collectionVerdict,
  copyPairsOf,
  groupByMatchKey,
  matchSides,
  type MyHaves,
  type MyWant,
  type OwnedEntry,
  recount,
  viewerPostOf,
  withVersions,
} from "../../../lib/trade-rank";
import { listTradeStateSql } from "../../../lib/trade-sql";
import { unique } from "../../../lib/unique";
import { mutualOf, type TradeFilter } from "../../../schemas/trade";
import { fetchExactWants } from "../../list/exact-wants";
import { reprintsAmong } from "../../objekt/reprint";
import { matchableList, ownMatchList, postPartnerSql, postRowColumns } from "../lists";
import { type CandidateOptions, fetchTradeCandidates } from "./candidates";
import { fetchAddresses, fetchHoldings } from "./holdings";

/** `postOf` keys every one of the user's paired lists, whatever the sides narrow to. */
export type Sides = ReturnType<typeof matchSides> & ReturnType<typeof viewerPostOf>;

/**
 * The user's bound have and sale lists and their want lists, narrowed by `slug` when it names
 * one of them, and by a one-way `filter`. A have or sale list counts only while bound to a profile.
 */
export async function resolveTradeSides(
  userId: string,
  slug: string | undefined,
  filter: TradeFilter,
): Promise<Sides> {
  const [myLists, rows] = await Promise.all([
    db
      .select({
        id: lists.id,
        slug: lists.slug,
        listType: lists.listType,
        linkedListId: postPartnerSql("lists"),
        takesSwaps: lists.takesSwaps,
        matchHave: lists.matchHave,
        matchSale: lists.matchSale,
      })
      .from(lists)
      .where(and(eq(lists.userId, userId), matchableList, ownMatchList)),
    db.select(postRowColumns).from(tradePost).where(eq(tradePost.userId, userId)),
  ]);
  const named = slug === undefined ? undefined : myLists.find((list) => list.slug === slug);
  return { ...matchSides(myLists, named?.id ?? null, filter), ...viewerPostOf(myLists, rows) };
}

/**
 * The sides' candidates after the ownership check. `ownerIds` narrows them to those accounts,
 * so Browse can count the owners on one page. A copy minted since `undecidedSince` and not marked
 * a reprint may still become one.
 */
export async function recountPartners(
  userId: string,
  sides: Sides,
  filter: TradeFilter,
  {
    undecidedSince = Date.now() - UNDECIDED_MS,
    ...options
  }: CandidateOptions & { undecidedSince?: number } = {},
) {
  const found = await fetchTradeCandidates(userId, sides, filter, options);

  const theyHaveSlugs = unique(found.flatMap((c) => c.theyHave.map((e) => e.slug)));
  const theyWantSlugs = unique(found.flatMap((c) => c.theyWant.map((e) => e.slug)));
  const partnerIds = found.map((c) => c.userId);

  const myListIds = [...sides.haveListIds, ...sides.wantListIds];
  const [entryRows, myLists, addressRows, exact] = await Promise.all([
    found.length === 0
      ? []
      : db
          .select({
            listId: listEntries.listId,
            slug: listEntries.collectionSlug,
            objektId: listEntries.objektId,
          })
          .from(listEntries)
          .where(
            or(
              and(
                inArray(listEntries.listId, sides.haveListIds),
                inArray(listEntries.collectionSlug, theyWantSlugs),
              ),
              and(
                inArray(listEntries.listId, sides.wantListIds),
                inArray(listEntries.collectionSlug, theyHaveSlugs),
              ),
            ),
          ),
    found.length === 0
      ? []
      : db
          .select({
            id: lists.id,
            listType: lists.listType,
            takesSwaps: listTradeStateSql("lists", "takesSwaps"),
            matchSale: listTradeStateSql("lists", "matchSale"),
            matchHave: listTradeStateSql("lists", "matchHave"),
          })
          .from(lists)
          .where(inArray(lists.id, myListIds)),
    fetchAddresses([userId, ...partnerIds]),
    fetchExactWants(
      unique([
        ...sides.wantListIds,
        ...found.flatMap((c) => c.theyWant.map((entry) => entry.listId)),
      ]),
      unique([...theyHaveSlugs, ...theyWantSlugs]),
    ),
  ]);
  const candidates = found.map((c) => ({
    ...c,
    theyWant: c.theyWant.flatMap((entry) =>
      wantedVersions(exact, entry.listId, entry.slug).map((version) => ({ ...entry, version })),
    ),
  }));
  const listOf = new Map(myLists.map((list) => [list.id, list]));
  const myEntries = entryRows.flatMap((entry) => {
    const list = listOf.get(entry.listId);
    return list ? [{ ...entry, ...list }] : [];
  });

  const addressesOf = addressesByUser(addressRows);
  const none = new Set<string>();

  const haveIds = new Set(sides.haveListIds);
  const myHaveEntries: OwnedEntry[] = [];
  const mySaleListIds = new Set<number>();
  const mySwapSaleListIds = new Set<number>();
  const myWants = new Map<string, MyWant[]>();
  for (const entry of myEntries) {
    if (entry.slug === null) continue;
    if (haveIds.has(entry.listId)) {
      myHaveEntries.push({ listId: entry.listId, slug: entry.slug, objektId: entry.objektId });
      if (entry.listType === "sale") mySaleListIds.add(entry.listId);
      if (entry.listType === "sale" && entry.takesSwaps) mySwapSaleListIds.add(entry.listId);
    } else {
      for (const version of wantedVersions(exact, entry.listId, entry.slug)) {
        const key = wantKey(entry.slug, version);
        const held = myWants.get(key) ?? [];
        if (held.some((want) => want.listId === entry.listId)) continue;
        myWants.set(key, [
          ...held,
          { listId: entry.listId, matchSale: entry.matchSale, matchHave: entry.matchHave },
        ]);
      }
    }
  }

  const owned = [
    ...myHaveEntries.map((entry) => ({ entry, userId })),
    ...candidates.flatMap((c) => c.theyHave.map((entry) => ({ entry, userId: c.userId }))),
  ];
  const versioned = unique(
    owned.flatMap(({ entry }) =>
      entry.objektId && exact.slugs.has(entry.slug) ? [entry.objektId] : [],
    ),
  );
  const [held, reprints] = await Promise.all([
    fetchHoldings(
      unique(owned.flatMap(({ entry }) => (entry.objektId ? [entry.objektId] : []))),
      copyPairsOf(
        owned.map(({ entry, userId: owner }) => ({
          slug: entry.slug,
          objektId: entry.objektId,
          addresses: addressesOf.get(owner) ?? none,
        })),
      ),
    ),
    reprintsAmong(versioned),
  ]);
  const holdings = withVersions(held, versioned, reprints, undecidedSince);

  const myAddresses = addressesOf.get(userId) ?? none;
  const judge = (entries: OwnedEntry[]) =>
    new Map(
      [...groupByMatchKey(entries, holdings)].map(([key, group]) => [
        key,
        collectionVerdict(group, myAddresses, holdings),
      ]),
    );
  const myHaves: MyHaves = {
    all: judge(myHaveEntries),
    trade: judge(
      myHaveEntries.filter(
        (entry) => !mySaleListIds.has(entry.listId) || mySwapSaleListIds.has(entry.listId),
      ),
    ),
    sale: judge(myHaveEntries.filter((entry) => mySaleListIds.has(entry.listId))),
  };

  return {
    recounted: candidates.map((c) =>
      recount(c, addressesOf.get(c.userId) ?? none, holdings, myWants, myHaves, sides),
    ),
    addressRows,
  };
}

/**
 * The sides Compare with names, or all of the user's lists. Mutual needs both directions, so a
 * list that compares one way reads as all lists there.
 */
export async function resolveCompareSides(
  userId: string,
  slug: string | undefined,
  mutual: boolean,
): Promise<Sides> {
  const sides = await resolveTradeSides(userId, slug, "all");
  const bothWays = sides.haveListIds.length > 0 && sides.wantListIds.length > 0;
  return mutual && !bothWays && sides.listId !== null
    ? resolveTradeSides(userId, undefined, "all")
    : sides;
}

/**
 * Which of `partnerIds` are the user's Mutual people (Can swap on For you) over the lists the
 * alert for `listSlug` opens, `/trade/for-you?match=mutual&list=<listSlug>`, so the alert and the
 * page agree. After the ownership check, read live, never cached: the alert job needs current
 * ownership.
 */
export async function mutualPartnerIds(
  userId: string,
  listSlug: string,
  partnerIds: string[],
  undecidedSince?: number,
) {
  if (partnerIds.length === 0) return new Set<string>();
  const sides = await resolveCompareSides(userId, listSlug, true);
  const { recounted } = await recountPartners(userId, sides, "mutual", {
    ownerIds: partnerIds,
    limit: partnerIds.length,
    undecidedSince,
  });
  return new Set(
    recounted
      .filter((partner) => mutualOf(matchCounts(partner)) > 0)
      .map((partner) => partner.userId),
  );
}
