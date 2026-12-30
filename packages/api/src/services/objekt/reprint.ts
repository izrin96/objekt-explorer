import { indexer } from "@repo/db/indexer";
import { objekts, objektVariants } from "@repo/db/indexer/schema";
import { chunkMap } from "@repo/lib";
import { copyVersion, type ObjektVersion, UNDECIDED_MS } from "@repo/lib/reprint";
import { and, eq, getColumns, gte, inArray, sql } from "drizzle-orm";

import { TOKEN_CHUNK_SIZE } from "../../constants";
import { unique } from "../../lib/unique";

/** As an EXISTS the planner hashes every reprint first, which took a 60-row page from 1 ms to 16. */
export const isReprint = sql<boolean>`coalesce((select v.variant = 'reprint' from objekt_variant v where v.token_id = objekt.id), false)`;

export const ownedObjektColumns = { ...getColumns(objekts), reprint: isReprint };

/** Every collection with a copy marked as a reprint. Reads each mark, so it takes seconds. */
export async function reprintedSlugs(): Promise<string[]> {
  const { rows } = await indexer.execute<{ slug: string }>(sql`
    SELECT DISTINCT c.slug
    FROM objekt_variant v
    JOIN objekt o ON o.id = v.token_id
    JOIN collection c ON c.id = o.collection_id
    WHERE v.variant = 'reprint'
  `);
  return rows.map((row) => row.slug);
}

export async function reprintsAmong(tokenIds: string[]): Promise<Set<string>> {
  const rows = await chunkMap(unique(tokenIds), TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({ tokenId: objektVariants.tokenId })
      .from(objektVariants)
      .where(and(inArray(objektVariants.tokenId, batch), eq(objektVariants.variant, "reprint"))),
  );
  return new Set(rows.map((row) => row.tokenId));
}

/** Each copy's version, null while it is too new to say. A token the indexer lacks has no key. */
export async function versionsOfCopies(
  tokenIds: string[],
  undecidedSince = Date.now() - UNDECIDED_MS,
): Promise<Map<string, ObjektVersion | null>> {
  const rows = await chunkMap(unique(tokenIds), TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({ id: objekts.id, mintedAt: objekts.mintedAt, reprint: isReprint })
      .from(objekts)
      .where(inArray(objekts.id, batch)),
  );
  return new Map(
    rows.map(({ id, mintedAt, reprint }) => [
      id,
      copyVersion({ reprint, mintedAt }, undecidedSince),
    ]),
  );
}

/** The tokens minted since `since`, in ms. Filtered in Postgres, so it returns few rows or none. */
export async function mintedSince(tokenIds: string[], since: number): Promise<Set<string>> {
  const rows = await chunkMap(unique(tokenIds), TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({ tokenId: objekts.id })
      .from(objekts)
      .where(and(inArray(objekts.id, batch), gte(objekts.mintedAt, new Date(since).toISOString()))),
  );
  return new Set(rows.map((row) => row.tokenId));
}
