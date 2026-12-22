import type { Tx } from "@repo/db";
import { lists } from "@repo/db/schema";
import { eq } from "drizzle-orm";

/**
 * Locks a list's row until the transaction ends; false for no such list. Every write that can
 * change a want count, or that must not pass a list's limits twice, queues here. A trade row is
 * locked before it, never after.
 */
export async function lockList(tx: Tx, listId: number) {
  const locked = await tx
    .select({ id: lists.id })
    .from(lists)
    .where(eq(lists.id, listId))
    .for("no key update");
  return locked.length > 0;
}
