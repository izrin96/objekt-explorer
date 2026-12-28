import { SNAPSHOT_CRON } from "@repo/api/schemas/price-history";
import { cron, type CronJob } from "bun";

import { flushErrorTracking } from "./instrument";
import { relayActivity } from "./job/activity-relay";
import { applyAddressMap } from "./job/address-map";
import { checkSerials } from "./job/check-serials";
import { replayPendingTransfers } from "./job/collection";
import { syncCollectionMedia } from "./job/collection-media";
import { copyCollectionMedia } from "./job/copy-collection-media";
import { updateTransferableCosmoSpin } from "./job/cosmo-spin";
import { cleanupStaleEntries, drainOutbox } from "./job/drain";
import { mirrorArtistImages } from "./job/mirror-artist-images";
import { populateRarity } from "./job/populate-rarity";
import { populateSerial, populateSerialOffline } from "./job/populate-serial";
import { processCollectionImages } from "./job/process-collection-images";
import { pruneNotifications } from "./job/prune-notifications";
import { refreshAccessToken } from "./job/refresh-access-token";
import { refreshListRules } from "./job/refresh-list-rules";
import { markReprints } from "./job/reprints";
import { snapshotPriceHistory } from "./job/snapshot-price-history";
import { runTradeVerifier, watchVerifierTriggers } from "./job/trade-verifier";
import { relayTransfers } from "./job/transfers-relay";
import { updateCurrencyRates } from "./job/update-currency-rates";
import { verifyBatchBoundaries, verifyRecentDrift } from "./job/verify-batch-boundaries";
import { sendWantAlerts } from "./job/want-alerts";
import { log } from "./lib/log";
import { redis } from "./lib/redis";
import { releaseHeldLocks, withRedisLock } from "./lib/redis-lock";

const workerLog = log("worker");
const verifierLog = log("verifier");
const transfersRelayLog = log("transfers-relay");
const crons: CronJob[] = [];

const JOB_LOCK = { ttlMs: 5 * 60 * 1000, refreshMs: 60 * 1000 };

function safeRun(tag: string, fn: () => Promise<void>, { lock = true, warnOnSkip = false } = {}) {
  const logger = log(tag);
  return async () => {
    try {
      if (!lock) return await fn();
      // not `fn` itself: the lock passes an argument, which would land in a job's optional parameter
      const ran = await withRedisLock(`worker:lock:${tag}`, { ...JOB_LOCK, label: tag }, () =>
        fn(),
      );
      if (!ran) (warnOnSkip ? logger.warn : logger.debug)("Another run holds the lock; skipped");
    } catch (error) {
      logger.error("Job failed:", error);
    }
  };
}

const indexerWrites = process.env.WORKER_INDEXER_WRITES !== "false";
// The Cosmo refresh token rotates on every refresh, so two workers holding the same token (a
// staging app database cloned from production) would invalidate each other's.
const tokenRefresh = process.env.WORKER_TOKEN_REFRESH !== "false";
if (!indexerWrites) workerLog.info("WORKER_INDEXER_WRITES=false: indexer write jobs off");
if (!tokenRefresh) workerLog.info("WORKER_TOKEN_REFRESH=false: Cosmo token refresh off");

const startupRuns: Array<() => Promise<void>> = [];

const runAccessToken = safeRun("access-token", refreshAccessToken);
if (tokenRefresh) {
  crons.push(cron("*/2 * * * *", runAccessToken));
}

if (indexerWrites) {
  const runReplayPending = safeRun("fix-collection", replayPendingTransfers);
  startupRuns.push(runReplayPending);
  crons.push(cron("3-59/5 * * * *", runReplayPending));

  const runSerialOnline = safeRun("serial-online", populateSerial);
  startupRuns.push(runSerialOnline);
  crons.push(cron("*/5 * * * *", runSerialOnline));

  const runSerialOffline = safeRun("serial-offline", populateSerialOffline);
  startupRuns.push(runSerialOffline);
  crons.push(cron("*/5 * * * *", runSerialOffline));

  const runCosmoSpin = safeRun("cosmo-spin", updateTransferableCosmoSpin);
  startupRuns.push(runCosmoSpin);
  crons.push(cron("0 * * * *", runCosmoSpin));

  const runDrain = safeRun("drain", drainOutbox);
  startupRuns.push(runDrain);
  crons.push(cron("*/2 * * * *", runDrain));

  crons.push(
    cron(
      "2,17,32,47 * * * *",
      safeRun("serial-offline", () => verifyRecentDrift(), { warnOnSkip: true }),
    ),
  );
  const WEEKLY_DONE_KEY = "worker:serial-offline:weekly-done-at";
  const weekly = async () => {
    await verifyBatchBoundaries("none");
    await redis.set(WEEKLY_DONE_KEY, String(Date.now()), "EX", 7 * 24 * 60 * 60);
  };
  crons.push(cron("8 19 * * 0", safeRun("serial-offline", weekly, { warnOnSkip: true })));
  crons.push(
    cron(
      "38 19 * * 0",
      safeRun(
        "serial-offline",
        async () => {
          const doneAt = Number((await redis.get(WEEKLY_DONE_KEY)) ?? 0);
          if (Date.now() - doneAt > 60 * 60 * 1000) await weekly();
        },
        { warnOnSkip: true },
      ),
    ),
  );

  const runImages = safeRun("images", processCollectionImages);
  startupRuns.push(runImages);
  crons.push(cron("4-59/10 * * * *", runImages));

  const runCollectionMedia = safeRun("collection-media", syncCollectionMedia);
  startupRuns.push(runCollectionMedia);
  crons.push(cron("*/5 * * * *", runCollectionMedia));

  const runReprints = safeRun("reprints", markReprints);
  startupRuns.push(runReprints);
  crons.push(cron("4-59/5 * * * *", runReprints));

  const runMediaCopy = safeRun("media-copy", copyCollectionMedia);
  startupRuns.push(runMediaCopy);
  crons.push(cron("2-59/10 * * * *", runMediaCopy));
}

crons.push(cron("30 4 * * 1", safeRun("cleanup", cleanupStaleEntries)));

const runRarity = safeRun("rarity", populateRarity);
startupRuns.push(runRarity);
crons.push(cron("7 * * * *", runRarity));

const runArtistImages = safeRun("artist-images", mirrorArtistImages);
startupRuns.push(runArtistImages);
crons.push(cron("6-59/10 * * * *", runArtistImages));

const runRates = safeRun("rates", updateCurrencyRates);
startupRuns.push(runRates);
crons.push(cron("0 1 * * *", runRates));

const runPriceHistory = safeRun("price-history", () => snapshotPriceHistory());
startupRuns.push(runPriceHistory);
crons.push(cron(SNAPSHOT_CRON, runPriceHistory));

const runWantAlerts = safeRun("want-alerts", sendWantAlerts);
startupRuns.push(runWantAlerts);
crons.push(cron("1-59/5 * * * *", runWantAlerts));

const runListRules = safeRun("refresh-list-rules", refreshListRules);
startupRuns.push(runListRules);
crons.push(cron("9-59/10 * * * *", runListRules));

crons.push(cron("0 5 * * 1", safeRun("prune-notifications", pruneNotifications)));

const autoApply = process.env.ADDRESS_MAP_AUTO_APPLY;
if (autoApply && autoApply !== "on" && autoApply !== "off") {
  workerLog.warn("ADDRESS_MAP_AUTO_APPLY is neither on nor off; treating it as off");
}
if (indexerWrites && autoApply === "on") {
  const runAddressMap = safeRun("address-map", applyAddressMap, { lock: false });
  startupRuns.push(runAddressMap);
  crons.push(cron("4-59/5 * * * *", runAddressMap));
}

const runVerifier = safeRun("verifier", runTradeVerifier, { lock: false });
startupRuns.unshift(runVerifier);
crons.push(cron("*/2 * * * *", runVerifier));

if (indexerWrites) {
  const runSerialCheck = safeRun("serial-check", checkSerials);
  startupRuns.push(runSerialCheck);
  crons.push(cron("22 20 * * *", runSerialCheck));
}

let stopVerifierTriggers: (() => void) | null = null;
let stopTransfersRelay: (() => void) | null = null;
let stopActivityRelay: (() => Promise<void> | void) | null = null;
let startupTimers: ReturnType<typeof setTimeout>[] = [];

async function shutdown(signal: NodeJS.Signals) {
  workerLog.info(`Received ${signal}, stopping cron jobs`);
  for (const cron of crons) {
    cron.stop();
  }
  for (const timer of startupTimers) clearTimeout(timer);
  stopVerifierTriggers?.();
  stopTransfersRelay?.();
  await stopActivityRelay?.();
  await releaseHeldLocks();
  workerLog.info("All cron jobs stopped");
  await flushErrorTracking();
  process.exit(0);
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

if (tokenRefresh) await runAccessToken();

const STARTUP_GAP_MS = 10_000;
startupTimers = startupRuns.map((run, i) => setTimeout(() => void run(), i * STARTUP_GAP_MS));

stopVerifierTriggers = await watchVerifierTriggers((error) =>
  verifierLog.error("Job failed:", error),
).catch((error: unknown) => {
  verifierLog.error("Failed to subscribe:", error);
  return null;
});

const transfersRelayFrom = process.env.TRANSFERS_RELAY_FROM;
stopTransfersRelay = transfersRelayFrom
  ? await relayTransfers(transfersRelayFrom).catch((error: unknown) => {
      transfersRelayLog.error("Failed to subscribe:", error);
      return null;
    })
  : null;

stopActivityRelay =
  process.env.CENTRIFUGO_URL && process.env.CENTRIFUGO_API_KEY ? await relayActivity() : null;
