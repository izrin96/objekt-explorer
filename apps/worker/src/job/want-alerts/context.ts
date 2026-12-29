import { wantedVersions } from "@repo/api/lib/exact-wants";
import {
  addressesByUser,
  copyPairsOf,
  toPartnerIdentity,
  withVersions,
} from "@repo/api/lib/trade-rank";
import { ownMatchListSql, sideStateSql } from "@repo/api/lib/trade-sql";
import { NOTIFICATION_TYPES } from "@repo/api/schemas/notification";
import { fetchExactWants } from "@repo/api/services/list/exact-wants";
import { reprintsAmong } from "@repo/api/services/objekt/reprint";
import { matchableListSql } from "@repo/api/services/trade/lists";
import { fetchHoldings } from "@repo/api/services/trade/matches/holdings";
import { db } from "@repo/db";
import { lists, notificationPref, user, userAddress } from "@repo/db/schema";
import { and, asc, inArray, sql } from "drizzle-orm";

import { unique } from "../../lib/array";
import {
  type Alert,
  type AlertList,
  type AlertPair,
  copiesTold,
  prefKey,
  toldOf,
} from "../../lib/want-alert-match";

const offersSwapsBySide = (list: string) =>
  sql`(${sql.raw(list)}.list_type = 'have' OR (${sql.raw(list)}.list_type = 'sale' AND ${sideStateSql("r", list, "takesSwaps")}))`;

const holdsSomethingSql = (list: string) =>
  sql`(EXISTS (SELECT 1 FROM list_entries e WHERE e.list_id = ${sql.raw(list)}.id)
    OR (${sql.raw(list)}.list_type = 'want' AND EXISTS (SELECT 1 FROM list_rule u WHERE u.list_id = ${sql.raw(list)}.id)))`;

/** `undecidedSince` must have been read before this, which reads `objekt_variant`. */
export async function loadContext<P extends AlertPair>(pairs: P[], undecidedSince: number) {
  const listIds = unique(pairs.flatMap((pair) => [pair.offerListId, pair.wantListId]));
  const listRows = await db
    .select({
      id: lists.id,
      userId: lists.userId,
      slug: lists.slug,
      name: lists.name,
      profileAddress: lists.profileAddress,
      // The outer columns are qualified by hand: drizzle leaves them bare, and bare they would
      // bind to `p`
      swapPair: sql<boolean>`exists (
        SELECT 1 FROM trade_post r
        JOIN lists p ON p.id = CASE WHEN r.lead_list_id = lists.id THEN r.want_list_id ELSE r.lead_list_id END
        WHERE (r.lead_list_id = lists.id OR r.want_list_id = lists.id)
          AND p.user_id = lists.user_id
          AND ${matchableListSql("p")}
          AND ${ownMatchListSql("p")}
          AND ${holdsSomethingSql("p")}
          AND (p.list_type = 'want') <> (lists.list_type = 'want')
          AND CASE WHEN p.list_type = 'want'
            THEN ${offersSwapsBySide("lists")} AND ${sideStateSql("r", "p", "matchHave")}
            ELSE ${offersSwapsBySide("p")} AND ${sideStateSql("r", "lists", "matchHave")} END
      )`,
    })
    .from(lists)
    .where(inArray(lists.id, listIds));
  const userIds = unique(listRows.map((list) => list.userId));

  const [users, addressRows, prefRows, exact] = await Promise.all([
    db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, userIds)),
    db
      .select({
        userId: userAddress.userId,
        address: userAddress.address,
        nickname: userAddress.nickname,
        isDefault: userAddress.isDefault,
      })
      .from(userAddress)
      .where(inArray(userAddress.userId, userIds))
      .orderBy(sql`${userAddress.linkedAt} ASC NULLS LAST`, asc(userAddress.id)),
    db
      .select({
        userId: notificationPref.userId,
        type: notificationPref.type,
        enabled: notificationPref.enabled,
      })
      .from(notificationPref)
      .where(
        and(
          inArray(notificationPref.userId, userIds),
          inArray(notificationPref.type, [...NOTIFICATION_TYPES]),
        ),
      ),
    fetchExactWants(
      unique(pairs.map((pair) => pair.wantListId)),
      unique(pairs.map((pair) => pair.slug)),
    ),
  ]);
  const byVersion = pairs.filter(
    (pair) => !wantedVersions(exact, pair.wantListId, pair.slug).includes(null),
  );
  const told = await fetchTold(byVersion);
  const toldCopies = copiesTold(told);
  const versioned = unique([
    ...byVersion.flatMap((pair) => (pair.objektId ? [pair.objektId] : [])),
    ...toldCopies,
  ]);

  const nameOf = new Map(users.map((u) => [u.id, u.name]));
  const addresses = addressesByUser(addressRows);

  const alertLists = new Map(
    listRows.map((list): [number, AlertList] => [
      list.id,
      {
        id: list.id,
        userId: list.userId,
        slug: list.slug,
        name: list.name,
        swapPair: list.swapPair,
        ownerName: toPartnerIdentity(
          nameOf.get(list.userId) ?? "",
          [{ profileAddress: list.profileAddress, matches: 0 }],
          addressRows.filter((row) => row.userId === list.userId),
        ).name,
      },
    ]),
  );

  const addressesOfList = new Map(
    listRows.map((list) => [list.id, addresses.get(list.userId) ?? new Set<string>()]),
  );
  const noAddresses = new Set<string>();
  const [held, reprints] = await Promise.all([
    fetchHoldings(
      unique([...pairs.flatMap((pair) => (pair.objektId ? [pair.objektId] : [])), ...toldCopies]),
      copyPairsOf(
        pairs.map((pair) => ({
          slug: pair.slug,
          objektId: pair.objektId,
          addresses: addressesOfList.get(pair.offerListId) ?? noAddresses,
        })),
      ),
    ),
    reprintsAmong(versioned),
  ]);

  return {
    pairs,
    lists: alertLists,
    addresses,
    holdings: withVersions(held, versioned, reprints, undecidedSince),
    exact,
    told,
    prefs: new Map(
      prefRows.map((row) => [prefKey(row.userId, row.type as Alert["type"]), row.enabled]),
    ),
  };
}

async function fetchTold(pairs: readonly AlertPair[]) {
  if (pairs.length === 0) return toldOf([]);
  const couples = new Map(
    pairs.map((pair) => [
      `${pair.wantListId}:${pair.offerListId}`,
      [pair.wantListId, pair.offerListId] as const,
    ]),
  );
  const { rows } = await db.execute<{
    want_list_id: number;
    source_list_id: number;
    collection_slug: string;
    sent_at: number;
  }>(sql`
    SELECT s.want_list_id, s.source_list_id, s.collection_slug,
      (extract(epoch FROM s.created_at) * 1000)::float8 AS sent_at
    FROM unnest(
      ${sql.param([...couples.values()].map(([wantListId]) => wantListId))}::int[],
      ${sql.param([...couples.values()].map(([, sourceListId]) => sourceListId))}::int[]
    ) AS c(want_list_id, source_list_id)
    JOIN want_alert_sent s USING (want_list_id, source_list_id)
    WHERE split_part(s.collection_slug, '#', 1)
      = ANY(${sql.param(unique(pairs.map((pair) => pair.slug)))}::text[])
  `);
  return toldOf(
    rows.map((row) => ({
      wantListId: row.want_list_id,
      sourceListId: row.source_list_id,
      collectionSlug: row.collection_slug,
      sentAt: row.sent_at,
    })),
  );
}
