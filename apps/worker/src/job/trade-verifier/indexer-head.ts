import { parseIndexerSeen } from "@repo/api/lib/indexer-seen";
import { INDEXER_SEEN_KEY, type IndexerSeen } from "@repo/api/schemas/offer";
import { indexer } from "@repo/db/indexer";
import { sql } from "drizzle-orm";

import { blockTime } from "../../lib/block-time";
import { log } from "../../lib/log";
import { redis } from "../../lib/redis";
import { seenUntilOf } from "../../lib/seen-until";

const verifierLog = log("verifier");

export async function readIndexerHead(): Promise<IndexerSeen | null> {
  try {
    const result = await indexer.execute<{ height: number | null; held_from: number | null }>(sql`
      SELECT greatest(
        (SELECT max(height) FROM squid_processor.status),
        (SELECT max(height) FROM squid_processor.hot_block)
      ) AS height,
      (SELECT extract(epoch FROM min(timestamp)) * 1000 FROM pending_transfer)::float8 AS held_from
    `);
    const height = result.rows[0]?.height;
    if (height == null) throw new Error("no processor height");
    const heldFrom = result.rows[0]?.held_from;
    const head = await blockTime(height);
    const seenUntil = seenUntilOf(head, heldFrom ?? null);
    const seen = { seenUntil, readAt: new Date().toISOString() };
    await redis.set(INDEXER_SEEN_KEY, JSON.stringify(seen));
    return seen;
  } catch (error) {
    verifierLog.warn(`Could not read the indexer head: ${String(error)}`);
    return parseIndexerSeen(await redis.get(INDEXER_SEEN_KEY));
  }
}
