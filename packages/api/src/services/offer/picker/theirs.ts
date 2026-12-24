import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections } from "@repo/db/indexer/schema";
import { listEntries, lists, tradePost } from "@repo/db/schema";
import { type AnyColumn, and, eq, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { anyCopyItem, anyEntryOf } from "../../../lib/offer-any-item";
import { orderByCollection, pageByCollection } from "../../../lib/offer-paging";
import { perListOf } from "../../../lib/offer-per-list";
import { anyCopyScope, entryObjektId, inAnyCopyScope, itemFlags } from "../../../lib/offer-rules";
import { heldCopies, saleAsksOf } from "../../../lib/offer-sale-asks";
import { byCollectionNo, memberRanks, rankOf } from "../../../lib/picker-sort";
import { copyKey } from "../../../lib/trade-rank";
import { unique } from "../../../lib/unique";
import type { CollectionFilters } from "../../../schemas/common/filters";
import {
  CANDIDATE_PAGE_SIZE,
  type CandidateItem,
  type PartnerList,
  type PartnerPost,
  type PickerNarrowing,
} from "../../../schemas/offer";
import { getArtists } from "../../artist";
import { anchoredSerialIds } from "../../objekt/serial-anchored";
import { pickerTagsFor } from "../../trade/feed/near";
import { askableOnTrade, postPartnerSql } from "../../trade/lists";
import {
  type Addressed,
  type IndexedObjekt,
  allowedEntries,
  fetchCopies,
  fetchObjekts,
  linkedAddresses,
  openAnyCopyLegs,
  openOfferHolders,
  partnerHasLists,
  reservedIds,
} from "../core";
import {
  candidatesPage,
  collectionWhere,
  collectionsOf,
  counteredGives,
  toCandidate,
  wantSlugsOf,
} from "./shared";

async function collectionKeysOf(slugs: string[], filters?: Partial<CollectionFilters>) {
  if (slugs.length === 0) return new Map<string, { no: string; member: string }>();
  const rows = await indexer
    .select({ slug: collections.slug, no: collections.collectionNo, member: collections.member })
    .from(collections)
    .where(and(inArray(collections.slug, slugs), ...collectionWhere(filters)));
  return new Map(rows.map((row) => [row.slug, { no: row.no, member: row.member }]));
}

async function myWantsIf(me: string, matchOnly: boolean | undefined) {
  return matchOnly ? new Set(await wantSlugsOf(me)) : null;
}

/**
 * The allowed list entries resolved against the partner's current wallet; `forBuilder` adds each
 * sale list's asks and each list's own view of shared collections, from rows already read.
 */
export async function resolveTheirItems(
  me: string,
  addressed: Addressed,
  { fromList, forBuilder }: { fromList?: string; forBuilder?: boolean } = {},
) {
  const { partnerId } = addressed;
  const [entries, linked, kept, hasLists] = await Promise.all([
    allowedEntries(addressed, undefined, fromList),
    linkedAddresses([partnerId]),
    fromList ? null : counteredGives(addressed.conversationId, me),
    partnerHasLists(partnerId),
  ]);
  const keptIds = [...(kept?.objekts.keys() ?? [])];
  const theirs = linked.get(partnerId) ?? new Set<string>();
  const addresses = [...theirs];
  const anySlugs = unique(entries.map((e) => e.collectionSlug));
  const entriesBySlug = Map.groupBy(entries, (e) => e.collectionSlug);
  const scope = anyCopyScope(entries);
  const bySerial = new Set(
    entries.flatMap((e) => (entryObjektId(e) === null && !e.hideSerial ? [e.collectionSlug] : [])),
  );
  const listedAsAny = new Set(
    entries.flatMap((e) => (entryObjektId(e) === null ? [e.collectionSlug] : [])),
  );

  const [tokens, copies, promised] = await Promise.all([
    fetchObjekts([...entries.flatMap((e) => entryObjektId(e) ?? []), ...keptIds]),
    fetchCopies([...listedAsAny], addresses),
    openAnyCopyLegs([{ userId: partnerId, slugs: anySlugs }]),
  ]);
  const ids = unique([...tokens.keys(), ...copies.map((o) => o.id)]);
  const [reserved, holders, anchored] = await Promise.all([
    reservedIds(ids),
    openOfferHolders(ids, me),
    anchoredSerialIds(ids),
  ]);
  const flags = (objekt: IndexedObjekt) =>
    itemFlags(objekt, reserved, holders, addressed.conversationId);

  const named = [...tokens.values()].filter((o) => theirs.has(o.owner) && !listedAsAny.has(o.slug));
  const spareIds = new Map<string, string[]>();
  for (const o of [...copies, ...named]) {
    if (o.transferable && !reserved.has(o.id) && inAnyCopyScope(scope, o)) {
      spareIds.set(o.slug, [...(spareIds.get(o.slug) ?? []), o.id]);
    }
  }

  const items: CandidateItem[] = [];
  const anyAt: { slug: string; at: number }[] = [];
  const seen = new Set<string>();
  const started = new Set<string>();
  for (const entry of entries) {
    const slug = entry.collectionSlug;
    if (!started.has(slug)) {
      started.add(slug);
      anyAt.push({ slug, at: items.length });
    }
    const objektId = entryObjektId(entry);
    if (objektId !== null) {
      const objekt = tokens.get(objektId);
      if (!objekt || !theirs.has(objekt.owner) || objekt.slug !== slug) continue;
      if (seen.has(objekt.id)) continue;
      seen.add(objekt.id);
      items.push(toCandidate(objekt, flags(objekt), anchored, entry.listSlug, entry.ratio));
      continue;
    }
    if (entry.hideSerial) continue;
    for (const objekt of copies) {
      if (objekt.slug !== slug || seen.has(objekt.id)) continue;
      seen.add(objekt.id);
      items.push(toCandidate(objekt, flags(objekt), anchored, entry.listSlug, entry.ratio));
    }
  }

  for (const id of keptIds) {
    const objekt = tokens.get(id);
    if (!objekt || seen.has(id) || !theirs.has(objekt.owner)) continue;
    seen.add(id);
    items.push(toCandidate(objekt, flags(objekt), anchored, null));
  }

  const shownBySlug = Map.groupBy(
    items.filter((item) => item.objektId !== null),
    (item) => item.collectionSlug,
  );
  const placed: { at: number; item: CandidateItem }[] = [];
  for (const { slug, at } of anyAt) {
    const slugEntries = entriesBySlug.get(slug)!;
    const decided = anyCopyItem({
      entries: slugEntries,
      spareIds: spareIds.get(slug) ?? [],
      promised: promised.get(copyKey(partnerId, slug)) ?? 0,
      shown: (shownBySlug.get(slug) ?? []).map((item) => ({
        id: item.objektId!,
        transferable: item.transferable,
        reserved: item.reserved,
        inScope: inAnyCopyScope(scope, { id: item.objektId!, slug }),
      })),
    });
    if (!decided) continue;
    const ratio = anyEntryOf(slugEntries)!.ratio;
    placed.push({
      at,
      item: {
        collectionSlug: slug,
        objektId: null,
        serial: null,
        serialEstimated: false,
        transferable: true,
        reserved: false,
        inOpenOffer: [],
        listSlug: decided.listSlug,
        copies: decided.copies,
        bySerial: bySerial.has(slug),
        hidden: decided.hidden,
        ...(ratio !== null && { ratio }),
      },
    });
  }
  const ordered: CandidateItem[] = [];
  let next = 0;
  for (let i = 0; i <= items.length; i++) {
    while (next < placed.length && placed[next]!.at === i) ordered.push(placed[next++]!.item);
    if (i < items.length) ordered.push(items[i]!);
  }

  const held = forBuilder && heldCopies([...tokens.values(), ...copies], theirs, reserved);
  return {
    items: ordered,
    listed: entries.length > 0 || keptIds.length > 0,
    partnerLists: hasLists,
    ...(held && {
      salePrices: saleAsksOf(entries, held),
      perList: perListOf(entries, held, (slug) => promised.get(copyKey(partnerId, slug)) ?? 0),
    }),
  };
}

/**
 * The partner's lists on Trade, for the picker's List choice, their want lists on Trade with
 * entries (`buy` is true for a Buy post, a want list that leads its own post), and the posts an
 * offer can be on, for Offer on.
 */
export async function partnerListChoices(addressed: Addressed): Promise<{
  lists: PartnerList[];
  wantLists: { slug: string; name: string; buy: boolean }[];
  posts: PartnerPost[];
}> {
  const [rows, posts] = await Promise.all([listChoiceRows(addressed), postChoices(addressed)]);
  return {
    lists: rows.flatMap((row) =>
      row.type === "have" || row.type === "sale"
        ? [{ slug: row.slug, name: row.name, type: row.type, want: row.want }]
        : [],
    ),
    wantLists: rows.flatMap((row) =>
      row.type === "want" && row.filled ? [{ slug: row.slug, name: row.name, buy: row.buy }] : [],
    ),
    posts,
  };
}

function listChoiceRows(addressed: Addressed) {
  const wantHalf = alias(lists, "want_half");
  return db
    .select({
      slug: lists.slug,
      name: lists.name,
      type: lists.listType,
      want: wantHalf.slug,
      filled: sql<boolean>`EXISTS (SELECT 1 FROM ${listEntries} WHERE ${listEntries.listId} = ${lists.id})`,
      buy: sql<boolean>`NOT EXISTS (SELECT 1 FROM ${tradePost} WHERE ${tradePost.wantListId} = ${lists.id})`,
    })
    .from(lists)
    .leftJoin(
      wantHalf,
      and(
        eq(wantHalf.id, postPartnerSql("lists")),
        eq(wantHalf.listType, "want"),
        eq(wantHalf.discoverable, true),
        sql`EXISTS (SELECT 1 FROM ${listEntries} WHERE ${listEntries.listId} = ${wantHalf.id})`,
      ),
    )
    .where(
      and(
        eq(lists.userId, addressed.partnerId),
        or(askableOnTrade, and(eq(lists.listType, "want"), eq(lists.discoverable, true))),
      ),
    )
    .orderBy(lists.id);
}

async function postChoices(addressed: Addressed): Promise<PartnerPost[]> {
  const want = alias(lists, "row_want");
  const filled = (id: AnyColumn) =>
    sql`EXISTS (SELECT 1 FROM ${listEntries} WHERE ${listEntries.listId} = ${id})`;
  const buy = and(
    eq(lists.listType, "want"),
    eq(lists.discoverable, true),
    filled(lists.id),
    sql`NOT EXISTS (SELECT 1 FROM ${tradePost} paired WHERE paired.want_list_id = ${lists.id})`,
  );
  const rows = await db
    .select({
      postId: tradePost.id,
      lead: lists.slug,
      want: want.slug,
      buy: sql<boolean>`${lists.listType} = 'want'`,
      openToOffers: tradePost.openToOffers,
    })
    .from(tradePost)
    .innerJoin(lists, eq(lists.id, tradePost.leadListId))
    .leftJoin(
      want,
      and(
        eq(want.id, tradePost.wantListId),
        eq(want.listType, "want"),
        eq(want.discoverable, true),
        filled(want.id),
      ),
    )
    .where(
      and(
        eq(tradePost.userId, addressed.partnerId),
        eq(lists.userId, addressed.partnerId),
        or(askableOnTrade, buy),
      ),
    )
    .orderBy(sql`${lists.listType} = 'want'`, tradePost.leadListId, tradePost.id);
  return rows;
}

/**
 * Every item the sender may ask for, for the builder to check picks against and for suggestions;
 * `wanted` names those on the sender's want lists.
 */
export async function theirCandidates(
  me: string,
  addressed: Addressed,
  { myWants, forBuilder }: { myWants?: string[]; forBuilder?: boolean } = {},
) {
  const [{ items, listed, partnerLists, salePrices, perList }, mineWanted] = await Promise.all([
    resolveTheirItems(me, addressed, { forBuilder }),
    myWants ?? wantSlugsOf(me),
  ]);
  const want = new Set(mineWanted);
  return candidatesPage({
    items,
    listed,
    partnerLists,
    wanted: unique(
      items.flatMap((item) => (want.has(item.collectionSlug) ? [item.collectionSlug] : [])),
    ),
    collections: await collectionsOf(items.map((item) => item.collectionSlug)),
    ...(salePrices && { salePrices }),
    ...(perList && { perList }),
  });
}

/** The picker's view: resolved whole, narrowed, then one page from `offset`. */
export async function theirPickerPage(
  me: string,
  addressed: Addressed,
  offset: number,
  { filters, matchOnly, fromList, sort, transferableOnly }: PickerNarrowing,
) {
  const byNo = sort === "collectionNo";
  const [{ items, listed, partnerLists }, wanted, artists] = await Promise.all([
    resolveTheirItems(me, addressed, { fromList }),
    myWantsIf(me, matchOnly),
    byNo ? getArtists() : null,
  ]);
  let shown = items;
  if (transferableOnly) shown = shown.filter((item) => item.objektId === null || item.transferable);
  if (wanted) shown = shown.filter((item) => wanted.has(item.collectionSlug));
  const filtered = filters && Object.values(filters).some((value) => value?.length);
  const keys =
    filtered || byNo
      ? await collectionKeysOf(unique(shown.map((item) => item.collectionSlug)), filters)
      : null;
  if (filtered && keys) shown = shown.filter((item) => keys.has(item.collectionSlug));
  const grouped = orderByCollection(shown);
  const ranks = artists && memberRanks(artists);
  const ordered =
    ranks && keys
      ? byCollectionNo(grouped, (item) => {
          const key = keys.get(item.collectionSlug);
          return key && { no: key.no, rank: rankOf(ranks, key.member) };
        })
      : grouped;
  const { page: slice, nextOffset } = pageByCollection(ordered, offset, CANDIDATE_PAGE_SIZE);
  const [tags, collections] = await Promise.all([
    matchOnly
      ? pickerTagsFor(
          me,
          addressed.partnerId,
          "get",
          slice.map((item) => item.collectionSlug),
        )
      : undefined,
    collectionsOf(slice.map((item) => item.collectionSlug)),
  ]);
  return candidatesPage({
    items: slice,
    nextOffset,
    listed,
    partnerLists,
    tags,
    collections,
  });
}
