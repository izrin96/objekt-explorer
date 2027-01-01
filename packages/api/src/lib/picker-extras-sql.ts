import { objekts } from "@repo/db/indexer/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import { alias, QueryBuilder } from "drizzle-orm/pg-core";

/**
 * The collections that are extras, one `collection_id` a row. Callers pass every linked profile of
 * the person, not just the list's own.
 */
export function extraCollections(addresses: string[]) {
  const held = alias(objekts, "held");
  return new QueryBuilder()
    .select({ id: held.collectionId })
    .from(held)
    .where(and(inArray(held.owner, addresses), eq(held.transferable, true)))
    .groupBy(held.collectionId)
    .having(sql`count(*) >= 2`);
}

export const isExtra = (addresses: string[]) =>
  inArray(objekts.collectionId, extraCollections(addresses));

/** The same test against ids already read: one array parameter, and no ids keeps nothing. */
export const inCollections = (ids: string[]) =>
  sql`${objekts.collectionId} = ANY(${sql.param(ids)}::uuid[])`;
