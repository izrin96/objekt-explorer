/**
 * Plain reads only, and it refuses to start unless the connection is read-only:
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env --env-file=../../.env.local src/script/trade-post-drift.ts
 *
 * Drop the second `--env-file` to read production. Exits 1 when any count is above zero.
 */
import { db } from "@repo/db";
import { type SQL, sql } from "drizzle-orm";

const SAMPLE = 10;

const { rows: mode } = await db.execute<{ transaction_read_only: string }>(
  sql`show transaction_read_only`,
);
if (mode[0]?.transaction_read_only !== "on") {
  console.error(
    "[trade-post-drift] the connection is not read-only; pass PGOPTIONS='-c default_transaction_read_only=on'",
  );
  process.exit(1);
}

const CHECKS: [label: string, query: SQL][] = [
  [
    "a list on Trade that is in no row (list ids)",
    sql`SELECT l.id FROM lists l
        WHERE l.discoverable AND l.list_type IN ('have', 'sale', 'want') AND NOT EXISTS (
          SELECT 1 FROM trade_post tp WHERE l.id IN (tp.lead_list_id, tp.want_list_id))`,
  ],
  [
    "a list in two rows (list ids)",
    sql`SELECT m.id FROM trade_post tp
        CROSS JOIN LATERAL (VALUES (tp.lead_list_id), (tp.want_list_id)) m(id)
        WHERE m.id IS NOT NULL GROUP BY m.id HAVING count(*) > 1`,
  ],
  [
    "a row with another owner's list, a want list that is not one, or a want-led row holding a want list (row ids)",
    sql`SELECT tp.id FROM trade_post tp
        JOIN lists o ON o.id = tp.lead_list_id
        LEFT JOIN lists w ON w.id = tp.want_list_id
        WHERE o.user_id <> tp.user_id OR o.list_type NOT IN ('have', 'sale', 'want')
          OR (w.id IS NOT NULL AND (w.user_id <> tp.user_id OR w.list_type <> 'want'
            OR o.list_type = 'want'))`,
  ],
  [
    "an offer whose post is another person's row (offer ids)",
    sql`SELECT o.id FROM offer o JOIN trade_post tp ON tp.id = o.post_id
        WHERE tp.user_id <> o.to_user_id`,
  ],
  [
    "a list whose Trade state disagrees with its rows (list ids)",
    sql`WITH sides AS (
          SELECT s.list_id, bool_or(s.on_trade) AS on_trade
          FROM trade_post tp
          CROSS JOIN LATERAL (VALUES
            (tp.lead_list_id, tp.lead_on_trade),
            (tp.want_list_id, tp.want_on_trade)
          ) s(list_id, on_trade)
          WHERE s.list_id IS NOT NULL
          GROUP BY s.list_id)
        SELECT l.id FROM lists l LEFT JOIN sides ON sides.list_id = l.id
        WHERE l.list_type IN ('have', 'sale', 'want')
          AND l.discoverable <> coalesce(sides.on_trade, false)`,
  ],
  [
    "a row whose Open to or takes_swaps breaks a post rule (row ids)",
    sql`SELECT tp.id FROM trade_post tp
        JOIN lists o ON o.id = tp.lead_list_id
        WHERE (tp.want_list_id IS NULL AND (tp.want_on_trade OR tp.want_bumped_at IS NOT NULL))
          OR (o.list_type <> 'sale' AND tp.takes_swaps)`,
  ],
  [
    "a hide on its hider's own row (row ids)",
    sql`SELECT hp.post_id AS id FROM hidden_trade_post hp
        JOIN trade_post tp ON tp.id = hp.post_id
        WHERE tp.user_id = hp.user_id`,
  ],
  [
    "a row that reads as two posts (row ids)",
    sql`SELECT tp.id FROM trade_post tp
        JOIN lists o ON o.id = tp.lead_list_id
        WHERE tp.lead_on_trade AND tp.want_on_trade AND tp.want_list_id IS NOT NULL
          AND o.list_type = 'sale' AND NOT tp.takes_swaps`,
  ],
];

const NOTES: [label: string, query: SQL][] = [
  [
    "an offer on a list that leads a row, with no post id (offer ids)",
    sql`SELECT o.id FROM offer o
        WHERE o.post_id IS NULL AND o.post_list_id IS NOT NULL AND EXISTS (
          SELECT 1 FROM trade_post tp WHERE tp.lead_list_id = o.post_list_id)`,
  ],
];

const { rows: total } = await db.execute<{ n: number }>(
  sql`SELECT count(*)::int AS n FROM trade_post`,
);
console.log(`[trade-post-drift] ${total[0]?.n ?? 0} rows in trade_post`);

function report(ids: number[], label: string) {
  const sample = ids.slice(0, SAMPLE);
  console.log(
    `${String(ids.length).padStart(6)}  ${label}${sample.length ? `: ${sample.join(", ")}` : ""}`,
  );
}

let drift = 0;
for (const [label, query] of CHECKS) {
  const { rows } = await db.execute<{ id: number }>(sql`${query} ORDER BY 1`);
  drift += rows.length;
  report(
    rows.map((row) => row.id),
    label,
  );
}

for (const [label, query] of NOTES) {
  const { rows } = await db.execute<{ id: number }>(sql`${query} ORDER BY 1`);
  report(
    rows.map((row) => row.id),
    label,
  );
}

console.log(drift === 0 ? "[trade-post-drift] in step" : `[trade-post-drift] ${drift} out of step`);
process.exit(drift === 0 ? 0 : 1);
