import { indexer } from "@repo/db/indexer";
import { objekts, objektVariants } from "@repo/db/indexer/schema";
import { chunkMap } from "@repo/lib";
import { and, eq, getColumns, inArray, sql } from "drizzle-orm";

import { TOKEN_CHUNK_SIZE } from "../../constants";
import { unique } from "../../lib/unique";

/**
 * Whether a row of `objekt` is a reprint, for any select that reads that table by its own name.
 * As an EXISTS the planner hashes every reprint first, which took a 60-row page from 1 ms to 16.
 */
export const isReprint = sql<boolean>`coalesce((select v.variant = 'reprint' from objekt_variant v where v.token_id = objekt.id), false)`;

/** Every column of `objekt`, and whether it is a reprint: what `mapOwnedObjekt` reads. */
export const ownedObjektColumns = { ...getColumns(objekts), reprint: isReprint };

/** The reprints among `tokenIds`, for a caller that holds ids and reads no `objekt` row. */
export async function reprintsAmong(tokenIds: string[]): Promise<Set<string>> {
  const rows = await chunkMap(unique(tokenIds), TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({ tokenId: objektVariants.tokenId })
      .from(objektVariants)
      .where(and(inArray(objektVariants.tokenId, batch), eq(objektVariants.variant, "reprint"))),
  );
  return new Set(rows.map((row) => row.tokenId));
}
