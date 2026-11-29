import type { Tx } from "@repo/db";
import { lists, tradePost } from "@repo/db/schema";
import { and, eq, exists, not, or, sql } from "drizzle-orm";

/**
 * The post-only lists of the viewer's draft group that holds `listId`: those of its `created_at`
 * in no post row, optionally of one role, one statement. The caller holds the lists' locks.
 */
export function draftGroupOf(
  tx: Tx,
  userId: string,
  listId: number,
  role?: "have" | "sale" | "want",
) {
  return tx
    .select({ id: lists.id, slug: lists.slug, listType: lists.listType })
    .from(lists)
    .where(
      and(
        eq(lists.userId, userId),
        eq(lists.postOnly, true),
        role === undefined ? undefined : eq(lists.listType, role),
        eq(lists.createdAt, sql`(SELECT created_at FROM ${lists} WHERE id = ${listId})`),
        not(
          exists(
            tx
              .select({ one: sql`1` })
              .from(tradePost)
              .where(or(eq(tradePost.leadListId, lists.id), eq(tradePost.wantListId, lists.id))),
          ),
        ),
      ),
    )
    .orderBy(lists.id);
}
