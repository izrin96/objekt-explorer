import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { chunk } from "@repo/lib";
import { OPEN_DROP_DAYS, preBlockSeasons } from "@repo/lib/serial";
import { and, eq, gte, notInArray, inArray, like, or, lte, sql } from "drizzle-orm";

import { type ConfirmedSerial, splitStored } from "@/lib/cosmo-anchors";
import { openDropStep } from "@/lib/drop-grid";
import { errorCode } from "@/lib/error-code";
import { heartbeat, log, type Logger } from "@/lib/log";
import {
  type MergeTally,
  mergeTally,
  tallyDetails,
  tallyWarning,
  withConfirmed,
} from "@/lib/merge-tally";
import { onlineAnchors } from "@/lib/online-anchors";
import {
  preAssignedCollections as excludeCollections,
  MINT_DELAY_MS,
} from "@/lib/serial-constants";
import {
  computeOfflineSerialUpdates,
  computeOnlineSerials,
  planRediscovery,
  shiftedSerials,
  V1_CUTOFF_MS,
} from "@/lib/serial-math";
import { showLookupZeros } from "@/lib/token-lookup";

import {
  applyConfirmedSerials,
  applyDue,
  judgeUnjudged,
  loadConfirmedSerials,
  loadOnlineConfirmedSerials,
  onlineAnchorsOn,
  offlineBeat,
  offlineLog,
  reportClosedGap,
  reportMerges,
} from "./confirmed-serials";
import {
  applyGridWrites,
  fitRanges,
  type IndexerTransaction,
  closeGapsThenMerge,
  mergeConfirmed,
  planGridWrites,
  rewriteSerials,
  storeRanges,
  type SerialRow,
  writeSerialUpdates,
} from "./serial-batches";
import { discoverBatches, findBoundaryTokenId } from "./serial-discovery";
import { type DropKey, fitDrop } from "./serial-grids";

const COLLECTION_CONCURRENCY = 5;

const onlineLog = log("serial-online");
const onlineBeat = heartbeat(onlineLog);

function logWritten(logger: Logger, counts: number[]) {
  const written = counts.filter((count) => count > 0);
  if (written.length === 0) return;
  logger.info(
    `Updated ${written.reduce((a, b) => a + b, 0)} objekts in ${written.length} collections`,
  );
}

export async function populateSerial() {
  const tally = mergeTally();
  const collectionDiscover = await indexer
    .selectDistinctOn([collections.id], { id: collections.id, slug: collections.slug })
    .from(collections)
    .innerJoin(objekts, eq(objekts.collectionId, collections.id))
    .where(
      and(
        eq(objekts.serial, 0),
        gte(objekts.mintedAt, new Date(V1_CUTOFF_MS).toISOString()),
        lte(objekts.mintedAt, new Date(Date.now() - MINT_DELAY_MS).toISOString()),
        eq(collections.onOffline, "online"),
        notInArray(collections.slug, excludeCollections),
      ),
    );

  onlineBeat.count("runs");
  showLookupZeros(onlineBeat);
  onlineBeat.count("collections checked", collectionDiscover.length);
  const updated: number[] = [];
  await chunk(collectionDiscover, COLLECTION_CONCURRENCY, async (batch) => {
    const results = await Promise.all(batch.map((c) => processCollection(c, tally)));
    updated.push(...results.map((r) => r.written));
  });
  logWritten(onlineLog, updated);
  try {
    await applyOnlineConfirmedSerials(tally);
  } catch (error) {
    onlineLog.warn(`confirmed serials not applied: ${errorCode(error)}`);
  }
  reportOnlineMerges(tally);
  onlineBeat.flush();
}

function reportOnlineMerges(tally: MergeTally) {
  const line = tallyWarning(tally);
  if (!line) return;
  onlineLog.warn(line);
  for (const detail of tallyDetails(tally)) onlineLog.debug(detail);
}

async function applyOnlineConfirmedSerials(tally: MergeTally) {
  if (!onlineAnchorsOn()) return;
  await applyDue(
    "online",
    async (slug, rows) => {
      const eligible = new Map(rows.map((r) => [r.tokenId, r.serialEligible] as const));
      await judgeUnjudged(slug, rows, eligible);
      const settled = new Set<string>();
      for (const [tokenId, value] of eligible) if (value === false) settled.add(tokenId);

      const [collection] = await indexer
        .select({ id: collections.id, onOffline: collections.onOffline })
        .from(collections)
        .where(eq(collections.slug, slug))
        .limit(1);
      if (!collection || collection.onOffline !== "online") return { written: null, settled };

      const result = await processCollection({ id: collection.id, slug }, tally);
      for (const [tokenId, value] of eligible) {
        if (value === true && result.anchored.has(tokenId)) settled.add(tokenId);
      }
      return { written: result.written, settled };
    },
    { log: onlineLog, beat: onlineBeat },
  );
}

export type SerialPlan = {
  rows: SerialRow[];
  updates: { id: string; newSerial: number }[];
  uncovered: number;
  rediscovery: "none" | "from the last range" | "full";
  ranges: number;
  gapClosed?: string;
};

// `renumber-serials.ts` runs the jobs' own steps through these: `force` drops the offline gate on
// an objekt at serial 0, `dryRun` stops before every write, `storedRanges` skips rediscovery.
export type SerialRunOptions = {
  force?: boolean;
  dryRun?: boolean;
  storedRanges?: boolean;
  onPlan?: (plan: SerialPlan) => void;
};

export async function processCollection(
  { id: collectionId, slug }: { id: string; slug: string },
  tally: MergeTally,
  options: SerialRunOptions = {},
): Promise<{ written: number; anchored: Set<string> }> {
  const none = { written: 0, anchored: new Set<string>() };
  const allObjekts = await indexer
    .select({ id: objekts.id, serial: objekts.serial, mintedAt: objekts.mintedAt })
    .from(objekts)
    .where(
      and(
        eq(objekts.collectionId, collectionId),
        lte(objekts.mintedAt, new Date(Date.now() - MINT_DELAY_MS).toISOString()),
      ),
    );

  if (allObjekts.length === 0) return none;

  const sorted = allObjekts.toSorted((a, b) => parseInt(a.id) - parseInt(b.id));

  const isNew = sorted.every((a) => a.serial === 0);

  const [collection] = await indexer
    .select({ collectionId: collections.collectionId, serialAnchors: collections.serialAnchors })
    .from(collections)
    .where(eq(collections.id, collectionId))
    .limit(1);

  if (!collection) return none;

  if (isNew) {
    const firstTokenId = parseInt(sorted[0]!.id);
    const baseTokenId = await findBoundaryTokenId(
      collection.collectionId,
      firstTokenId,
      -1,
      onlineBeat,
    );

    if (baseTokenId !== firstTokenId) {
      onlineBeat.count("pre-assigned skipped");
      onlineLog.debug(`${collectionId}: pre-assigned, skipping`);
      return none;
    }
  }

  const headSkip = !isNew && sorted[0]!.serial === 0;
  const merge = onlineAnchors(
    await loadOnlineConfirmedSerials(slug),
    sorted,
    headSkip,
    splitStored(collection.serialAnchors ?? []).anchors,
  );
  tally.record(collectionId, merge);
  const anchored = new Set(merge.anchors.map((a) => a.tokenId));
  const { updates } = computeOnlineSerials(sorted, V1_CUTOFF_MS, headSkip, merge.anchors);
  options.onPlan?.({ rows: sorted, updates, uncovered: 0, rediscovery: "none", ranges: 0 });

  if (updates.length === 0 || options.dryRun) return { written: 0, anchored };

  if (merge.anchors.length > 0) {
    const shift = shiftedSerials(sorted, updates);
    if (shift) {
      onlineLog.warn(`${slug}: ${shift.count} shown serial(s) moved by ${shift.min}..${shift.max}`);
    }
  }
  await writeSerialUpdates(updates);
  onlineBeat.count("objekts updated", updates.length);
  onlineLog.debug(`${collectionId}: updated ${updates.length} objekts`);
  return { written: updates.length, anchored };
}

export async function populateSerialOffline() {
  const tally = mergeTally();
  try {
    await settleOpenDrops(tally);
  } catch (error) {
    offlineLog.warn(`open drops not settled this run: ${String(error)}`);
  }

  const affectedCollections = await indexer
    .selectDistinctOn([collections.id], { id: collections.id, slug: collections.slug })
    .from(collections)
    .innerJoin(objekts, eq(objekts.collectionId, collections.id))
    .where(
      and(
        eq(objekts.serial, 0),
        or(eq(collections.onOffline, "offline"), inArray(collections.slug, excludeCollections)),
      ),
    );

  offlineBeat.count("runs");
  showLookupZeros(offlineBeat);
  offlineBeat.count("collections checked", affectedCollections.length);
  const confirmed = await loadConfirmedSerials(affectedCollections.map((c) => c.slug));
  const outcomes: OfflineOutcome[] = [];
  await chunk(affectedCollections, COLLECTION_CONCURRENCY, async (batch) => {
    outcomes.push(
      ...(await Promise.all(
        batch.map(async ({ id, slug }): Promise<OfflineOutcome> => {
          try {
            return await processCollectionOffline(id, confirmed.get(slug), tally);
          } catch (error) {
            offlineLog.debug(`${slug}: numbering failed: ${errorCode(error)}`);
            return "failed";
          }
        }),
      )),
    );
  });
  logWritten(
    offlineLog,
    outcomes.filter((outcome) => typeof outcome === "number"),
  );
  const apiErrors = outcomes.filter((outcome) => outcome === "api error").length;
  if (apiErrors > 0) {
    offlineLog.warn(`Cosmo API failed for ${apiErrors} collections; they retry next run`);
  }
  const failed = outcomes.filter((outcome) => outcome === "failed").length;
  if (failed > 0) offlineLog.warn(`${failed} collection(s) failed; they retry next run`);
  try {
    await applyConfirmedSerials(tally);
  } catch (error) {
    offlineLog.warn(`confirmed serials not applied this run: ${errorCode(error)}`);
  }
  reportMerges(tally);
  offlineBeat.flush();
}

async function settleOpenDrops(tally: MergeTally) {
  const since = new Date(Date.now() - OPEN_DROP_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const open = await indexer
    .select({
      season: collections.season,
      collectionNo: collections.collectionNo,
      artist: collections.artist,
    })
    .from(collections)
    .where(
      and(
        eq(collections.onOffline, "offline"),
        like(collections.collectionNo, "%A"),
        notInArray(collections.season, preBlockSeasons),
        // only drops with a collection inside the window, through the created_at index;
        // HAVING still checks every collection of those drops
        sql`(${collections.season}, ${collections.collectionNo}, ${collections.artist}) in (
          select season, collection_no, artist from ${collections} where created_at > ${since})`,
      ),
    )
    .groupBy(collections.season, collections.collectionNo, collections.artist)
    .having(
      and(
        sql`min(${collections.createdAt}) > ${since}`,
        sql`bool_or(${collections.gridFittedAt} is null)`,
      ),
    );

  let failed = 0;
  const settled: string[] = [];
  for (const key of open) {
    const name = `${key.season} ${key.collectionNo} ${key.artist}`;
    try {
      const updates = await settleDrop(name, key, tally);
      if (updates !== null) settled.push(`${name} (${updates} serials)`);
    } catch (error) {
      failed++;
      offlineLog.debug(`${name}: settle failed: ${String(error)}`);
    }
  }
  if (settled.length > 0) {
    offlineBeat.count("drops settled", settled.length);
    offlineLog.info(`settled ${settled.length} open drop(s): ${settled.join("; ")}`);
  }
  if (failed > 0) offlineLog.warn(`${failed} open drop(s) failed to settle; they retry next run`);
}

async function settleDrop(name: string, key: DropKey, tally: MergeTally) {
  const { drop, grid, partial } = await fitDrop(key);
  const step = openDropStep({
    fitted: grid !== null,
    partial,
    pinned: drop?.pinned ?? false,
    complete: drop?.complete ?? false,
  });
  if (!drop || !grid || step.action === "none") {
    const why = step.action === "none" ? step.why : "no fit";
    offlineLog.debug(`${name}: open drop not settled (${why})`);
    return null;
  }
  const plans = await planGridWrites(drop.members, drop.region.start, grid, {
    mintedBefore: new Date(Date.now() - MINT_DELAY_MS).toISOString(),
    confirmed: await loadConfirmedSerials(drop.members.map((m) => m.slug)),
  });
  if (partial && !plans.some((p) => p.rangesChange || p.updates.length > 0)) {
    offlineLog.debug(`${name}: partial fit already written`);
    return null;
  }
  for (const p of plans) tally.record(p.member.id, p.merge);
  await applyGridWrites(
    plans,
    step.action === "write and mark" ? drop.members.map((m) => m.id) : [],
  );
  for (const p of plans) {
    if (p.updates.length > 0) tally.wrote(p.member.id);
    const shift = shiftedSerials(p.own, p.updates);
    if (shift) {
      offlineLog.warn(
        `${p.member.slug}: ${shift.count} shown serial(s) moved by ${shift.min}..${shift.max}`,
      );
    }
  }
  return plans.reduce((n, p) => n + p.updates.length, 0);
}

type OfflineOutcome = number | "skipped" | "api error" | "failed";

export async function processCollectionOffline(
  collectionId: string,
  confirmed: ConfirmedSerial[] | undefined,
  tally: MergeTally,
  options: SerialRunOptions = {},
): Promise<OfflineOutcome> {
  const allObjekts = await indexer
    .select({ id: objekts.id, serial: objekts.serial, mintedAt: objekts.mintedAt })
    .from(objekts)
    .where(
      and(
        eq(objekts.collectionId, collectionId),
        lte(objekts.mintedAt, new Date(Date.now() - MINT_DELAY_MS).toISOString()),
      ),
    );

  const zeroObjekts = allObjekts.filter((o) => o.serial === 0);

  if (zeroObjekts.length === 0 && !options.force) return "skipped";

  const [collection] = await indexer
    .select({
      collectionId: collections.collectionId,
      slug: collections.slug,
      season: collections.season,
      serialBatches: collections.serialBatches,
      serialAnchors: collections.serialAnchors,
    })
    .from(collections)
    .where(eq(collections.id, collectionId))
    .limit(1);

  if (!collection) {
    offlineLog.debug(`${collectionId}: not found`);
    return "skipped";
  }

  const presentTokenIds = allObjekts.map((o) => parseInt(o.id));

  const manual = collection.serialAnchors ?? [];
  const stored = collection.serialBatches ?? [];
  let batches = stored;

  const needed = planRediscovery(batches, presentTokenIds);
  const uncovered = needed
    ? presentTokenIds.filter((id) => !batches.some((b) => id >= b.start && id <= b.end)).length
    : 0;
  const rediscovery = options.storedRanges ? null : needed;

  if (rediscovery) {
    try {
      if (rediscovery.resumeFrom !== undefined) {
        const rediscovered = await discoverBatches(
          collection.collectionId,
          presentTokenIds,
          offlineBeat,
          rediscovery.resumeFrom,
        );
        batches = [...batches.slice(0, -1), ...rediscovered];
      } else {
        batches = await discoverBatches(collection.collectionId, presentTokenIds, offlineBeat);
      }
    } catch {
      offlineLog.debug(`${collectionId}: Cosmo API error, skipping`);
      return "api error";
    }

    const next = await fitRanges(
      collectionId,
      collection.season,
      batches,
      allObjekts,
      withConfirmed(manual, confirmed, allObjekts, batches).anchors,
    );
    batches = next.batches;

    if (batches.length === 0) {
      offlineBeat.count("no batches discovered");
      offlineLog.debug(`${collectionId}: no batches discovered`);
      return "skipped";
    }

    if (!options.dryRun) await storeRanges(collectionId, stored, next);
  }

  const plan = rediscovery
    ? {
        batches,
        merge: await mergeConfirmed(collectionId, manual, confirmed, allObjekts, batches),
        closed: null,
      }
    : await closeGapsThenMerge(
        { id: collectionId, season: collection.season },
        stored,
        allObjekts,
        manual,
        confirmed,
      );
  const { merge, closed } = plan;
  batches = plan.batches;
  tally.record(collectionId, merge);
  if (options.onPlan) {
    options.onPlan({
      rows: allObjekts,
      updates: computeOfflineSerialUpdates(allObjekts, batches, merge),
      uncovered,
      rediscovery: !needed
        ? "none"
        : needed.resumeFrom === undefined
          ? "full"
          : "from the last range",
      ranges: batches.length,
      gapClosed: closed?.change,
    });
  }
  if (options.dryRun) return "skipped";
  const rewrite = (tx?: IndexerTransaction) =>
    rewriteSerials(allObjekts, batches, merge, offlineLog, collectionId, tx);
  const updated = closed
    ? await indexer.transaction(async (tx) => {
        await storeRanges(collectionId, stored, closed, tx);
        return rewrite(tx);
      })
    : await rewrite();
  if (closed) reportClosedGap(collection.slug, closed.change);
  if (updated === 0) return "skipped";

  tally.wrote(collectionId);
  offlineBeat.count("objekts updated", updated);
  offlineLog.debug(`${collectionId}: updated ${updated} objekts`);
  return updated;
}
