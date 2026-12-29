import { db } from "@repo/db";
import { listEntries } from "@repo/db/schema";
import { and, isNotNull, sql } from "drizzle-orm";

import { type ExactWants, exactWantsOf } from "../../lib/exact-wants";

/** The matching joins stay on slug, so this says which of their wants ask for one version. */
export async function fetchExactWants(
  listIds: readonly number[],
  slugs: readonly string[],
): Promise<ExactWants> {
  if (listIds.length === 0 || slugs.length === 0) return exactWantsOf([]);
  // the names stay here: thirteen thousand of them took Postgres 0.4 s to find nothing
  const asked = new Set(slugs);
  const rows = await db
    .selectDistinct({
      listId: listEntries.listId,
      slug: listEntries.collectionSlug,
      version: listEntries.version,
    })
    .from(listEntries)
    .where(
      and(
        sql`${listEntries.listId} = ANY(${sql.param([...listIds])}::int[])`,
        isNotNull(listEntries.version),
      ),
    );
  return exactWantsOf(
    rows.flatMap(({ slug, ...row }) =>
      slug !== null && asked.has(slug) ? [{ ...row, slug }] : [],
    ),
  );
}
