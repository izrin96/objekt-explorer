import { MINUTE_MS } from "@repo/api/lib/time";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { objekts, objektVariants } from "@repo/db/indexer/schema";
import { cosmoObjekt } from "@repo/db/schema";
import { and, asc, eq, inArray, isNotNull, sql } from "drizzle-orm";

import { unique } from "../lib/array";
import { log } from "../lib/log";
import { redis } from "../lib/redis";
import { readSpan, settledUntil, SPAN_MS } from "../lib/reprint-db";
import {
  decideReprints,
  planWrites,
  REPRINT_VARIANT,
  REPRINTS_FROM,
  type Stored,
} from "../lib/reprint-rule";

const CURSOR_KEY = "worker:reprints:cursor";
const RUN_BUDGET_MS = 2 * MINUTE_MS;
const DUE_LIMIT = 5000;

const reprintsLog = log("reprints");

type Row = Stored & { tokenId: string };

/**
 * Marks reprints in `objekt_variant`, one pass over the mints since the sale opened. Losing the
 * cursor only starts the pass again, which writes the same rows.
 */
export async function markReprints() {
  const startedAt = Date.now();
  const until = await settledUntil();
  if (until === null) return;

  const tally = { marked: 0, unmarked: 0, disagreed: 0 };
  await takeCosmoAnswers(tally);

  const first = await readCursor();
  let from = first;
  while (from < until && Date.now() - startedAt < RUN_BUDGET_MS) {
    const to = Math.min(from + SPAN_MS, until);
    await decideSpan(from, to, tally);
    await redis.set(CURSOR_KEY, String(to));
    from = to;
  }

  if (tally.marked + tally.unmarked + tally.disagreed > 0 || until - from > SPAN_MS) {
    reprintsLog.info(
      `${tally.marked} marked, ${tally.unmarked} unmarked, ${tally.disagreed} disagreements with Cosmo; read ${iso(first)} to ${iso(from)}${from < until ? `, ${Math.round((until - from) / MINUTE_MS)} min to go` : ""}; took ${Date.now() - startedAt} ms`,
    );
  }
}

const iso = (ms: number) => new Date(ms).toISOString();

async function readCursor() {
  const stored = Number(await redis.get(CURSOR_KEY));
  return Number.isFinite(stored) ? Math.max(stored, REPRINTS_FROM) : REPRINTS_FROM;
}

type Tally = { marked: number; unmarked: number; disagreed: number };

async function decideSpan(from: number, to: number, tally: Tally) {
  const facts = await readSpan(from, to);
  if (facts.mints.length === 0) return;
  const tokenIds = facts.mints.map((mint) => mint.tokenId);
  const used = [...facts.spins, ...facts.locks].map((objekt) => objekt.tokenId);
  const [stored, cosmo] = await Promise.all([
    readStored(unique([...tokenIds, ...used])),
    readCosmoAnswers(tokenIds),
  ]);
  const known = new Set(
    [...stored].filter(([, row]) => row.variant === "reprint").map(([tokenId]) => tokenId),
  );
  const decisions = decideReprints({ ...facts, known, cosmo }, from, to);
  const { upserts, deletes, disagreed } = planWrites(decisions, stored);
  await upsertRows(upserts);
  if (deletes.length > 0) {
    await indexer.delete(objektVariants).where(inArray(objektVariants.tokenId, deletes));
  }
  count(tally, upserts, stored);
  tally.unmarked += deletes.filter((tokenId) => known.has(tokenId)).length;
  tally.disagreed += disagreed;
}

function count(tally: Tally, upserts: Row[], stored: ReadonlyMap<string, Stored>) {
  for (const row of upserts) {
    const was = stored.get(row.tokenId)?.variant === "reprint";
    if (row.variant === "reprint" && !was) tally.marked++;
    if (row.variant === "original" && was) tally.unmarked++;
  }
}

async function readStored(tokenIds: string[]) {
  const rows = await indexer
    .select({
      tokenId: objektVariants.tokenId,
      variant: objektVariants.variant,
      source: objektVariants.source,
    })
    .from(objektVariants)
    .where(sql`${objektVariants.tokenId} = ANY(${sql.param(tokenIds)}::varchar[])`);
  return new Map<string, Stored>(rows.map(({ tokenId, ...row }) => [tokenId, row]));
}

async function readCosmoAnswers(tokenIds: string[]) {
  const rows = await db
    .select({ tokenId: cosmoObjekt.tokenId, variant: cosmoObjekt.variant })
    .from(cosmoObjekt)
    .where(
      and(
        sql`${cosmoObjekt.tokenId} = ANY(${sql.param(tokenIds)}::varchar[])`,
        isNotNull(cosmoObjekt.variant),
      ),
    );
  return new Map(rows.map((row) => [row.tokenId, row.variant === REPRINT_VARIANT]));
}

async function upsertRows(rows: Row[]) {
  if (rows.length === 0) return;
  await indexer.execute(sql`
    INSERT INTO objekt_variant (token_id, variant, source)
    SELECT * FROM unnest(
      ${sql.param(rows.map((row) => row.tokenId))}::varchar[],
      ${sql.param(rows.map((row) => row.variant))}::text[],
      ${sql.param(rows.map((row) => row.source))}::text[]
    )
    ON CONFLICT (token_id) DO UPDATE
      SET variant = excluded.variant, source = excluded.source, decided_at = now()
  `);
}

/**
 * Takes in what Cosmo said since the last run about objekts the pass may have gone by. Where that
 * changes a mark, the pass goes back to the objekt's mint, so ones spun or gridded from it follow.
 */
async function takeCosmoAnswers(tally: Tally) {
  const due = await db
    .select({ tokenId: cosmoObjekt.tokenId, variant: cosmoObjekt.variant })
    .from(cosmoObjekt)
    .where(eq(cosmoObjekt.variantDue, true))
    .orderBy(asc(cosmoObjekt.tokenId))
    .limit(DUE_LIMIT);
  if (due.length === 0) return;

  const stored = await readStored(due.map((row) => row.tokenId));
  const upserts: Row[] = [];
  for (const { tokenId, variant } of due) {
    const row = stored.get(tokenId);
    if (variant === REPRINT_VARIANT) {
      if (row?.variant !== "reprint" || row.source !== "cosmo")
        upserts.push({ tokenId, variant: "reprint", source: "cosmo" });
    } else if (row?.variant === "reprint") {
      upserts.push({ tokenId, variant: "original", source: "cosmo" });
    }
  }
  const changed = upserts.filter((row) => stored.get(row.tokenId)?.variant !== row.variant);
  if (changed.length > 0) {
    const [oldest] = await indexer
      .select({
        at: sql<number | null>`extract(epoch FROM min(${objekts.mintedAt})) * 1000`.mapWith(Number),
      })
      .from(objekts)
      .where(
        inArray(
          objekts.id,
          changed.map((row) => row.tokenId),
        ),
      );
    // before the rows: a run cut short here finds them due again, and would see no change to go back for
    const cursor = await readCursor();
    if (oldest?.at && oldest.at < cursor) {
      await redis.set(CURSOR_KEY, String(Math.max(oldest.at, REPRINTS_FROM)));
    }
  }
  await upsertRows(upserts);
  count(tally, upserts, stored);
  await db.execute(sql`
    UPDATE cosmo_objekt co SET variant_due = false
    FROM unnest(
      ${sql.param(due.map((row) => row.tokenId))}::varchar[],
      ${sql.param(due.map((row) => row.variant))}::varchar[]
    ) AS d(token_id, variant)
    -- a newer answer than the one read here stays due
    WHERE co.token_id = d.token_id AND co.variant = d.variant
  `);
}
