import { ORPCError } from "@orpc/server";
import { db } from "@repo/db";
import { lists, tradePost } from "@repo/db/schema";
import { and, eq, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { addressesByUser } from "../../../lib/trade-rank";
import { listPostSql } from "../../../lib/trade-sql";
import type { ListType } from "../../../schemas/list";
import { postRatioOf } from "../../../schemas/trade-ratio";
import { notBlockedEither, notTradeSanctioned } from "../../moderation/safety";
import { matchableList } from "../lists";
import { fetchAddresses } from "../matches/holdings";
import { type FeedList, feedListByListColumns, fetchPostEntries } from "./entries";
import { listedPost, postsCte } from "./query";

export const TRADE_TYPES = ["have", "want", "sale"] as const satisfies ListType[];
export const isTradeType = (type: ListType): type is (typeof TRADE_TYPES)[number] =>
  (TRADE_TYPES as readonly ListType[]).includes(type);

/** A list the viewer may see on Trade: shown there, its owner not trade-sanctioned, no block either way. */
export const visibleOnTrade = (viewerId: string | null) =>
  and(
    eq(lists.discoverable, true),
    matchableList,
    notTradeSanctioned(sql`${lists.userId}`),
    viewerId === null ? undefined : notBlockedEither(viewerId, sql`${lists.userId}`),
  );

/**
 * A list on Trade the viewer may see: not gone, off Trade, sanctioned or blocked either way. `says`
 * is what its post says about its ratio.
 */
export async function findTradeList(viewerId: string | null, listId: number) {
  const lead = alias(lists, "lead");
  const [found] = await db
    .select({
      list: feedListByListColumns,
      row: {
        ratioGive: tradePost.ratioGive,
        ratioGet: tradePost.ratioGet,
        matchHave: tradePost.matchHave,
      },
      leadType: lead.listType,
    })
    .from(lists)
    .leftJoin(tradePost, eq(tradePost.id, listPostSql("lists")))
    .leftJoin(lead, eq(lead.id, tradePost.leadListId))
    .where(and(eq(lists.id, listId), visibleOnTrade(viewerId)));
  if (!found || !isTradeType(found.list.listType)) throw new ORPCError("NOT_FOUND");
  const { list, row, leadType } = found;
  return {
    ...list,
    listType: found.list.listType,
    says: row && leadType ? postRatioOf(row, leadType) : null,
  };
}

/** A list's shown entries: have and sale narrowed to what the owner can still trade. */
export async function tradeEntriesOf(
  list: Pick<FeedList, "id" | "userId" | "listType" | "updatedAt">,
) {
  const addressRows = await fetchAddresses([list.userId]);
  const entriesOf = await fetchPostEntries([list], addressesByUser(addressRows));
  return entriesOf.get(list.id) ?? [];
}

/** A person's lists the viewer sees on Trade, in posts still listed: those their strips draw. */
export async function listedTradeLists(viewerId: string, personId: string) {
  const rows = await db
    .select(feedListByListColumns)
    .from(lists)
    .where(
      and(
        eq(lists.userId, personId),
        visibleOnTrade(viewerId),
        sql`${lists.id} IN (
          WITH ${postsCte}
          SELECT posts.id FROM posts WHERE posts.user_id = ${personId} AND ${listedPost}
          UNION
          SELECT posts.partner_id FROM posts
          WHERE posts.user_id = ${personId} AND ${listedPost} AND posts.partner_id IS NOT NULL
        )`,
      ),
    )
    .orderBy(lists.id);
  return rows.flatMap((list) =>
    isTradeType(list.listType) ? [{ ...list, listType: list.listType }] : [],
  );
}
