/**
 * Fills the ratio of posts from before a post had one: a Swap post whose sides hold exactly one
 * Ratio for all gets it as its own, 1 for N from the Has list or N for 1 from the Wants list. Posts
 * with both or neither, Sell and Buy posts, and every post whose ratio was ever saved stay as they
 * are, and `lists.ratio` is not touched. Run it at least a day after the web that shows a post's
 * ratio is live: a tab from before it still writes `lists.ratio`.
 *
 * A dry run by default, on a connection that must be read-only. `--apply` writes in one
 * transaction and leaves the ids and values in `--out`, which must not exist. `--undo <file>` sets
 * the posts of that file back, only while they still hold the filled values; it too is a dry run
 * without `--apply`.
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env --env-file=../../.env.local src/script/fill-post-ratios.ts
 *   bun run --env-file=../../.env --env-file=../../.env.local src/script/fill-post-ratios.ts --apply --out tmp/post-ratios.json
 *   bun run --env-file=../../.env --env-file=../../.env.local src/script/fill-post-ratios.ts --undo tmp/post-ratios.json --apply
 *
 * Drop the second `--env-file` to reach production.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";

import { db } from "@repo/db";
import { sql } from "drizzle-orm";

import { type FilledRatio, filledRatios } from "@/lib/filled-ratios";

const TAG = "[fill-post-ratios]";
const SAMPLE = 10;

const { values: args } = parseArgs({
  options: {
    apply: { type: "boolean", default: false },
    out: { type: "string" },
    undo: { type: "string" },
  },
  strict: true,
});

function fail(message: string): never {
  console.error(`${TAG} refused: ${message}`);
  process.exit(1);
}

if (args.apply && !args.undo && !args.out) fail("--apply needs --out <file> for its record");
if (args.out && (args.undo || !args.apply)) fail("--out goes with --apply alone");

const { rows: mode } = await db.execute<{ database: string; read_only: string }>(
  sql`SELECT current_database() AS database, current_setting('transaction_read_only') AS read_only`,
);
const readOnly = mode[0]?.read_only === "on";
if (!args.apply && !readOnly) {
  fail("a dry run needs PGOPTIONS='-c default_transaction_read_only=on'");
}
if (args.apply && readOnly) fail("--apply needs a writable connection");
console.log(`${TAG} ${args.apply ? "APPLY" : "dry run"} on ${mode[0]?.database}`);

const sides = sql`
  SELECT tp.id,
         CASE WHEN lead.list_type = 'have' THEN lead.ratio END AS have_ratio,
         CASE WHEN tp.match_have THEN
           CASE WHEN lead.list_type = 'want' THEN lead.ratio ELSE want.ratio END
         END AS want_ratio
  FROM trade_post tp
  JOIN lists lead ON lead.id = tp.lead_list_id
  LEFT JOIN lists want ON want.id = tp.want_list_id
  WHERE lead.list_type IN ('have', 'want') AND tp.ratio_give IS NULL`;

const give = sql`CASE WHEN s.have_ratio IS NULL THEN s.want_ratio ELSE 1 END`;
const get = sql`coalesce(s.have_ratio, 1)`;
const oneSided = sql`(s.have_ratio IS NULL) <> (s.want_ratio IS NULL)`;

function report(rows: readonly FilledRatio[]) {
  for (const { id, give, get } of rows.slice(0, SAMPLE)) {
    console.log(`  post ${id}: ${give} for ${get}`);
  }
  if (rows.length > SAMPLE) console.log(`  and ${rows.length - SAMPLE} more`);
}

async function dryFill() {
  const { rows: counts } = await db.execute<{ have: number; want: number; both: number }>(sql`
    WITH sides AS (${sides})
    SELECT (count(*) FILTER (WHERE have_ratio IS NOT NULL AND want_ratio IS NULL))::int AS have,
           (count(*) FILTER (WHERE have_ratio IS NULL AND want_ratio IS NOT NULL))::int AS want,
           (count(*) FILTER (WHERE have_ratio IS NOT NULL AND want_ratio IS NOT NULL))::int AS both
    FROM sides`);
  const { rows } = await db.execute<FilledRatio>(sql`
    WITH sides AS (${sides})
    SELECT s.id, ${give} AS give, ${get} AS get FROM sides s WHERE ${oneSided} ORDER BY s.id`);
  const { have, want, both } = counts[0]!;
  console.log(
    `${TAG} would fill ${rows.length}: ${have} from Has, ${want} from Wants; ` +
      `${both} with both sides set stay as they are`,
  );
  report(rows);
}

async function fill(out: string) {
  const rows = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT set_config('lock_timeout', '3s', true)`);
    // the test on tp itself, not only in sides: Postgres reads it again on a row this waited for
    const { rows: filled } = await tx.execute<FilledRatio>(sql`
      WITH sides AS (${sides})
      UPDATE trade_post tp SET ratio_give = ${give}, ratio_get = ${get}
      FROM sides s
      WHERE s.id = tp.id AND tp.ratio_give IS NULL AND ${oneSided}
      RETURNING tp.id, tp.ratio_give AS give, tp.ratio_get AS get`);
    writeFileSync(out, `${JSON.stringify(filled)}\n`, { flag: "wx" });
    return filled;
  });
  console.log(`${TAG} filled ${rows.length}, recorded in ${out}`);
  report(rows);
}

async function undo(file: string) {
  const recorded = filledRatios(readFileSync(file, "utf8"));
  const column = (key: keyof FilledRatio) => sql.param(recorded.map((row) => row[key]));
  const record = sql`
    unnest(${column("id")}::int[], ${column("give")}::smallint[], ${column("get")}::smallint[])
      AS r(id, give, get)`;
  const held = sql`tp.id = r.id AND tp.ratio_give = r.give AND tp.ratio_get = r.get`;
  const count = args.apply
    ? await db.transaction(async (tx) => {
        await tx.execute(sql`SELECT set_config('lock_timeout', '3s', true)`);
        const { rows } = await tx.execute<{ id: number }>(sql`
          UPDATE trade_post tp SET ratio_give = NULL, ratio_get = NULL FROM ${record}
          WHERE ${held} RETURNING tp.id`);
        return rows.length;
      })
    : (
        await db.execute<{ n: number }>(
          sql`SELECT count(*)::int AS n FROM trade_post tp JOIN ${record} ON ${held}`,
        )
      ).rows[0]!.n;
  console.log(
    `${TAG} ${args.apply ? "set back" : "would set back"} ${count} of ${recorded.length}; ` +
      `the rest are gone or were changed since`,
  );
}

try {
  if (args.undo) await undo(args.undo);
  else if (args.apply) await fill(args.out!);
  else await dryFill();
} finally {
  await db.$client.end();
}
