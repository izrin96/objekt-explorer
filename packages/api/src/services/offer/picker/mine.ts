import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { listEntries, lists } from "@repo/db/schema";
import { copyVersion, UNDECIDED_MS } from "@repo/lib/reprint";
import { and, asc, eq, inArray, or, sql } from "drizzle-orm";

import { partnerWantRatios } from "../../../lib/offer-ask";
import { orderByCollection, pageByCollection } from "../../../lib/offer-paging";
import {
  giveNarrowing,
  itemFlags,
  keyedWants,
  unfitCopies,
  wantCountsOf,
  wantGroups,
} from "../../../lib/offer-rules";
import { extraCollections, inCollections, isExtra } from "../../../lib/picker-extras-sql";
import { byCollectionNo, cursorFor, memberRanks, rankOf } from "../../../lib/picker-sort";
import { unique } from "../../../lib/unique";
import {
  CANDIDATE_PAGE_SIZE,
  type CandidateCursor,
  type PickerNarrowing,
} from "../../../schemas/offer";
import { getArtists } from "../../artist";
import { anchoredSerialIds } from "../../objekt/serial-anchored";
import { pickerTagsFor } from "../../trade/feed/near";
import { boundOfferList } from "../../trade/lists";
import {
  type Addressed,
  type IndexedObjekt,
  fetchCopies,
  fetchObjekts,
  linkedAddresses,
  lowerOwner,
  openOfferHolders,
  refuseOffer,
  reservedIds,
} from "../core";
import {
  candidatesPage,
  collectionWhere,
  collectionsOf,
  ownedGroupPage,
  ownedPage,
  ownedQuery,
  toCandidate,
  wantListOf,
  partnerWantsOf,
} from "./shared";

async function listWhere(me: string, slug: string) {
  const entries = await db
    .select({ objektId: listEntries.objektId, collectionSlug: listEntries.collectionSlug })
    .from(lists)
    .leftJoin(listEntries, eq(listEntries.listId, lists.id))
    .where(
      and(
        eq(lists.slug, slug),
        eq(lists.userId, me),
        inArray(lists.listType, ["have", "sale", "general"]),
      ),
    );
  if (entries.length === 0) refuseOffer("not_allowed");
  const ids = entries.flatMap((e) => (e.objektId ? [e.objektId] : []));
  const slugs = entries.flatMap((e) =>
    e.objektId === null && e.collectionSlug ? [e.collectionSlug] : [],
  );
  return (
    or(
      ids.length > 0 ? inArray(objekts.id, ids) : undefined,
      slugs.length > 0
        ? inArray(
            objekts.collectionId,
            indexer
              .select({ id: collections.id })
              .from(collections)
              .where(inArray(collections.slug, slugs)),
          )
        : undefined,
    ) ?? null
  );
}

const DEFAULT_VIEW = { sort: "default", transferableOnly: false, extrasOnly: false } as const;

const slugIn = (slugs: string[]) => inArray(collections.slug, slugs);

async function copiesRead(addresses: string[], narrowing: Parameters<typeof ownedQuery>[1]) {
  const rows = await ownedQuery(addresses, narrowing).orderBy(asc(objekts.serial), asc(objekts.id));
  return { page: rows.map(lowerOwner), nextCursor: null };
}

async function fittingWhere(
  addresses: string[],
  kept: readonly string[] | null,
  wanted: ReadonlySet<string>,
) {
  const byVersion = kept?.filter((slug) => !wanted.has(slug)) ?? [];
  if (byVersion.length === 0) return undefined;
  const copies = await ownedQuery(addresses, { slugs: byVersion });
  const unfit = unfitCopies(copies, wanted, Date.now() - UNDECIDED_MS);
  return unfit.length > 0 ? sql`NOT (${objekts.id} = ANY(${sql.param(unfit)}::text[]))` : undefined;
}

/** The sender's own objekts, newest received first; on the first page, their have-list objekts too. */
export async function mineCandidates(
  me: string,
  addressed: Addressed,
  cursor: CandidateCursor | undefined,
  {
    filters,
    matchOnly,
    wantList,
    wantedOnly,
    fromList,
    objektIds,
    copiesOf,
    ...picked
  }: PickerNarrowing,
) {
  const { sort, transferableOnly, extrasOnly } =
    objektIds || copiesOf
      ? DEFAULT_VIEW
      : {
          sort: picked.sort ?? "default",
          transferableOnly: picked.transferableOnly ?? false,
          extrasOnly: picked.extrasOnly ?? false,
        };
  const after = cursorFor(sort, cursor);
  const hideUntransferable = transferableOnly ? eq(objekts.transferable, true) : undefined;
  const [linked, partnerWants, named, fromWhere, artists] = await Promise.all([
    linkedAddresses([me]),
    !matchOnly ? null : partnerWantsOf(addressed.partnerId, !!wantedOnly && wantList === undefined),
    wantList === undefined ? null : wantListOf(wantList),
    fromList === undefined ? undefined : listWhere(me, fromList),
    sort === "collectionNo" ? getArtists() : null,
  ]);
  const ranks = artists && memberRanks(artists);
  const keptSlugs = giveNarrowing(
    addressed.partnerId,
    partnerWants?.map((want) => want.slug) ?? null,
    named,
  );
  const byHand = named
    ? named.entries.filter((entry) => entry.ruleId === null)
    : partnerWants?.filter((want) => want.byHand);
  const groups =
    matchOnly && keptSlugs && !objektIds && !copiesOf
      ? wantGroups(keptSlugs, new Set(byHand?.map((want) => want.slug)))
      : null;
  const addresses = [...(linked.get(me) ?? [])];
  if (addresses.length === 0 || keptSlugs?.length === 0 || fromWhere === null)
    return candidatesPage({});
  const extras = extrasOnly ? isExtra(addresses) : undefined;
  const wantedKeys = new Set(
    named
      ? keyedWants(named.entries).map((entry) => entry.key)
      : partnerWants?.flatMap((want) => want.keys),
  );
  // in the `where`, so pages, counts and the cursor stay right
  const fitting = await fittingWhere(addresses, keptSlugs, wantedKeys);

  const readsHave = !after && fromList === undefined && objektIds === undefined;
  const [{ page, nextCursor }, haveEntries, haveExtras] = await Promise.all([
    copiesOf
      ? copiesRead(addresses, { filters, slugs: copiesOf, where: and(fromWhere, fitting) })
      : (objektIds ? ownedPage : ownedGroupPage)(addresses, after, {
          filters,
          slugs: keptSlugs,
          where: and(
            fromWhere,
            objektIds ? inArray(objekts.id, objektIds) : undefined,
            hideUntransferable,
            fitting,
          ),
          groupsWhere: extras,
          ...(ranks && { order: { sort: "collectionNo", ranks } }),
          ...(groups && { first: groups.byHand }),
        }),
    !readsHave
      ? []
      : db
          .select({
            listSlug: lists.slug,
            collectionSlug: listEntries.collectionSlug,
            objektId: listEntries.objektId,
          })
          .from(listEntries)
          .innerJoin(lists, eq(lists.id, listEntries.listId))
          .where(and(eq(lists.userId, me), boundOfferList))
          .orderBy(listEntries.id),
    // the have-list read takes ids: a second run of the subquery would follow the page's
    extrasOnly && readsHave
      ? indexer
          .execute<{ collection_id: string }>(extraCollections(addresses).getSQL())
          .then(({ rows }) => rows.map((row) => row.collection_id))
      : undefined,
  ]);

  const mine = new Set(addresses);
  const narrow = and(
    ...collectionWhere(filters),
    copiesOf ? slugIn(copiesOf) : undefined,
    hideUntransferable,
    fitting,
    haveExtras && inCollections(haveExtras),
  );
  const [haveTokens, haveCopies] = await Promise.all([
    fetchObjekts(
      haveEntries.flatMap((e) => (e.objektId ? [e.objektId] : [])),
      narrow,
    ),
    fetchCopies(
      haveEntries.flatMap((e) =>
        e.objektId === null && e.collectionSlug ? [e.collectionSlug] : [],
      ),
      addresses,
      narrow,
    ),
  ]);

  const suggestedObjekts = new Map<string, { objekt: IndexedObjekt; listSlug: string }>();
  for (const entry of haveEntries) {
    const owned = entry.objektId
      ? [haveTokens.get(entry.objektId)].filter((o) => o !== undefined && mine.has(o.owner))
      : haveCopies.filter((o) => o.slug === entry.collectionSlug);
    for (const objekt of owned) {
      if (!suggestedObjekts.has(objekt!.id)) {
        suggestedObjekts.set(objekt!.id, { objekt: objekt!, listSlug: entry.listSlug });
      }
    }
  }
  // a rule match on a have list shows with the rule group, not at the top
  const keptNow = copiesOf ?? groups?.byHand ?? keptSlugs;
  const kept = keptNow ? new Set(keptNow) : null;
  const grouped = orderByCollection(
    [...suggestedObjekts.values()]
      .filter((s) => !kept || kept.has(s.objekt.slug))
      .map((s) => ({
        suggestion: s,
        collectionSlug: s.objekt.slug,
        objektId: s.objekt.id,
        serial: s.objekt.serial,
      })),
  );
  const ordered = ranks
    ? byCollectionNo(grouped, ({ suggestion: { objekt } }) => ({
        no: objekt.collectionNo,
        rank: rankOf(ranks, objekt.member),
      }))
    : grouped;
  const suggestedList = (
    copiesOf ? ordered : pageByCollection(ordered, 0, CANDIDATE_PAGE_SIZE).page
  ).map((row) => row.suggestion);

  const ids = unique([...page.map((o) => o.id), ...suggestedList.map((s) => s.objekt.id)]);
  const slugsHere = [...page, ...suggestedList.map((s) => s.objekt)].map((o) => o.slug);
  const [reserved, holders, anchored, tags, collections] = await Promise.all([
    reservedIds(ids),
    openOfferHolders(ids, me),
    anchoredSerialIds(ids),
    matchOnly
      ? pickerTagsFor(
          me,
          addressed.partnerId,
          "give",
          [...page, ...suggestedList.map((s) => s.objekt)].map((o) => ({
            slug: o.slug,
            objektId: o.id,
            version: copyVersion(o),
          })),
        )
      : undefined,
    collectionsOf(slugsHere),
  ]);
  const ruleOnly = groups && new Set(groups.byRule);
  const flags = (objekt: IndexedObjekt) =>
    itemFlags(objekt, reserved, holders, addressed.conversationId);
  const suggestionOf = new Map(suggestedList.map((s) => [s.objekt.id, s.listSlug]));

  return candidatesPage({
    items: page.map((objekt) =>
      toCandidate(objekt, flags(objekt), anchored, suggestionOf.get(objekt.id) ?? null),
    ),
    suggested: suggestedList.map(({ objekt, listSlug }) =>
      toCandidate(objekt, flags(objekt), anchored, listSlug),
    ),
    nextCursor,
    tags,
    wantCounts: wantCountsOf(addressed.partnerId, named, slugsHere),
    wantRatios: partnerWantRatios(addressed.partnerId, named, slugsHere),
    byRule: ruleOnly ? unique(slugsHere.filter((slug) => ruleOnly.has(slug))) : undefined,
    collections,
  });
}
