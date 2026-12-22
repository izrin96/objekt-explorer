import type { Tx } from "@repo/db";
import { lists } from "@repo/db/schema";
import { eq } from "drizzle-orm";

/** A trade row is locked before a list's, never after. */
export async function lockList(tx: Tx, listId: number) {
  const locked = await tx
    .select({ id: lists.id })
    .from(lists)
    .where(eq(lists.id, listId))
    .for("no key update");
  return locked.length > 0;
}
