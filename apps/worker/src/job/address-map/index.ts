import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";

import { pickEntries } from "../../lib/address-map-pick";
import { unappliedEntriesSql } from "../../lib/address-rewrite";
import { log } from "../../lib/log";
import { withRedisLock } from "../../lib/redis-lock";
import { VERIFIER_LOCK, VERIFIER_LOCK_KEY } from "../trade-verifier/lock";
import { type Entry, HalfAppliedError, RESERVED, applyEntry } from "./apply";

const mapLog = log("address-map");
/**
 * A run holds the verifier's lock, so it stays short; the rest waits five minutes. Counts the
 * entries a run writes or fails on: a refused entry stays unapplied for good, and counting it
 * would let twenty of them hold back every later entry.
 */
const ENTRY_CAP = 20;
/** Failed runs in a row before an entry is tried last and reported as an error. */
const FAILING_AFTER = 3;
// the verifier's cron shares every other tick with this job's, and its runs are short
const LOCK_TRIES = 6;
const LOCK_WAIT_MS = 5000;
const HOUR_MS = 60 * 60 * 1000;
let lastLeftReport = 0;
let lastRun = Date.now();
let lastStarvedReport = 0;
/** Failed runs in a row per Abstract address. In memory: a restart starts the count again. */
const failures = new Map<string, number>();
/** Entries the app database holds and the indexer does not, as far as this process saw. */
const halfApplied = new Set<string>();

/**
 * Applies late `address_map` entries (openspec `address-map-auto-apply`): the indexer adds one
 * when Cosmo re-mints an account after the cutover, the web when a nickname refresh finds an
 * account at a new address. Under the verifier's lock, so no offer or trade is judged against an
 * entry half applied.
 */
export async function applyAddressMap() {
  // before the lock: most runs have nothing to do, and should not take the verifier's turn
  const unapplied = await indexer.$client.query<{ n: number }>(
    "SELECT count(*)::int AS n FROM address_map WHERE applied_at IS NULL",
  );
  if ((unapplied.rows[0]?.n ?? 0) === 0) {
    lastRun = Date.now();
    return;
  }
  for (let attempt = 0; attempt < LOCK_TRIES; attempt++) {
    if (attempt > 0) await Bun.sleep(LOCK_WAIT_MS);
    const ran = await withRedisLock(
      VERIFIER_LOCK_KEY,
      { ...VERIFIER_LOCK, label: "address-map" },
      run,
    );
    if (ran) {
      lastRun = Date.now();
      return;
    }
  }
  const now = Date.now();
  if (now - lastRun >= HOUR_MS && now - lastStarvedReport >= HOUR_MS) {
    lastStarvedReport = now;
    mapLog.warn("The verifier has held the lock at every try for an hour; entries stay unapplied");
  } else mapLog.debug("The verifier holds the lock; the next tick tries again");
}

async function run(stillHeld: () => Promise<boolean>) {
  const indexerClient = await indexer.$client.connect();
  // a client that failed is destroyed, never handed back to the pool the other jobs read through
  let anyFailed = false;
  try {
    const unapplied = await indexerClient.query<{ n: number }>(
      "SELECT count(*)::int AS n FROM address_map WHERE applied_at IS NULL",
    );
    const total = unapplied.rows[0]?.n ?? 0;
    if (total === 0) return;

    const { rows: entries } = await indexerClient.query<Entry>(unappliedEntriesSql(RESERVED));
    const { rows: hot } = await indexerClient.query<{ change: string }>(
      "SELECT change::text AS change FROM squid_processor.hot_change_log",
    );
    const current = new Set(entries.map((entry) => entry.abstract_address));
    for (const address of failures.keys()) if (!current.has(address)) failures.delete(address);
    for (const address of halfApplied) if (!current.has(address)) halfApplied.delete(address);
    const picked = pickEntries(
      entries,
      hot.map((row) => row.change),
      entries.length,
      new Set([...failures].flatMap(([address, n]) => (n >= FAILING_AFTER ? [address] : []))),
    );
    // malformed, spin or null, a no-op, or a chain: `eligibleEntriesSql` never returns them
    let refused = total - entries.length;
    let waiting = 0;
    let stuck = 0;
    let failed = 0;
    let half = 0;
    let persistent = 0;
    let lostLock = false;
    let firstError: unknown;
    const sum = {
      entries: 0,
      transfer: 0,
      objekt: 0,
      vote: 0,
      profiles: 0,
      lists: 0,
      pins: 0,
      locks: 0,
      linkEvents: 0,
      legs: 0,
      sessions: 0,
    };
    const left = { lists: 0, sessions: 0, dead: 0 };

    if (picked.take.length > 0) {
      const appClient = await db.$client.connect();
      try {
        const key = process.env.COSMO_SESSION_KEY;
        for (const entry of picked.take) {
          if (sum.entries + failed >= ENTRY_CAP) break;
          // without the lock the verifier may run, and would judge an entry half applied
          if (!(await stillHeld())) {
            lostLock = true;
            break;
          }
          const address = entry.abstract_address;
          try {
            const outcome = await applyEntry(appClient, indexerClient, entry, { apply: true, key });
            failures.delete(address);
            if (outcome.kind === "refused" || outcome.kind === "waiting") {
              if (outcome.kind === "refused") refused += 1;
              else waiting += 1;
              if (halfApplied.has(address)) stuck += 1;
            } else if (outcome.kind === "applied") {
              halfApplied.delete(address);
              const [from = 0, to = 0, objekt = 0, vote = 0] = outcome.indexer;
              sum.entries += 1;
              sum.transfer += from + to;
              sum.objekt += objekt;
              sum.vote += vote;
              sum.profiles += outcome.app.profilesMoved + outcome.merged;
              sum.lists += outcome.app.lists;
              sum.pins += outcome.app.pins;
              sum.locks += outcome.app.locks;
              sum.linkEvents += outcome.app.linkEvents;
              sum.legs += outcome.app.legs;
              sum.sessions += outcome.app.sessions;
              left.lists += outcome.left.lists;
              left.sessions += outcome.left.sessions;
              left.dead += outcome.left.dead;
              mapLog.debug(
                `Applied ${address} → ${entry.base_address}; left ${outcome.left.lists} lists and ${outcome.left.sessions} sessions, ${outcome.left.dead} sessions dead`,
              );
            }
          } catch (error) {
            failed += 1;
            firstError ??= error;
            const runs = (failures.get(address) ?? 0) + 1;
            failures.set(address, runs);
            if (runs === FAILING_AFTER) persistent += 1;
            if (error instanceof HalfAppliedError && !halfApplied.has(address)) {
              halfApplied.add(address);
              half += 1;
            }
            mapLog.debug(`Failed ${address} → ${entry.base_address}:`, String(error));
          }
        }
      } finally {
        anyFailed = failed > 0;
        appClient.release(anyFailed);
      }
    }

    if (sum.entries > 0) {
      mapLog.info(
        `Applied ${sum.entries} ${sum.entries === 1 ? "entry" : "entries"}: ${sum.transfer} transfer sides, ${sum.objekt} objekts, ${sum.vote} votes; ` +
          `${sum.profiles} profiles, ${sum.lists} lists, ${sum.pins} pins, ${sum.locks} locks, ${sum.linkEvents} link events, ` +
          `${sum.legs} open trade legs, ${sum.sessions} Cosmo sessions`,
      );
    }
    if (left.lists + left.sessions + left.dead > 0) {
      // stamped entries are never read again, so this line is the only trace
      mapLog.warn(
        `Applied entries left rows behind: ${left.lists} lists at the old address (the new one has that slug), ` +
          `${left.sessions} Cosmo sessions at the old address (the new one has a session); ` +
          `${left.dead} sessions did not open and are now dead`,
      );
    }
    if (lostLock) mapLog.warn("Lost the verifier's lock; stopped before the next entry");
    if (failed > 0) {
      mapLog.warn(
        `${failed} entries failed and stay unapplied, retrying next run:`,
        String(firstError),
      );
    }
    if (half > 0) {
      mapLog.error(
        `${half} entries are applied in the app database and not in the indexer; the next run retries:`,
        String(firstError),
      );
    }
    if (persistent > 0) {
      mapLog.error(
        `${persistent} entries have failed ${FAILING_AFTER} runs in a row and are tried last from now on:`,
        String(firstError),
      );
    }
    if (picked.waiting > 0)
      mapLog.debug(`${picked.waiting} entries wait for their block to be final`);
    if (refused + waiting > 0 && Date.now() - lastLeftReport >= HOUR_MS) {
      lastLeftReport = Date.now();
      mapLog.warn(
        `${refused} entries left for the owner (a shared Base address, a Base wallet moved again, two linked profiles or a chain), ` +
          `${waiting} waiting for a working COSMO_SESSION_KEY; their offers and trades are not judged meanwhile` +
          (stuck > 0 ? `; ${stuck} of them are applied in the app database only` : ""),
      );
    }
  } finally {
    indexerClient.release(anyFailed);
  }
}
