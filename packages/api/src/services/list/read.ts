import { ORPCError } from "@orpc/server";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { listEntries, userAddress } from "@repo/db/schema";
import type { UserAddress } from "@repo/db/schema";
import { overrideCollection } from "@repo/lib/server/objekt";
import { type AnyColumn, and, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";

import { OBJEKT_PREVIEW_SIZE } from "../../constants";
import { isMessageable, toMessagePref } from "../../lib/chat-rules";
import { refuse } from "../../lib/refuse";
import { normalizeUserText } from "../../schemas/common/user-text";
import {
  needsTradeHandle,
  type ListPreview,
  type OwnList,
  type PublicList,
} from "../../schemas/list";
import { tradeHandle } from "../../schemas/trade-person";
import { messageBarred } from "../moderation/safety";
import { getCollectionColumns } from "../objekt/collection-columns";
import { toPublicUser } from "../profile";
import { fetchAddresses } from "../trade/matches/holdings";
import { fetchCollectionsBySlug } from "./collections";

export async function fetchListWithEntries(lookup: ListLookup) {
  return db.query.lists.findFirst({
    with: {
      entries: {
        // a rule's entries show as the rule, never in the grid
        where: { ruleId: { isNull: true } },
        orderBy: { id: "asc" },
      },
    },
    where: listWhere(lookup),
  });
}

function toPartialProfile(profile: Pick<UserAddress, "address" | "nickname">) {
  return { address: profile.address, nickname: profile.nickname || null };
}

async function ownerTradeHandle(userId: string | null | undefined) {
  return userId ? tradeHandle(await fetchAddresses([userId])) : null;
}

const ownerAddress = { columns: { address: true, nickname: true } } as const;

/** The linked half of a pair, partial: its link, and what the header's post tags read. */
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

type LinkedRow<T> = T & { userAddress: Pick<UserAddress, "address" | "nickname"> | null };

function toLinkedList<T>({ userAddress: owner, ...linked }: LinkedRow<T>) {
  return { ...linked, profile: owner ? toPartialProfile(owner) : null };
}

type ListLookup = { slug: string } | { profileSlug: string; profileAddress: string };

function listWhere(lookup: ListLookup) {
  return "profileAddress" in lookup
    ? { profileSlug: lookup.profileSlug, profileAddress: lookup.profileAddress.toLowerCase() }
    : { slug: lookup.slug };
}

/**
 * A list's pair, read from its `trade_post` row: a lead's want list, or a want list's lead. The
 * lowest row id answers, as `postPartnerSql` does.
 */
const pairWith = {
  postLed: { columns: { id: true }, orderBy: { id: "asc" }, with: { wantList: linkedListWith } },
  postWanted: { columns: { id: true }, orderBy: { id: "asc" }, with: { leadList: linkedListWith } },
} as const;

type PairRow<L> = {
  postLed: { wantList: L | null } | null;
  postWanted: { leadList: L | null } | null;
};

const pairedListOf = <L>(row: PairRow<L>) =>
  row.postLed?.wantList ?? row.postWanted?.leadList ?? null;

const listWith = { userAddress: ownerAddress, ...pairWith } as const;

/** `pairWith` with the row's Want item, which only the owner's own lists carry. */
const ownPairWith = {
  postLed: { ...pairWith.postLed, columns: { id: true, openToOffers: true } },
  postWanted: { ...pairWith.postWanted, columns: { id: true, openToOffers: true } },
} as const;

function readList(lookup: ListLookup) {
  return db.query.lists.findFirst({
    with: { ...listWith, user: true },
    where: listWhere(lookup),
  });
}

/** `readList` with the owner's message setting, which only the list page's Message button reads. */
function readListForViewer(lookup: ListLookup) {
  return db.query.lists.findFirst({
    with: { ...listWith, user: { with: { messagePref: { columns: { allow: true } } } } },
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
  return {
    id: result.id,
    slug: result.slug,
    name: result.name,
    listType: result.listType,
    isProfileBind: result.isProfileBind,
    profileSlug: result.profileSlug,
    profileAddress: result.profileAddress,
    currency: result.currency,
    // extras
    hideSerial: result.hideSerial,
    gridColumns: result.gridColumns,
    discoverable: result.discoverable,
    matchSale: result.matchSale,
    matchHave: result.matchHave,
    takesSwaps: result.takesSwaps,
    ratio: result.ratio,
    user: result.user ? toPublicUser(result.user) : null,
    profile: result.userAddress ? toPartialProfile(result.userAddress) : null,
    description: result.description ? normalizeUserText(result.description) : null,
    tradeHandle: handle,
    linkedList: linked ? toLinkedList(linked) : null,
  };
}

export async function fetchList(lookup: ListLookup): Promise<PublicList | null> {
  const row = await readList(lookup);
  return row ? toPublicList(row, await listTradeHandle(row)) : null;
}

/** Whether the list page offers Message to the viewer: never on their own list, nor a blocked pair. */
async function offersMessage(row: ViewerListRow, viewerId: string | undefined) {
  if (row.userId === viewerId) return false;
  if (!isMessageable(toMessagePref(row.user?.messagePref))) return false;
  return !(await messageBarred(viewerId, row.userId));
}

/** The list page's read: the list, and whether it offers Message to this viewer. */
export async function fetchListForViewer(lookup: ListLookup, viewerId: string | undefined) {
  const row = await readListForViewer(lookup);
  if (!row) return null;
  const [handle, messageable] = await Promise.all([
    listTradeHandle(row),
    offersMessage(row, viewerId),
  ]);
  return { ...toPublicList(row, handle), messageable, postOnly: row.postOnly };
}

/**
 * The lists under a profile: those of the account holding the address now. One that unlinked it,
 * or lost it to a staff move, keeps its rows but no longer shows under the profile.
 */
function heldProfileLists(profileAddress: string) {
  return {
    profileAddress,
    postOnly: false,
    RAW: (list: { profileAddress: AnyColumn; userId: AnyColumn }) => sql`EXISTS (
      SELECT 1 FROM ${userAddress}
      WHERE ${userAddress.address} = ${list.profileAddress}
        AND ${userAddress.userId} = ${list.userId}
    )`,
  };
}

export async function fetchOwnedLists(
  column: "userId" | "profileAddress",
  identifier: string,
): Promise<OwnList[]> {
  const found = await db.query.lists.findMany({
    columns: {
      // partial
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
    },
    where: column === "userId" ? { userId: identifier } : heldProfileLists(identifier),
    with: { userAddress: ownerAddress, ...ownPairWith },
    orderBy: { id: "desc" },
  });
  // a profile's lists carry its address, so only an account's own can need the handle
  const handle =
    column === "userId" &&
    found.some((row) => needsTradeHandle({ ...row, linkedList: pairedListOf(row) }))
      ? await ownerTradeHandle(identifier)
      : null;

  // `postLed` and `postWanted` stay out of the result: it is spread into the output, and
  // `user.currentUser` has no output schema to strip them
  // oxlint-disable-next-line oxc/no-map-spread
  return found.map(({ userAddress, postLed, postWanted, postOnly, ...rest }) => {
    const linkedList = pairedListOf({ postLed, postWanted });
    return {
      ...rest,
      ...(column === "userId" && {
        postOnly,
        // the row the list leads or wants in; null in none (design 3a)
        openToOffers: postLed?.openToOffers ?? postWanted?.openToOffers ?? null,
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

/** The previews of the lists `fetchProfileLists` returns, read beside it instead of after. */
export function fetchProfilePreviews(profileAddress: string): Promise<ListPreview[]> {
  return fetchListPreviews({ profileAddress });
}

/** Each list's entry count and its latest few artworks, newest first. */
export async function fetchListPreviews(
  source: string[] | { profileAddress: string },
): Promise<ListPreview[]> {
  if (Array.isArray(source) && source.length === 0) return [];
  const scope = Array.isArray(source)
    ? { slug: { in: source }, postOnly: false }
    : heldProfileLists(source.profileAddress);

  // the list page reads only the column its binding uses, so the preview does too
  const readLists = (bound: boolean) => {
    const shown = bound ? isNotNull(listEntries.objektId) : isNotNull(listEntries.collectionSlug);
    return db.query.lists.findMany({
      columns: { slug: true },
      where: { ...scope, isProfileBind: bound },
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
          limit: OBJEKT_PREVIEW_SIZE,
        },
      },
    });
  };

  const found = (await Promise.all([readLists(true), readLists(false)])).flat();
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

/** The caller's list, whole, with `linkedListId` its partner by its `trade_post` row. */
export async function findOwnedList(slug: string, userId: string) {
  const found = await db.query.lists.findFirst({
    where: { slug, userId },
    with: {
      postLed: { columns: { wantListId: true }, orderBy: { id: "asc" } },
      postWanted: { columns: { leadListId: true }, orderBy: { id: "asc" } },
    },
  });

  if (!found) throw new ORPCError("NOT_FOUND");

  // the rows stay out: `list.find` returns this as it is
  const { postLed, postWanted, ...list } = found;
  return { ...list, linkedListId: postLed?.wantListId ?? postWanted?.leadListId ?? null };
}

/**
 * The caller's list, for a write of entries, prices or rules. A list bound to a Cosmo profile takes
 * them only while its owner still holds that address, or an account that lost it could keep
 * listing what the address holds now.
 */
export async function findHeldList(slug: string, userId: string) {
  const found = await db.query.lists.findFirst({
    where: { slug, userId },
    with: { userAddress: { columns: { userId: true } } },
  });

  if (!found) throw new ORPCError("NOT_FOUND");

  const { userAddress: holder, ...list } = found;
  if (list.isProfileBind && list.profileAddress && holder?.userId !== userId) {
    refuse("FORBIDDEN", "profile_not_linked", "This Cosmo is not linked with your account");
  }

  return list;
}
