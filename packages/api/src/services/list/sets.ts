import { db } from "@repo/db";
import { listBundle, listEntries, lists } from "@repo/db/schema";
import { eq, inArray } from "drizzle-orm";

import { type SetRow, type SetState, settleSets } from "../../lib/list-sets";
import { untradeableKey } from "../../lib/trade-feed";
import { addressesByUser } from "../../lib/trade-rank";
import { unique } from "../../lib/unique";
import { fetchAddresses } from "../trade/matches/holdings";
import { fetchUntradeable } from "../trade/untradeable";

type SetsOf = { setIds: number[] } | { listIds: number[] };

export async function fetchSetRows(of: SetsOf): Promise<SetRow[]> {
  const [column, ids] =
    "setIds" in of ? [listBundle.id, of.setIds] : [listBundle.listId, of.listIds];
  if (ids.length === 0) return [];
  return db
    .select({
      id: listBundle.id,
      listId: listBundle.listId,
      size: listBundle.size,
      price: listBundle.price,
      asks: listBundle.asks,
    })
    .from(listBundle)
    .where(inArray(column, unique(ids)))
    .orderBy(listBundle.id);
}

/** Settled over all of each set's members, however few of them the caller has read. */
export async function fetchListSets(of: SetsOf): Promise<Map<number, SetState>> {
  const rows = await fetchSetRows(of);
  if (rows.length === 0) return new Map();

  const members = await db
    .select({
      setId: listEntries.bundleId,
      userId: lists.userId,
      objektId: listEntries.objektId,
      slug: listEntries.collectionSlug,
    })
    .from(listEntries)
    .innerJoin(lists, eq(lists.id, listEntries.listId))
    .where(
      inArray(
        listEntries.bundleId,
        rows.map((row) => row.id),
      ),
    );
  const entries = members.map((member) => ({ ...member, slug: member.slug ?? "" }));
  const untradeable = await fetchUntradeable(
    entries,
    addressesByUser(await fetchAddresses(unique(entries.map((entry) => entry.userId)))),
  );
  return settleSets(
    rows,
    entries,
    (entry) => !untradeable.has(untradeableKey(entry.userId, entry)),
  );
}
