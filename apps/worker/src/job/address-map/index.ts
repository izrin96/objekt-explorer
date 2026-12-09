import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";

import { pickEntries } from "../../lib/address-map-pick";
import { unappliedEntriesSql } from "../../lib/address-rewrite";
import { log } from "../../lib/log";
import { withRedisLock } from "../../lib/redis-lock";
import { VERIFIER_LOCK, VERIFIER_LOCK_KEY } from "../trade-verifier/lock";
import { type Entry, RESERVED, applyEntry } from "./apply";

const mapLog = log("address-map");
/**
 * A run holds the verifier's lock, so it stays short; the rest waits five minutes. Counts the
 * entries a run writes or fails on: a refused entry stays unapplied for good, and counting it
 * would let twenty of them hold back every later entry.
 */
const ENTRY_CAP = 20;
const HOUR_MS = 60 * 60 * 1000;
let lastLeftReport = 0;

/**
 * Applies late `address_map` entries (openspec `address-map-auto-apply`): the indexer adds one
 * when Cosmo re-mints an account after the cutover, the web when a nickname refresh finds an
 * account at a new address. Under the verifier's lock, so no offer or trade is judged against an
 * entry half applied.
 */
export async function applyAddressMap() {
  const ran = await withRedisLock(
    VERIFIER_LOCK_KEY,
    { ...VERIFIER_LOCK, label: "address-map" },
    run,
  );
  if (!ran) mapLog.debug("The verifier holds the lock; the next tick tries again");
}

async function run() {
  const indexerClient = await indexer.$client.connect();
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
    const picked = pickEntries(
      entries,
      hot.map((row) => row.change),
      entries.length,
    );
    // malformed, spin or null, a no-op, or a chain: `eligibleEntriesSql` never returns them
    let refused = total - entries.length;
    let waiting = 0;
    let failed = 0;
    let firstError: unknown;
    const sum = { entries: 0, transfer: 0, objekt: 0, vote: 0, profiles: 0, lists: 0, legs: 0 };

    if (picked.take.length > 0) {
      const appClient = await db.$client.connect();
      try {
        const key = process.env.COSMO_SESSION_KEY;
        for (const entry of picked.take) {
          if (sum.entries + failed >= ENTRY_CAP) break;
          try {
            const outcome = await applyEntry(appClient, indexerClient, entry, { apply: true, key });
            if (outcome.kind === "refused") refused += 1;
            else if (outcome.kind === "waiting") waiting += 1;
            else if (outcome.kind === "applied") {
              const [from = 0, to = 0, objekt = 0, vote = 0] = outcome.indexer;
              sum.entries += 1;
              sum.transfer += from + to;
              sum.objekt += objekt;
              sum.vote += vote;
              sum.profiles += outcome.app.profilesMoved + outcome.merged;
              sum.lists += outcome.app.lists;
              sum.legs += outcome.app.legs;
              mapLog.debug(`Applied ${entry.abstract_address} → ${entry.base_address}`);
            }
          } catch (error) {
            failed += 1;
            firstError ??= error;
          }
        }
      } finally {
        appClient.release();
      }
    }

    if (sum.entries > 0) {
      mapLog.info(
        `Applied ${sum.entries} ${sum.entries === 1 ? "entry" : "entries"}: ${sum.transfer} transfer sides, ${sum.objekt} objekts, ${sum.vote} votes; ` +
          `${sum.profiles} profiles, ${sum.lists} lists, ${sum.legs} open trade legs`,
      );
    }
    if (failed > 0) {
      mapLog.warn(
        `${failed} entries failed and stay unapplied, retrying next run:`,
        String(firstError),
      );
    }
    if (picked.waiting > 0)
      mapLog.debug(`${picked.waiting} entries wait for their block to be final`);
    if (refused + waiting > 0 && Date.now() - lastLeftReport >= HOUR_MS) {
      lastLeftReport = Date.now();
      mapLog.warn(
        `${refused} entries left for the owner (a shared Base address, two linked profiles or a chain), ` +
          `${waiting} waiting for a working COSMO_SESSION_KEY; their offers and trades are not judged meanwhile`,
      );
    }
  } finally {
    indexerClient.release();
  }
}
