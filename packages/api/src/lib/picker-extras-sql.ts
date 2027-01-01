import { objekts } from "@repo/db/indexer/schema";
import { and, eq, inArray, sql } from "drizzle-orm";
import { alias, QueryBuilder } from "drizzle-orm/pg-core";

export function extraCollections(linkedAddresses: string[]) {
  const held = alias(objekts, "held");
  return new QueryBuilder()
    .select({ id: held.collectionId })
    .from(held)
    .where(and(inArray(held.owner, linkedAddresses), eq(held.transferable, true)))
    .groupBy(held.collectionId)
    .having(sql`count(*) >= 2`);
}

export const isExtra = (linkedAddresses: string[]) =>
  inArray(objekts.collectionId, extraCollections(linkedAddresses));

export const collectionIdIn = (ids: string[]) =>
  sql`${objekts.collectionId} = ANY(${sql.param(ids)}::uuid[])`;
