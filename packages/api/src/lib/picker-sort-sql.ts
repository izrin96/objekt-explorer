import { type SQL, sql } from "drizzle-orm";

import type { CandidateCursor } from "../schemas/offer";

type Cols = { no: SQL; rank: SQL; received: SQL; slug: SQL };

/** `"C"` pins code-unit order, which equals the grid's on `[0-9]+[A-Z]` whatever the database collates by. */
export const collectionNoOrder = ({ no, rank, received, slug }: Cols) =>
  sql`${no} COLLATE "C" ASC, ${rank} ASC, ${received} DESC, ${slug} DESC`;

/** The groups after `cursor`; the directions are mixed, so it is spelled out rather than a row comparison. */
export const collectionNoAfter = (
  { no, rank, received, slug }: Cols,
  cursor: Extract<CandidateCursor, { sort: "collectionNo" }>,
) =>
  sql`(${no} COLLATE "C" > ${cursor.no}::text OR (${no} COLLATE "C" = ${cursor.no}::text AND (${rank} > ${cursor.rank}::int OR (${rank} = ${cursor.rank}::int AND (${received}, ${slug}) < (${cursor.receivedAt}::timestamptz, ${cursor.slug}::text)))))`;

/** A grouped read's first sort key: false for a collection in `first`, so those come first. */
export const isNotIn = (slug: SQL, first: readonly string[]) =>
  sql`${slug} <> ALL(${sql.param(first)}::text[])`;

export const groupedOrder = (outside: SQL | null, order: SQL) =>
  outside ? sql`${outside}, ${order}` : order;

/**
 * `after` behind the group: what follows a by-hand cursor is the rest of its group and all of the
 * rule group; what follows a rule cursor is the rest of the rule group.
 */
export const groupedAfter = (outside: SQL | null, byRule: boolean | undefined, after: SQL) => {
  if (!outside) return after;
  return byRule ? sql`(${outside} AND ${after})` : sql`(${outside} OR ${after})`;
};
