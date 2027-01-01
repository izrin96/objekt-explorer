import { db } from "@repo/db";
import { objekts } from "@repo/db/indexer/schema";
import { listEntries } from "@repo/db/schema";
import { reprintField } from "@repo/lib/reprint";
import { isSerialEstimated, shownSerial } from "@repo/lib/serial";
import { and, eq, inArray } from "drizzle-orm";

import { isExtra } from "../../lib/picker-extras-sql";
import { memberRanks } from "../../lib/picker-sort";
import type { AddCandidatesInput, AddCandidatesPage } from "../../schemas/list";
import { getArtists } from "../artist";
import { anchoredSerialIds } from "../objekt/serial-anchored";
import { linkedAddresses } from "../offer/core";
import { collectionsOf, ownedGroupPage } from "../offer/picker/shared";
import { findOwnedList } from "./read";

const EMPTY: AddCandidatesPage = { items: [], collections: {}, nextCursor: null };

export async function addCandidates(
  userId: string,
  {
    slug,
    cursor,
    filters,
    sort = "default",
    transferableOnly = false,
    extrasOnly,
  }: AddCandidatesInput,
): Promise<AddCandidatesPage> {
  const [list, artists, linked] = await Promise.all([
    findOwnedList(slug, userId),
    sort === "collectionNo" ? getArtists() : null,
    extrasOnly ? linkedAddresses([userId]) : null,
  ]);
  if (!list.isProfileBind || !list.profileAddress) return EMPTY;

  const ranks = artists && memberRanks(artists);
  const { page, nextCursor } = await ownedGroupPage([list.profileAddress.toLowerCase()], cursor, {
    filters,
    where: transferableOnly ? eq(objekts.transferable, true) : undefined,
    groupsWhere: linked ? isExtra([...(linked.get(userId) ?? [])]) : undefined,
    ...(ranks && { order: { sort: "collectionNo", ranks } }),
  });
  if (page.length === 0) return EMPTY;

  const ids = page.map((objekt) => objekt.id);
  const [held, anchored, collections] = await Promise.all([
    db
      .select({ objektId: listEntries.objektId })
      .from(listEntries)
      .where(and(eq(listEntries.listId, list.id), inArray(listEntries.objektId, ids))),
    anchoredSerialIds(ids),
    collectionsOf(page.map((objekt) => objekt.slug)),
  ]);
  const onList = new Set(held.map((row) => row.objektId));

  return {
    items: page.map((objekt) => ({
      objektId: objekt.id,
      collectionSlug: objekt.slug,
      serial: shownSerial(objekt.serial),
      serialEstimated: isSerialEstimated(objekt.mintedAt, anchored.has(objekt.id)),
      ...reprintField(objekt.reprint),
      transferable: objekt.transferable,
      onList: onList.has(objekt.id),
    })),
    collections,
    nextCursor,
  };
}
