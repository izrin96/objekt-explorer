/**
 *   DRY_RUN=1 bun run --env-file=../../.env src/job/verify-batch-boundaries.ts
 *   DRY_RUN=1 PROBES=recent bun run --env-file=../../.env src/job/verify-batch-boundaries.ts
 *   RECENT=1 DRY_RUN=1 bun run --env-file=../../.env src/job/verify-batch-boundaries.ts
 * Confirmed serials count only with `anchors` in this process's COSMO_OBJEKT_WRITES.
 */
import { fetchMetadataV3, normalizeV3 } from "@repo/cosmo/server/metadata";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { chunk, slugifyObjekt } from "@repo/lib";
import { and, asc, eq, gt, inArray, isNotNull, ne, or, sql } from "drizzle-orm";
import { FetchError } from "ofetch";

import { loadConfirmedSerials, reportMerges } from "@/job/confirmed-serials";
import { fitRanges, rewriteSerials, storeRanges } from "@/job/serial-batches";
import { discoverBatches } from "@/job/serial-discovery";
import {
  dropSpanMemo,
  fittedMemberRun,
  isGridDrop,
  type MemberKey,
  tokenIdRange,
} from "@/job/serial-grids";
import type { ConfirmedSerial } from "@/lib/cosmo-anchors";
import { driftCandidates, onlyTriedTokens } from "@/lib/drift-candidates";
import { insideDrop } from "@/lib/drop-grid";
import { heartbeat, log, type Logger } from "@/lib/log";
import { type MergeTally, mergeTally, withConfirmed } from "@/lib/merge-tally";
import { preAssignedCollections as excludeCollections } from "@/lib/serial-constants";
import { discoveryBoundaries, V1_CUTOFF_MS } from "@/lib/serial-math";
import {
  atRiskBatches,
  batchEdges,
  edgeTokens,
  isRecent,
  judgeEdges,
  PROBE_SCOPES,
  type ProbeScope,
} from "@/lib/verify-plan";

const CONCURRENCY = 5;
const verifyLog = log("verify-batches");

type Batch = { start: number; end: number };
type Probe = "ours" | "foreign" | "unminted";
const FOREIGN = "";

async function probe(tokenId: number, targetSlug: string): Promise<Probe> {
  if (tokenId < 1) return "foreign";
  try {
    const raw = await fetchMetadataV3(String(tokenId));
    const metadata = normalizeV3(raw, String(tokenId));
    return slugifyObjekt(metadata.objekt.collectionId) === targetSlug ? "ours" : "foreign";
  } catch (error) {
    if (error instanceof FetchError && error.status === 404) return "unminted";
    throw error;
  }
}

function loadTargets(ids?: string[]) {
  return indexer
    .select({
      id: collections.id,
      slug: collections.slug,
      cid: collections.collectionId,
      season: collections.season,
      collectionNo: collections.collectionNo,
      artist: collections.artist,
      member: collections.member,
      onOffline: collections.onOffline,
      batches: collections.serialBatches,
      anchors: collections.serialAnchors,
    })
    .from(collections)
    .where(
      and(
        or(eq(collections.onOffline, "offline"), inArray(collections.slug, excludeCollections)),
        ids ? inArray(collections.id, ids) : undefined,
        isNotNull(collections.serialBatches),
        sql`exists (
          select 1 from jsonb_array_elements(${collections.serialBatches}) b
          where not exists (
            select 1 from ${objekts} o
            where o.collection_id = ${collections.id} and o.serial > 0
              and o.minted_at < ${new Date(V1_CUTOFF_MS).toISOString()}
              and o.id::bigint between (b->>'start')::bigint and (b->>'end')::bigint))`,
      ),
    );
}

type CheckTarget = Awaited<ReturnType<typeof loadTargets>>[number];

function gridSpans() {
  const dropSpanOf = dropSpanMemo();
  const runSpans = new Map<string, Promise<{ start: number; end: number } | null>>();
  const runSpanOf = (key: MemberKey, collectionId: string) => {
    let span = runSpans.get(collectionId);
    if (!span) {
      span = fittedMemberRun(key, collectionId, undefined, dropSpanOf).then((run) => {
        const value = run ? { start: run.region.start, end: run.grid.end } : null;
        for (const m of run?.members ?? []) runSpans.set(m.id, Promise.resolve(value));
        return value;
      });
      runSpans.set(collectionId, span);
    }
    return span;
  };
  return { dropSpanOf, runSpanOf };
}

type CheckContext = {
  scope: ProbeScope;
  dryRun: boolean;
  spans: ReturnType<typeof gridSpans>;
  logger: Logger;
  confirmed: Map<string, ConfirmedSerial[]>;
  tally: MergeTally;
};

type CheckResult = {
  outcome: "clean" | "drift" | "fixed" | "unchanged" | "failed";
  drifted: boolean;
  gridSkipped: boolean;
  probes: number;
};

async function checkCollection(t: CheckTarget, ctx: CheckContext): Promise<CheckResult> {
  const result: CheckResult = { outcome: "clean", drifted: false, gridSkipped: false, probes: 0 };
  const { scope, dryRun, logger, spans, tally } = ctx;
  const batches = t.batches ?? [];
  if (batches.length === 0) return result;

  const rows = await indexer
    .select({ id: objekts.id, serial: objekts.serial, mintedAt: objekts.mintedAt })
    .from(objekts)
    .where(eq(objekts.collectionId, t.id))
    .orderBy(asc(objekts.id));

  if (rows.length === 0) return result;

  const manual = t.anchors ?? [];
  const confirmed = ctx.confirmed.get(t.slug);
  const stored = withConfirmed(manual, confirmed, rows, batches);
  tally.record(t.id, stored);
  const anchors = stored.anchors;
  const atRisk = atRiskBatches(batches, anchors, rows);
  if (atRisk.length === 0) return result;

  const fittedSpans = isGridDrop(t)
    ? [await spans.dropSpanOf(t), await spans.runSpanOf(t, t.id)].filter((s) => s !== null)
    : [];
  const toProbe = atRisk.filter((b) => !fittedSpans.some((span) => insideDrop(b, span)));
  if (toProbe.length < atRisk.length) {
    result.gridSkipped = true;
    logger.debug(`${t.slug}: ${atRisk.length - toProbe.length} grid batch(es), not probed`);
  }

  const targetSlug = slugifyObjekt(t.cid);
  const tokenIds = rows.map((o) => parseInt(o.id));

  const frontier = batches[batches.length - 1]!;

  const reasons: string[] = [];

  const [foreignInside] = await indexer
    .select({ id: objekts.id })
    .from(objekts)
    .where(
      and(or(...atRisk.map((b) => tokenIdRange(b.start, b.end))), ne(objekts.collectionId, t.id)),
    )
    .limit(1);
  if (foreignInside) reasons.push(`foreign token ${foreignInside.id} inside a stored range`);

  const edges = batchEdges(toProbe, frontier, tokenIds);

  const owners = new Map<number, string>();
  await chunk(edgeTokens(edges), 1000, async (ids) => {
    const found = await indexer
      .select({ id: objekts.id, collectionId: objekts.collectionId })
      .from(objekts)
      .where(inArray(objekts.id, ids.map(String)));
    for (const o of found) if (o.collectionId) owners.set(parseInt(o.id), o.collectionId);
  });

  let judged = judgeEdges(edges, owners, t.id);
  const newestMint = rows.reduce((max, o) => Math.max(max, Date.parse(o.mintedAt)), 0);
  const probing = scope === "all" || (scope === "recent" && isRecent(newestMint, Date.now()));

  if (probing && judged.unknown.length > 0) {
    try {
      await chunk(judged.unknown, 6, async (ids) => {
        const results = await Promise.all(ids.map((tid) => probe(tid, targetSlug)));
        result.probes += ids.length;
        ids.forEach((tid, i) => {
          if (results[i] === "ours") owners.set(tid, t.id);
          else if (results[i] === "foreign") owners.set(tid, FOREIGN);
        });
      });
    } catch {
      logger.debug(`${t.slug}: Cosmo API error, skipping`);
      return { ...result, outcome: "failed" };
    }
    judged = judgeEdges(edges, owners, t.id);
  }

  reasons.push(...judged.reasons);
  const knownForeign = judged.foreign;

  if (reasons.length === 0) return result;

  result.drifted = true;
  result.outcome = "drift";
  logger.warn(`${t.slug}: drift — ${reasons.join("; ")}`);

  if (dryRun) return result;

  let fresh: Batch[];
  try {
    fresh = await discoverBatches(t.cid, tokenIds);
  } catch {
    logger.debug(`${t.slug}: Cosmo API error during rediscovery, skipping`);
    return { ...result, outcome: "failed" };
  }
  const fitAnchors = withConfirmed(manual, confirmed, rows, fresh).anchors;
  const next = await fitRanges(t.id, t.season, fresh, rows, fitAnchors, {
    knownForeign: [...knownForeign, ...discoveryBoundaries(fresh)],
    dropSpanOf: spans.dropSpanOf,
  });
  if (next.batches.length === 0) return result;

  if (!(await storeRanges(t.id, batches, next))) {
    result.outcome = "unchanged";
    logger.debug(`${t.slug}: rediscovery gave back the stored batches, nothing written`);
    return result;
  }

  const merge = withConfirmed(manual, confirmed, rows, next.batches);
  tally.record(t.id, merge);
  const updated = await rewriteSerials(rows, next.batches, merge.anchors, logger, t.slug);
  result.outcome = "fixed";
  logger.info(`${t.slug}: fixed — ${next.batches.length} batches, ${updated} serials updated`);
  return result;
}

export async function verifyBatchBoundaries(scope: ProbeScope, dryRun = false) {
  const targets = await loadTargets();

  verifyLog.debug(
    `${dryRun ? "DRY RUN — " : ""}checking ${targets.length} offline collections with stored batches, probes: ${scope}`,
  );

  let drifted = 0;
  let fixed = 0;
  let unchanged = 0;
  let gridSkipped = 0;
  let probes = 0;
  const failed: string[] = [];

  const spans = gridSpans();
  const confirmed = await loadConfirmedSerials(targets.map((t) => t.slug));
  const tally = mergeTally();

  await chunk(targets, CONCURRENCY, async (group) => {
    const results = await Promise.all(
      group.map((t) =>
        checkCollection(t, { scope, dryRun, spans, logger: verifyLog, confirmed, tally }),
      ),
    );
    for (const [i, r] of results.entries()) {
      if (r.drifted) drifted++;
      if (r.gridSkipped) gridSkipped++;
      probes += r.probes;
      if (r.outcome === "fixed") fixed++;
      if (r.outcome === "unchanged") unchanged++;
      if (r.outcome === "failed") failed.push(group[i]!.slug);
    }
  });

  const done = failed.length > 0 ? verifyLog.warn : drifted > 0 ? verifyLog.info : verifyLog.debug;
  done(
    `Done (probes: ${scope}, ${probes} Cosmo calls). ${drifted} drifted, ${dryRun ? "would fix" : "fixed"} ${fixed}` +
      (unchanged ? `, ${unchanged} unchanged after rediscovery` : "") +
      (gridSkipped ? `, ${gridSkipped} grid-fitted not probed` : "") +
      "." +
      (failed.length ? ` Failed (API): ${failed.length} — ${failed.join(", ")}` : ""),
  );
  reportMerges(tally);
}

const RECENT_WINDOW_MS = 24 * 60 * 60 * 1000;
const stuck = new Map<string, { tried: Set<number>; until: number }>();
const recentBeat = heartbeat(verifyLog);

export async function verifyRecentDrift(dryRun = false) {
  const started = Date.now();
  const since = new Date(started - RECENT_WINDOW_MS).toISOString();
  const [minted, stored] = await Promise.all([
    indexer
      .select({ id: objekts.id, collectionId: objekts.collectionId })
      .from(objekts)
      .where(gt(objekts.mintedAt, since)),
    indexer
      .select({ id: collections.id, batches: collections.serialBatches })
      .from(collections)
      .where(isNotNull(collections.serialBatches)),
  ]);
  const candidates = driftCandidates(
    minted.map((o) => ({ id: parseInt(o.id), collectionId: o.collectionId })),
    stored.flatMap((c) =>
      (c.batches ?? []).map((b) => ({ collectionId: c.id, start: b.start, end: b.end })),
    ),
  );
  for (const [id, entry] of stuck) if (entry.until <= started) stuck.delete(id);
  const ids = [...candidates].flatMap(([id, tokens]) => {
    const entry = stuck.get(id);
    return entry && onlyTriedTokens(tokens, entry.tried) ? [] : [id];
  });
  recentBeat.count("runs");
  recentBeat.count("candidates", candidates.size);
  recentBeat.count("skipped as unfixable", candidates.size - ids.length);
  verifyLog.debug(
    `${dryRun ? "DRY RUN — " : ""}recent pass: ${minted.length} mints, ${candidates.size} candidate(s), ${candidates.size - ids.length} skipped as unfixable`,
  );

  const spans = gridSpans();
  const fixed: string[] = [];
  const failed: string[] = [];
  const targets = ids.length > 0 ? await loadTargets(ids) : [];
  const confirmed = await loadConfirmedSerials(targets.map((t) => t.slug));
  const tally = mergeTally();
  for (const target of targets) {
    let outcome: Awaited<ReturnType<typeof checkCollection>>["outcome"];
    try {
      ({ outcome } = await checkCollection(target, {
        scope: "none",
        dryRun,
        spans,
        logger: verifyLog,
        confirmed,
        tally,
      }));
    } catch (error) {
      verifyLog.debug(`${target.slug}: check failed: ${String(error)}`);
      outcome = "failed";
    }
    if (outcome === "fixed") fixed.push(target.slug);
    if (outcome === "failed") failed.push(target.slug);
    if (!dryRun && (outcome === "unchanged" || outcome === "drift")) {
      const entry = stuck.get(target.id);
      stuck.set(target.id, {
        tried: new Set([...(entry?.tried ?? []), ...candidates.get(target.id)!]),
        until: started + RECENT_WINDOW_MS,
      });
    }
  }
  recentBeat.count("fixed", fixed.length);
  recentBeat.count("failed", failed.length);
  recentBeat.flush();

  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (fixed.length > 0) {
    verifyLog.info(`recent pass: fixed ${fixed.length} in ${seconds}s — ${fixed.join(", ")}`);
  }
  if (failed.length > 0) {
    verifyLog.warn(
      `recent pass: ${failed.length} drifted collection(s) not fixed — ${failed.join(", ")}`,
    );
  }
  reportMerges(tally);
  verifyLog.debug(`recent pass done in ${seconds}s`);
}

if (import.meta.main) {
  if (process.env.RECENT === "1") {
    await verifyRecentDrift(process.env.DRY_RUN === "1");
    process.exit(0);
  }
  const env = process.env.PROBES;
  if (env !== undefined && !PROBE_SCOPES.includes(env as ProbeScope)) {
    throw new Error(`PROBES must be one of ${PROBE_SCOPES.join(", ")}`);
  }
  const scope = (env as ProbeScope | undefined) ?? "none";
  await verifyBatchBoundaries(scope, process.env.DRY_RUN === "1");
  process.exit(0);
}
