import { ORPCError } from "@orpc/server";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { listEntries, lists, userAddress } from "@repo/db/schema";
import type { UserAddress } from "@repo/db/schema";
import { overrideCollection } from "@repo/lib/server/objekt";
import { type AnyColumn, and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { OBJEKT_PREVIEW_SIZE } from "../../constants";
import { isMessageable, toMessagePref } from "../../lib/chat-rules";
import { withoutLostProfile } from "../../lib/lost-profile";
import { refuse } from "../../lib/refuse";
import { firstCollections } from "../../lib/want-count";
import { normalizeUserText } from "../../schemas/common/user-text";
import {
  needsTradeHandle,
  type ListPreview,
  type OwnList,
  type PublicList,
  WANT_COUNT_MAX,
} from "../../schemas/list";
import { tradeHandle } from "../../schemas/trade-person";
import {
  listPostOf,
  listRatioInForce,
  type PostRatioRow,
  shownRatio,
} from "../../schemas/trade-ratio";
import { messageBarred } from "../moderation/safety";
import { getCollectionColumns } from "../objekt/collection-columns";
import { toPublicUser } from "../profile";
import { fetchAddresses } from "../trade/matches/holdings";
import { fetchCollectionsBySlug } from "./collections";

export async function fetchListWithEntries(lookup: ListLookup) {
  const found = await db.query.lists.findFirst({
    with: {
      ...postWith,
      entries: {
        where: { ruleId: { isNull: true } },
        orderBy: { id: "asc" },
      },
    },
    where: listWhere(lookup),
  });
  if (!found) return null;
  const { postLed, postWanted, ...list } = found;
  return { ...list, post: postOf(found) };
}

function toPartialProfile(profile: Pick<UserAddress, "address" | "nickname">) {
  return { address: profile.address, nickname: profile.nickname || null };
}

async function ownerTradeHandle(userId: string | null | undefined) {
  return userId ? tradeHandle(await fetchAddresses([userId])) : null;
}

const ownerAddress = { columns: { address: true, nickname: true, userId: true } } as const;

const linkedListWith = {
  columns: {
    id: true,
    slug: true,
    name: true,
    listType: true,
    isProfileBind: true,
    profileSlug: true,
    profileAddress: true,
    currency: true,
    discoverable: true,
    matchSale: true,
    matchHave: true,
    takesSwaps: true,
  },
  with: { userAddress: ownerAddress },
} as const;

type LinkedRow<T> = T & {
  userAddress: Pick<UserAddress, "address" | "nickname" | "userId"> | null;
};

function toLinkedList<T>({ userAddress: owner, ...linked }: LinkedRow<T>) {
  return { ...linked, profile: owner ? toPartialProfile(owner) : null };
}

type ListLookup = { slug: string } | { profileSlug: string; profileAddress: string };

function listWhere(lookup: ListLookup) {
  return "profileAddress" in lookup
    ? { profileSlug: lookup.profileSlug, profileAddress: lookup.profileAddress.toLowerCase() }
    : { slug: lookup.slug };
}

const postColumns = { id: true, matchHave: true, ratioGive: true, ratioGet: true } as const;

const pairWith = {
  postLed: {
    columns: { ...postColumns, leadOnTrade: true },
    orderBy: { id: "asc" },
    with: { wantList: linkedListWith },
  },
  postWanted: {
    columns: { ...postColumns, wantOnTrade: true },
    orderBy: { id: "asc" },
    with: { leadList: linkedListWith },
  },
} as const;

const postWith = {
  postLed: { ...pairWith.postLed, with: {} },
  postWanted: { ...pairWith.postWanted, with: { leadList: { columns: { listType: true } } } },
} as const;

type PostRowsOf = {
  listType: string;
  postLed: (PostRatioRow & { leadOnTrade: boolean }) | null;
  postWanted:
    | (PostRatioRow & { wantOnTrade: boolean; leadList: { listType: string } | null })
    | null;
};

const postOf = ({ listType, postLed, postWanted }: PostRowsOf) =>
  listPostOf([
    ...(postLed ? [{ ...postLed, onTrade: postLed.leadOnTrade, leadType: listType }] : []),
    ...(postWanted?.leadList
      ? [{ ...postWanted, onTrade: postWanted.wantOnTrade, leadType: postWanted.leadList.listType }]
      : []),
  ]);

type PairRow<L> = {
  postLed: { wantList: L | null } | null;
  postWanted: { leadList: L | null } | null;
};

const pairedListOf = <L>(row: PairRow<L>) =>
  row.postLed?.wantList ?? row.postWanted?.leadList ?? null;

const listWith = { userAddress: ownerAddress, ...pairWith } as const;

const ownPairWith = {
  postLed: { ...pairWith.postLed, columns: { ...pairWith.postLed.columns, openToOffers: true } },
  postWanted: {
    ...pairWith.postWanted,
    columns: { ...pairWith.postWanted.columns, openToOffers: true },
  },
} as const;

function readList(lookup: ListLookup) {
  return db.query.lists.findFirst({
    with: { ...listWith, user: true },
    where: listWhere(lookup),
  });
}

function readListForViewer(lookup: ListLookup) {
  return db.query.lists.findFirst({
    with: {
      ...listWith,
      user: { with: { messagePref: { columns: { allow: true } } } },
    },
    where: listWhere(lookup),
  });
}

type ListRow = NonNullable<Awaited<ReturnType<typeof readList>>>;
type ViewerListRow = NonNullable<Awaited<ReturnType<typeof readListForViewer>>>;

function listTradeHandle(row: ListRow) {
  return needsTradeHandle({ ...row, linkedList: pairedListOf(row) })
    ? ownerTradeHandle(row.userId)
    : null;
}

function toPublicList(result: ListRow, handle: PublicList["tradeHandle"]): PublicList {
  const linked = pairedListOf(result);
  const post = postOf(result);
  return {
    id: result.id,
    slug: result.slug,
    name: result.name,
    listType: result.listType,
    isProfileBind: result.isProfileBind,
    profileSlug: result.profileSlug,
    profileAddress: result.profileAddress,
    currency: result.currency,
    hideSerial: result.hideSerial,
    gridColumns: result.gridColumns,
    discoverable: result.discoverable,
    matchSale: result.matchSale,
    matchHave: result.matchHave,
    takesSwaps: result.takesSwaps,
    ratio: listRatioInForce(result.ratio, post),
    postRatio: post?.onTrade ? shownRatio(post.says) : null,
    user: result.user ? toPublicUser(result.user) : null,
    profile: result.userAddress ? toPartialProfile(result.userAddress) : null,
    description: result.description ? normalizeUserText(result.description) : null,
    tradeHandle: handle,
    linkedList: linked ? toLinkedList(linked) : null,
  };
}

function withoutLostProfiles<T extends ListRow>(found: T) {
  const shown = <L extends Parameters<typeof withoutLostProfile>[0]>(list: L | null) =>
    list && withoutLostProfile(list, found.userId);
  return {
    ...withoutLostProfile(found, found.userId),
    postLed: found.postLed && { ...found.postLed, wantList: shown(found.postLed.wantList) },
    postWanted: found.postWanted && {
      ...found.postWanted,
      leadList: shown(found.postWanted.leadList),
    },
  };
}

export async function fetchList(lookup: ListLookup): Promise<PublicList | null> {
  const found = await readList(lookup);
  if (!found) return null;
  const row = withoutLostProfiles(found);
  return toPublicList(row, await listTradeHandle(row));
}

async function offersMessage(row: ViewerListRow, viewerId: string | undefined) {
  if (row.userId === viewerId) return false;
  if (!isMessageable(toMessagePref(row.user?.messagePref))) return false;
  return !(await messageBarred(viewerId, row.userId));
}

/** The list page's read: the list, and whether it offers Message to this viewer. */
export async function fetchListForViewer(lookup: ListLookup, viewerId: string | undefined) {
  const found = await readListForViewer(lookup);
  if (!found) return null;
  const row = withoutLostProfiles(found);
  const [handle, messageable] = await Promise.all([
    listTradeHandle(row),
    offersMessage(row, viewerId),
  ]);
  return {
    ...toPublicList(row, handle),
    messageable,
    postOnly: row.postOnly,
    heldByOwner: found.profileAddress === null || found.userAddress?.userId === found.userId,
  };
}

const heldByOwner = (list: { profileAddress: AnyColumn; userId: AnyColumn }) => sql`EXISTS (
  SELECT 1 FROM ${userAddress}
  WHERE ${userAddress.address} = ${list.profileAddress}
    AND ${userAddress.userId} = ${list.userId}
)`;

function heldProfileLists(profileAddress: string) {
  return { profileAddress, postOnly: false, RAW: heldByOwner };
}

/**
 * What a list's social card names, or null for a post-only list and for one on a profile its owner
 * no longer holds, whose name could be the address's next holder's.
 */
export async function fetchListForCard(lookup: ListLookup) {
  const row = await db.query.lists.findFirst({
    columns: { id: true, slug: true, name: true, listType: true, profileAddress: true },
    with: { userAddress: ownerAddress, user: { columns: { name: true } } },
    where: {
      ...listWhere(lookup),
      postOnly: false,
      OR: [{ profileAddress: { isNull: true } }, { RAW: heldByOwner }],
    },
  });
  if (!row) return null;
  const { userAddress: profile, ...list } = row;
  return { ...list, profile: profile && toPartialProfile(profile) };
}

export async function ownsList(slug: string, userId: string) {
  return (await db.$count(lists, and(eq(lists.slug, slug), eq(lists.userId, userId)))) > 0;
}

export async function fetchOwnedLists(
  column: "userId" | "profileAddress",
  identifier: string,
): Promise<OwnList[]> {
  const found = await db.query.lists.findMany({
    columns: {
      id: true,
      slug: true,
      name: true,
      listType: true,
      isProfileBind: true,
      profileSlug: true,
      profileAddress: true,
      currency: true,
      discoverable: true,
      matchSale: true,
      matchHave: true,
      takesSwaps: true,
      postOnly: true,
      ratio: true,
    },
    where: column === "userId" ? { userId: identifier } : heldProfileLists(identifier),
    with: { userAddress: ownerAddress, ...ownPairWith },
    orderBy: { id: "desc" },
  });
  const rows = found.map((row) => {
    const ownerId = column === "userId" ? identifier : (row.userAddress?.userId ?? null);
    const paired = pairedListOf(row);
    const linkedList = paired && withoutLostProfile(paired, ownerId);
    const shown = withoutLostProfile(row, ownerId);
    return { shown, linkedList, address: row.profileAddress };
  });
  const handle =
    column === "userId" &&
    rows.some(({ shown, linkedList }) => needsTradeHandle({ ...shown, linkedList }))
      ? await ownerTradeHandle(identifier)
      : null;

  // oxlint-disable-next-line oxc/no-map-spread
  return rows.map(({ shown, linkedList, address }) => {
    const { userAddress, postLed, postWanted, postOnly, ratio, ...rest } = shown;
    return {
      ...rest,
      // kept when lost: Add to list tells a bound list from a free one by it
      profileAddress: address,
      ...(column === "userId" && {
        postOnly,
        openToOffers: postLed?.openToOffers ?? postWanted?.openToOffers ?? null,
        ratioForAll: ratio,
        postSays: postOf(shown)?.says ?? null,
      }),
      tradeHandle: needsTradeHandle({ ...rest, linkedList }) ? handle : null,
      profile: userAddress ? toPartialProfile(userAddress) : null,
      linkedList: linkedList ? toLinkedList(linkedList) : null,
    };
  });
}

export function fetchProfileLists(profileAddress: string): Promise<PublicList[]> {
  return fetchOwnedLists("profileAddress", profileAddress);
}

export function fetchProfilePreviews(profileAddress: string): Promise<ListPreview[]> {
  return fetchListPreviews({ profileAddress });
}

/** Each list's entry count and its latest few artworks, newest first. */
export async function fetchListPreviews(
  source: string[] | { profileAddress: string },
  size = OBJEKT_PREVIEW_SIZE,
): Promise<ListPreview[]> {
  if (Array.isArray(source) && source.length === 0) return [];
  const scope = Array.isArray(source)
    ? { slug: { in: source }, postOnly: false }
    : heldProfileLists(source.profileAddress);

  const readLists = (kind: "bound" | "want" | "other") => {
    const bound = kind === "bound";
    const shown = bound ? isNotNull(listEntries.objektId) : isNotNull(listEntries.collectionSlug);
    return db.query.lists.findMany({
      columns: { slug: true },
      where: {
        ...scope,
        isProfileBind: bound,
        ...(!bound && { listType: kind === "want" ? "want" : { ne: "want" } }),
      },
      extras: {
        count: (list) =>
          db.$count(
            listEntries,
            and(eq(listEntries.listId, list.id), shown, isNull(listEntries.ruleId)),
          ),
      },
      with: {
        entries: {
          columns: { collectionSlug: true, objektId: true },
          where: bound
            ? { objektId: { isNotNull: true }, ruleId: { isNull: true } }
            : { collectionSlug: { isNotNull: true }, ruleId: { isNull: true } },
          orderBy: { id: "desc" },
          limit: kind === "want" ? size * WANT_COUNT_MAX : size,
        },
      },
    });
  };

  const [bound, wants, others] = await Promise.all([
    readLists("bound"),
    readLists("want"),
    readLists("other"),
  ]);
  const found = [
    ...bound,
    ...wants.map((list) => Object.assign(list, { entries: firstCollections(list.entries, size) })),
    ...others,
  ];
  const entries = found.flatMap((list) => list.entries);
  const collectionSlugs = entries.map((e) => e.collectionSlug).filter((s) => s !== null);
  const objektIds = entries.map((e) => e.objektId).filter((s) => s !== null);

  const [bySlug, byObjekt] = await Promise.all([
    fetchCollectionsBySlug(collectionSlugs, []),
    objektIds.length
      ? indexer
          .select({ objektId: objekts.id, collection: getCollectionColumns() })
          .from(objekts)
          .innerJoin(collections, eq(collections.id, objekts.collectionId))
          .where(inArray(objekts.id, objektIds))
      : [],
  ]);

  const slugMap = new Map(bySlug.map((c) => [c.slug, c]));
  const objektMap = new Map(byObjekt.map((o) => [o.objektId, overrideCollection(o.collection)]));

  return found.map((list) => ({
    slug: list.slug,
    count: list.count,
    objekts: list.entries
      .map((e) =>
        e.objektId
          ? objektMap.get(e.objektId)
          : e.collectionSlug
            ? slugMap.get(e.collectionSlug)
            : undefined,
      )
      .filter((objekt) => objekt !== undefined),
  }));
}

/** The caller's list, whole, with `linkedListId` its partner by its `trade_post` row and `post` that row. */
export async function findOwnedList(slug: string, userId: string) {
  const found = await db.query.lists.findFirst({
    where: { slug, userId },
    with: {
      postLed: { ...postWith.postLed, columns: { ...postWith.postLed.columns, wantListId: true } },
      postWanted: {
        ...postWith.postWanted,
        columns: { ...postWith.postWanted.columns, leadListId: true },
      },
    },
  });

  if (!found) throw new ORPCError("NOT_FOUND");

  const { postLed, postWanted, ...list } = found;
  return {
    ...list,
    linkedListId: postLed?.wantListId ?? postWanted?.leadListId ?? null,
    post: postOf(found),
  };
}

/**
 * The caller's list, for a write of entries, prices or rules. A list bound to a Cosmo profile takes
 * them only while its owner still holds that address, or an account that lost it could keep
 * listing what the address holds now.
 */
export async function findHeldList(slug: string, userId: string) {
  const found = await db.query.lists.findFirst({
    where: { slug, userId },
    with: { userAddress: { columns: { userId: true } }, ...postWith },
  });

  if (!found) throw new ORPCError("NOT_FOUND");

  const { userAddress: holder, postLed, postWanted, ...list } = found;
  if (list.isProfileBind && list.profileAddress && holder?.userId !== userId) {
    refuse("FORBIDDEN", "profile_not_linked", "This Cosmo is not linked with your account");
  }

  return { ...list, post: postOf(found) };
}
