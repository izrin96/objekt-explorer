import { db } from "@repo/db";
import { lists } from "@repo/db/schema";
import { inArray, sql } from "drizzle-orm";

type Counter = {
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<number>;
};

export const tradeVersionKey = (userId: string) => `trade:foryou:v:${userId}`;

export const ruleVersionKey = (userId: string) => `trade:rules:v:${userId}`;

const VERSION_TTL_SECONDS = 7 * 24 * 60 * 60;

async function bump(redis: Counter, key: string) {
  await redis.incr(key);
  await redis.expire(key, VERSION_TTL_SECONDS);
}

export async function bumpTradeVersion(redis: Counter, userIds: Iterable<string>) {
  await Promise.all([...new Set(userIds)].map((userId) => bump(redis, tradeVersionKey(userId))));
}

/**
 * For a write that changes a want list's rule entries and nothing else, `updated_at` included: the
 * alert job then tests only the matches those entries touch. The trade version goes last: the other
 * way round, a read between the two hides the person's next edit.
 */
export async function bumpRuleVersion(redis: Counter, userId: string) {
  await bump(redis, ruleVersionKey(userId));
  await bump(redis, tradeVersionKey(userId));
}

export async function touchListWith(redis: Counter, listIds: number[]) {
  const ids = [...new Set(listIds)];
  if (ids.length === 0) return;

  const rows = await db
    .update(lists)
    .set({ updatedAt: sql`now()` })
    .where(inArray(lists.id, ids))
    .returning({ userId: lists.userId });

  await bumpTradeVersion(
    redis,
    rows.map((row) => row.userId),
  );
}
