import { db, type Tx } from "@repo/db";
import { user, userAddress } from "@repo/db/schema";
import { asc, inArray, sql } from "drizzle-orm";

import { chatIdentity } from "../../lib/chat-rules";
import type { PartnerIdentity } from "../../lib/trade-rank";
import type { LinkedProfile } from "../../schemas/trade-person";

/**
 * How each account is named to the people it chats and trades with. A caller inside a
 * transaction passes it, so the read never waits on a second pool connection while the
 * transaction holds its locks.
 */
export async function loadIdentities(userIds: string[], executor: typeof db | Tx = db) {
  const ids = [...new Set(userIds)];
  if (ids.length === 0)
    return new Map<string, { account: typeof user.$inferSelect; identity: PartnerIdentity }>();
  const [users, addresses] = await Promise.all([
    executor.select().from(user).where(inArray(user.id, ids)),
    executor
      .select({
        userId: userAddress.userId,
        address: userAddress.address,
        nickname: userAddress.nickname,
        isDefault: userAddress.isDefault,
      })
      .from(userAddress)
      .where(inArray(userAddress.userId, ids))
      .orderBy(sql`${userAddress.linkedAt} ASC NULLS LAST`, asc(userAddress.id)),
  ]);

  const addressesOf = new Map<string, LinkedProfile[]>();
  for (const { userId, ...profile } of addresses) {
    if (userId) addressesOf.set(userId, [...(addressesOf.get(userId) ?? []), profile]);
  }
  return new Map(
    users.map((account) => [
      account.id,
      { account, identity: chatIdentity(account.name, addressesOf.get(account.id) ?? []) },
    ]),
  );
}
