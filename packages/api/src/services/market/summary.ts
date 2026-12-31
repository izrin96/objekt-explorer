import { db } from "@repo/db";
import { UNDECIDED_MS } from "@repo/lib/reprint";

import type { MarketSummaryEntry } from "../../schemas/market";
import { marketVersion } from "../moderation/safety-cache";
import { redis, redisFailOpen } from "../redis";
import { reprintableSlugs } from "../trade/feed/reprints";
import { fetchMarketSummary } from "./aggregate";
import { getUsdRates } from "./currency-rates";
import { listingVersions } from "./versions";

const SUMMARY_KEY = "market:summary:3";
const SUMMARY_FRESH_SECONDS = 60;
const SUMMARY_KEEP_SECONDS = 900;
const SUMMARY_REFRESH_CLAIM_SECONDS = 60;

type StoredSummary = { at: number; version: string; entries: MarketSummaryEntry[] };

let local: StoredSummary | undefined;

const isFresh = (stored: StoredSummary) => Date.now() - stored.at <= SUMMARY_FRESH_SECONDS * 1000;

function parseStored(json: string | null): StoredSummary | undefined {
  if (!json) return undefined;
  try {
    const stored = JSON.parse(json) as Partial<StoredSummary> | null;
    return typeof stored?.at === "number" &&
      typeof stored.version === "string" &&
      Array.isArray(stored.entries)
      ? (stored as StoredSummary)
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Every collection on sale with its count and floor. Rebuilding it reads every sale listing and
 * takes over a second, so a copy past `SUMMARY_FRESH_SECONDS` is returned as it is and refreshed
 * in the background, one process at a time through a Redis claim. A copy stored under an older
 * market version (a ban or trade block since) is never served.
 */
export async function getMarketSummary(): Promise<MarketSummaryEntry[]> {
  const version = await marketVersion();
  if (local?.version === version && isFresh(local)) return local.entries;

  const stored = parseStored(await redisFailOpen("market summary", () => redis.get(SUMMARY_KEY)));
  if (!stored || stored.version !== version) return buildSummary(version);
  if (local?.version !== version || stored.at > local.at) local = stored;

  if (!isFresh(local)) {
    void refreshSummary(version).catch((error: unknown) => {
      console.warn("[market] summary refresh failed", error);
    });
  }
  return local.entries;
}

async function refreshSummary(version: string) {
  const claim = await redisFailOpen("market summary", () =>
    redis.send("SET", [
      `${SUMMARY_KEY}:refresh`,
      "1",
      "NX",
      "EX",
      String(SUMMARY_REFRESH_CLAIM_SECONDS),
    ]),
  );
  if (claim !== null) await buildSummary(version);
}

const building = new Map<string, Promise<MarketSummaryEntry[]>>();

function buildSummary(version: string): Promise<MarketSummaryEntry[]> {
  const running = building.get(version);
  if (running) return running;
  const pending = (async () => {
    const reprintable = await reprintableSlugs();
    const [rates, marks] = await Promise.all([
      getUsdRates(),
      listingVersions(db, reprintable, Date.now() - UNDECIDED_MS),
    ]);
    const entries = await fetchMarketSummary(rates, reprintable, marks);
    const stored: StoredSummary = { at: Date.now(), version, entries };
    local = stored;
    await redisFailOpen("market summary", () =>
      redis.set(SUMMARY_KEY, JSON.stringify(stored), "EX", SUMMARY_KEEP_SECONDS),
    );
    return entries;
  })().finally(() => building.delete(version));
  building.set(version, pending);
  return pending;
}
