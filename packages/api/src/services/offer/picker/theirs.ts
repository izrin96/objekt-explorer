import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections } from "@repo/db/indexer/schema";
import { listEntries, lists, tradePost } from "@repo/db/schema";
import { copyVersion, reprintField, UNDECIDED_MS } from "@repo/lib/reprint";
import { type AnyColumn, and, eq, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { anyCopyItem, shownOnLists } from "../../../lib/offer-any-item";
import { askSetsOf } from "../../../lib/offer-ask";
import { anyRatioOf, entryCovering } from "../../../lib/offer-entry-ratio";
import { orderByCollection, pageByCollection } from "../../../lib/offer-paging";
import { anyOnBestList, perListOf } from "../../../lib/offer-per-list";
import { commonVersion, type CopyVersions, versionOf, fitsKeys } from "../../../lib/offer-prefill";
import { anyCopyScope, entryObjektId, inAnyCopyScope, itemFlags } from "../../../lib/offer-rules";
import { heldCopies, saleAsksOf } from "../../../lib/offer-sale-asks";
import { shareByList, splitSets } from "../../../lib/offer-sets";
import { byCollectionNo, memberRanks, rankOf } from "../../../lib/picker-sort";
import { postText } from "../../../lib/post-text";
import { leadPostTags } from "../../../lib/trade-posts";
import { copyKey } from "../../../lib/trade-rank";
import { unique } from "../../../lib/unique";
import type { CollectionFilters } from "../../../schemas/common/filters";
import {
  CANDIDATE_PAGE_SIZE,
  type CandidateItem,
  type PartnerList,
  type PartnerPost,
  type PartnerSet,
  type PickerNarrowing,
} from "../../../schemas/offer";
import { postRatioOf, shownRatio } from "../../../schemas/trade-ratio";
import { getArtists } from "../../artist";
import { fetchSetRows } from "../../list/sets";
import { anchoredSerialIds } from "../../objekt/serial-anchored";
import { pickerTagsFor } from "../../trade/feed/near";
import { askableOnTrade, postPartnerSql, postRowColumns } from "../../trade/lists";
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
  myWantsOf,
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
  if (!matchOnly) return null;
  const { slugs, keys } = await myWantsOf(me);
  return { slugs: new Set(slugs), keys };
}

const NO_COPY_NAMED = {
  objektId: null,
  serial: null,
  serialEstimated: false,
  transferable: true,
  reserved: false,
  inOpenOffer: [],
} satisfies Partial<CandidateItem>;

export async function resolveTheirItems(
  me: string,
  addressed: Addressed,
  { fromList, forBuilder }: { fromList?: string; forBuilder?: boolean } = {},
) {
  const { partnerId } = addressed;
  const [allowed, linked, kept, hasLists] = await Promise.all([
    allowedEntries(addressed, undefined, fromList),
    linkedAddresses([partnerId]),
    fromList ? null : counteredGives(addressed.conversationId, me),
    partnerHasLists(partnerId),
  ]);
  const { loose: entries, members } = splitSets(allowed);
  const keptIds = [...(kept?.objekts.keys() ?? [])];
  const theirs = linked.get(partnerId) ?? new Set<string>();
  const addresses = [...theirs];
  const anySlugs = unique(allowed.map((e) => e.collectionSlug));
  const entriesBySlug = Map.groupBy(entries, (e) => e.collectionSlug);
  const scope = anyCopyScope(entries);
  const bySerial = new Set(
    entries.flatMap((e) => (entryObjektId(e) === null && !e.hideSerial ? [e.collectionSlug] : [])),
  );
  const listedAsAny = new Set(
    entries.flatMap((e) => (entryObjektId(e) === null ? [e.collectionSlug] : [])),
  );

  const [tokens, copies, promised, setRows] = await Promise.all([
    fetchObjekts([
      ...entries.flatMap((e) => entryObjektId(e) ?? []),
      ...members.flatMap((e) => e.objektId ?? []),
      ...keptIds,
    ]),
    fetchCopies([...listedAsAny], addresses),
    openAnyCopyLegs([{ userId: partnerId, slugs: anySlugs }]),
    fetchSetRows({ setIds: members.map((e) => e.setId) }),
  ]);
  const promisedOf = (slug: string) => promised.get(copyKey(partnerId, slug)) ?? 0;
  const ids = unique([...tokens.keys(), ...copies.map((o) => o.id)]);
  const [reserved, holders, anchored] = await Promise.all([
    reservedIds(ids),
    openOfferHolders(ids, me),
    anchoredSerialIds(ids),
  ]);
  const flags = (objekt: IndexedObjekt) =>
    itemFlags(objekt, reserved, holders, addressed.conversationId);

  const named = [...tokens.values()].filter((o) => theirs.has(o.owner) && !listedAsAny.has(o.slug));
  const spare = Map.groupBy(
    [...copies, ...named].filter(
      (o) => o.transferable && !reserved.has(o.id) && inAnyCopyScope(scope, o),
    ),
    (o) => o.slug,
  );
  const held = heldCopies([...tokens.values(), ...copies], theirs, reserved);
  const shares = shareByList({
    entries: allowed,
    sets: setRows,
    held: new Map(
      [...tokens.values(), ...copies].flatMap((o) => (theirs.has(o.owner) ? [[o.id, o]] : [])),
    ),
    reserved,
    promised: promisedOf,
  });
  const besideSets = { members, keptBack: shares.keptBack };
  const inSets = new Set(members.map((e) => e.collectionSlug));
  const heldBySlug = Map.groupBy(held, (copy) => copy.slug);
  const covering = entryCovering(entries);
  const copyOn = (listSlug: string, objekt: IndexedObjekt) =>
    toCandidate(
      objekt,
      flags(objekt),
      anchored,
      listSlug,
      covering(listSlug, objekt)?.ratio ?? null,
    );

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
      items.push(copyOn(entry.listSlug, objekt));
      continue;
    }
    if (entry.hideSerial) continue;
    for (const objekt of copies) {
      if (objekt.slug !== slug || seen.has(objekt.id)) continue;
      seen.add(objekt.id);
      items.push(copyOn(entry.listSlug, objekt));
    }
  }

  for (const id of keptIds) {
    const objekt = tokens.get(id);
    if (!objekt || seen.has(id) || !theirs.has(objekt.owner)) continue;
    seen.add(id);
    items.push(toCandidate(objekt, flags(objekt), anchored, null));
  }

  const undecidedSince = Date.now() - UNDECIDED_MS;
  const versionOfCopy = (objekt: IndexedObjekt) => copyVersion(objekt, undecidedSince);
  const versions: CopyVersions = {
    byId: new Map([...tokens.values(), ...copies].map((o) => [o.id, versionOfCopy(o)])),
    bySlug: new Map([...spare].map(([slug, own]) => [slug, commonVersion(own.map(versionOfCopy))])),
  };

  const shownBySlug = shownOnLists(items);
  const placed: { at: number; item: CandidateItem }[] = [];
  for (const { slug, at } of anyAt) {
    const spareHere = spare.get(slug) ?? [];
    const decided = inSets.has(slug)
      ? anyOnBestList(
          entriesBySlug.get(slug)!,
          heldBySlug.get(slug) ?? [],
          promisedOf(slug),
          besideSets,
        )
      : anyCopyItem({
          entries: entriesBySlug.get(slug)!,
          spare: spareHere,
          promised: promisedOf(slug),
          shown: (shownBySlug.get(slug) ?? []).map((item) => ({
            id: item.objektId!,
            transferable: item.transferable,
            reserved: item.reserved,
            inScope: inAnyCopyScope(scope, { id: item.objektId!, slug }),
          })),
        });
    if (!decided) continue;
    placed.push({
      at,
      item: {
        ...NO_COPY_NAMED,
        collectionSlug: slug,
        listSlug: decided.listSlug,
        copies: decided.copies,
        bySerial: bySerial.has(slug),
        hidden: decided.hidden,
        ...reprintField(decided.reprint),
        ...anyRatioOf((copy) => covering(decided.listSlug, copy), spareHere),
      },
    });
  }
  const ordered: CandidateItem[] = [];
  let next = 0;
  for (let i = 0; i <= items.length; i++) {
    while (next < placed.length && placed[next]!.at === i) ordered.push(placed[next++]!.item);
    if (i < items.length) ordered.push(items[i]!);
  }

  const askSets = askSetsOf(shares.whole, members);
  const membersOf = Map.groupBy(members, (e) => e.setId);
  const sets = shares.whole.map(({ id, size, price, asks }): PartnerSet => {
    const own = membersOf.get(id)!;
    const { listSlug } = own[0]!;
    return {
      id,
      listSlug,
      size,
      price,
      asks,
      ownRatioSum: askSets[id]!.ownRatioSum,
      open: shares.open.has(id),
      items: own.map((e) => {
        const objekt = tokens.get(e.objektId!)!;
        if (e.hideSerial) return hiddenMember(objekt, listSlug);
        return toCandidate(objekt, flags(objekt), anchored, listSlug);
      }),
    };
  });

  return {
    items: ordered,
    sets,
    versions,
    setMembers: new Map(
      [...membersOf].map(([setId, own]) => [
        setId!,
        own.map((e) => ({
          slug: e.collectionSlug,
          version: versions.byId.get(e.objektId!) ?? null,
        })),
      ]),
    ),
    listSlugs: new Map(allowed.map((e) => [e.listId, e.listSlug])),
    listed: allowed.length > 0 || keptIds.length > 0,
    partnerLists: hasLists,
    ...(forBuilder && {
      salePrices: saleAsksOf(entries, held, members),
      perList: perListOf(entries, held, promisedOf, besideSets),
    }),
  };
}

const hiddenMember = ({ slug, reprint }: IndexedObjekt, listSlug: string): CandidateItem => ({
  ...NO_COPY_NAMED,
  collectionSlug: slug,
  ...reprintField(reprint),
  listSlug,
  copies: null,
  bySerial: false,
});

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

export async function postChoices(addressed: Addressed, postId?: number): Promise<PartnerPost[]> {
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
      number: tradePost.number,
      name: tradePost.name,
      leadText: lists.description,
      wantText: want.description,
      leadType: lists.listType,
      row: { ...postRowColumns, ratioGive: tradePost.ratioGive, ratioGet: tradePost.ratioGet },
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
        postId === undefined ? undefined : eq(tradePost.id, postId),
        or(askableOnTrade, buy),
      ),
    )
    .orderBy(sql`${lists.listType} = 'want'`, tradePost.leadListId, tradePost.id);
  return rows.map(({ row, leadType, name, leadText, wantText, ...post }) => {
    const ratio = shownRatio(postRatioOf(row, leadType));
    const text = postText([leadText, wantText]);
    return {
      ...post,
      tags: leadPostTags(row, leadType),
      ...(ratio && { ratio }),
      ...(name && { name }),
      ...(text && { text }),
    };
  });
}

/**
 * Every item the sender may ask for, for the builder to check picks against and for suggestions.
 * `wanted` is for tabs from before the mark on a set's objekts.
 */
export async function theirCandidates(
  me: string,
  addressed: Addressed,
  { forBuilder }: { forBuilder?: boolean } = {},
) {
  const [{ items, sets, setMembers, listed, partnerLists, salePrices, perList }, wants] =
    await Promise.all([resolveTheirItems(me, addressed, { forBuilder }), myWantsOf(me)]);
  const want = new Set(wants.slugs);
  const slugs = unique(
    [...items, ...sets.flatMap((set) => set.items)].map((item) => item.collectionSlug),
  );
  return candidatesPage({
    items,
    listed,
    partnerLists,
    wanted: slugs.filter((slug) => want.has(slug)),
    collections: await collectionsOf(slugs),
    ...(sets.length > 0 && {
      sets: sets.map((set) => ({
        ...set,
        // by place: a member on a list that hides serials names no copy
        items: set.items.map((item, i) => {
          const member = setMembers.get(set.id)![i]!;
          return fitsKeys(member.slug, member.version, wants.keys)
            ? { ...item, wanted: true as const }
            : item;
        }),
      })),
    }),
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
  const [{ items, versions, listed, partnerLists }, wanted, artists] = await Promise.all([
    resolveTheirItems(me, addressed, { fromList }),
    myWantsIf(me, matchOnly),
    byNo ? getArtists() : null,
  ]);
  let shown = items;
  if (transferableOnly) shown = shown.filter((item) => item.objektId === null || item.transferable);
  if (wanted) {
    shown = shown.filter(
      (item) =>
        wanted.slugs.has(item.collectionSlug) &&
        fitsKeys(item.collectionSlug, versionOf(item, versions), wanted.keys),
    );
  }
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
          slice.map((item) => ({
            slug: item.collectionSlug,
            objektId: item.objektId,
            version: versionOf(item, versions),
          })),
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
