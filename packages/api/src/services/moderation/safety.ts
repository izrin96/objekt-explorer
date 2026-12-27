import { db } from "@repo/db";
import { userSanction } from "@repo/db/schema";
import { and, gt, inArray, isNull, lte, ne, or, type SQL, sql } from "drizzle-orm";

import type { TradeSanction } from "../../lib/offer-rules";

export type UserRef = SQL | string;

export const ref = (user: UserRef) => (typeof user === "string" ? sql`${user}` : user);

/**
 * Neither account has blocked the other. Two lookups, not one with OR, which no hash and no single
 * key can answer: over many pairs Postgres read the whole table for each.
 */
export function notBlockedEither(a: UserRef, b: UserRef) {
  return sql`(NOT EXISTS (
    SELECT 1 FROM user_block ub WHERE ub.blocker_id = ${ref(a)} AND ub.blocked_id = ${ref(b)}
  ) AND NOT EXISTS (
    SELECT 1 FROM user_block ub WHERE ub.blocker_id = ${ref(b)} AND ub.blocked_id = ${ref(a)}
  ))`;
}

/** The viewer has not blocked the other account; what only the blocker's own views hide. */
export function notBlockedBy(viewerId: string, other: UserRef) {
  return sql`NOT EXISTS (
    SELECT 1 FROM user_block ub WHERE ub.blocker_id = ${viewerId} AND ub.blocked_id = ${ref(other)}
  )`;
}

/** The viewer blocked this account: their own block only, never the reverse, which stays hidden. */
export async function blockedByViewer(viewerId: string, otherId: string) {
  const { rows } = await db.execute<{ blocked: boolean }>(
    sql`SELECT NOT ${notBlockedBy(viewerId, otherId)} AS blocked`,
  );
  return rows[0]?.blocked ?? false;
}

/**
 * The one definition of an active sanction, over a `user_sanction` row: not revoked and not
 * past its end. A warn is a notice, never active.
 */
export const activeSanctionWhere = and(
  ne(userSanction.type, "warn"),
  isNull(userSanction.revokedAt),
  or(isNull(userSanction.expiresAt), gt(userSanction.expiresAt, sql`now()`)),
)!;

/** The account is under an active ban, which reads as accepting no messages. */
export function banned(user: UserRef) {
  return sql`EXISTS (
    SELECT 1 FROM ${userSanction}
    WHERE ${userSanction.userId} = ${ref(user)} AND ${userSanction.type} = 'ban'
      AND ${activeSanctionWhere}
  )`;
}

/**
 * Whether the owner's pages hide Message from this viewer: a block either way, or the owner's
 * ban. A signed-out viewer has no block to read.
 */
export async function messageBarred(viewerId: string | undefined, ownerId: string) {
  const blocked = viewerId ? sql`NOT ${notBlockedEither(viewerId, ownerId)}` : sql`false`;
  const { rows } = await db.execute<{ barred: boolean }>(
    sql`SELECT ${blocked} OR ${banned(ownerId)} AS barred`,
  );
  return rows[0]?.barred ?? false;
}

const tradeSanction = sql`${userSanction.type} IN ('trade_block', 'ban')`;

/** A trade block or ban that reached its end date in the window, over a `user_sanction` row. */
export const tradeSanctionEndedWhere = (after: Date, upTo: Date) =>
  and(
    tradeSanction,
    isNull(userSanction.revokedAt),
    gt(userSanction.expiresAt, after.toISOString()),
    lte(userSanction.expiresAt, upTo.toISOString()),
  )!;

/** An active trade block or ban: the account takes no part in offers, trades or any feed of lists. */
export function notTradeSanctioned(user: UserRef) {
  return sql`NOT EXISTS (
    SELECT 1 FROM ${userSanction}
    WHERE ${userSanction.userId} = ${ref(user)}
      AND ${tradeSanction}
      AND ${activeSanctionWhere}
  )`;
}

export async function readTradeSanctions(userIds: string[]): Promise<Map<string, TradeSanction>> {
  if (userIds.length === 0) return new Map();
  const rows = await db
    .select({
      userId: userSanction.userId,
      banned: sql<boolean>`bool_or(${userSanction.type} = 'ban')`,
    })
    .from(userSanction)
    .where(and(inArray(userSanction.userId, userIds), tradeSanction, activeSanctionWhere))
    .groupBy(userSanction.userId);
  return new Map(rows.map((row) => [row.userId, row.banned ? "ban" : "trade_block"]));
}
