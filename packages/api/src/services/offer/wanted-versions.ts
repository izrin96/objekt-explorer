import { db } from "@repo/db";
import { listEntries, lists } from "@repo/db/schema";
import type { ObjektVersion } from "@repo/lib/reprint";
import { type SQL, and, eq, inArray } from "drizzle-orm";

import { versionsNeeded, wantKeysAsked } from "../../lib/offer-recipient-rules";
import { unique } from "../../lib/unique";
import { versionsOfCopies } from "../objekt/reprint";
import { ownMatchList } from "../trade/lists";

export const myWantsWhere = (userId: string) =>
  and(eq(lists.userId, userId), eq(lists.listType, "want"), ownMatchList);

export async function wantKeysOn(where: SQL | undefined, slugs: string[]) {
  if (slugs.length === 0) return new Set<string>();
  const rows = await db
    .selectDistinct({
      listId: listEntries.listId,
      slug: listEntries.collectionSlug,
      version: listEntries.version,
    })
    .from(listEntries)
    .innerJoin(lists, eq(lists.id, listEntries.listId))
    .where(and(where, inArray(listEntries.collectionSlug, unique(slugs))));
  return wantKeysAsked(rows.map((row) => ({ ...row, slug: row.slug! })));
}

export async function givenVersions(
  gives: readonly { collectionSlug: string; objektId?: string | null }[],
  wanted: ReadonlySet<string> | null,
): Promise<Map<string, ObjektVersion | null>> {
  return versionsOfCopies(wanted ? versionsNeeded(gives, wanted) : []);
}
