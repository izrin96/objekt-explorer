import { db } from "@repo/db";
import { sql } from "drizzle-orm";

import { needsSeed, type State, WAIT_MS } from "../../lib/want-alert-state";
import { fetchPairs, type Pair } from "./pairs";

const SEED_BATCH = 5000;

type Range = [after: number, upTo: number];

/**
 * The next pairs to write as waiting when the job first runs with `want_alert_waiting`: the last
 * 24 hours up to the cursor, a slice a run, oldest first. `next` is what is left after it.
 */
export async function readSeed(state: State, cursor: number, nowMs: number) {
  const range = needsSeed(state) ? await seedRange(cursor, nowMs) : state.seed;
  const last = range ? await sliceEnd(range) : null;
  if (!range || last === null) return { range: null, pairs: [] as Pair[], next: null };
  const pairs = await fetchPairs({
    where: sql`e.id > ${range[0]} AND e.id <= ${last}`,
    order: "entry",
    limit: null,
    ownFirst: true,
    skipWaiting: true,
  });
  return { range, pairs, next: last < range[1] ? ([last, range[1]] satisfies Range) : null };
}

async function seedRange(cursor: number, nowMs: number): Promise<Range> {
  const { rows } = await db.execute<{ after: number | null }>(sql`
    SELECT max(id) AS after FROM list_entries
    WHERE id <= ${cursor} AND created_at <= ${new Date(nowMs - WAIT_MS).toISOString()}
  `);
  return [rows[0]?.after ?? 0, cursor];
}

async function sliceEnd([after, upTo]: Range) {
  const { rows } = await db.execute<{ last_id: number | null }>(sql`
    SELECT max(id) AS last_id FROM (
      SELECT id FROM list_entries WHERE id > ${after} AND id <= ${upTo} ORDER BY id LIMIT ${SEED_BATCH}
    ) b
  `);
  return rows[0]?.last_id ?? null;
}
