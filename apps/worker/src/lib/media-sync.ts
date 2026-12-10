import { HOUR_MS, MINUTE_MS } from "@repo/api/lib/time";

export const PAGE_SIZE = 30;
const RUN_MS = 4 * MINUTE_MS;
const SYNC_EVERY_MS = 3 * HOUR_MS;
const JITTER_MINUTES = 30;
const BACKOFF_FIRST = 5;
const BACKOFF_CAP = 120;
const RETRY_AFTER_MS = 30 * MINUTE_MS;

export function nextPage(p: {
  page: number;
  received: number;
  collectionCount: number;
  pageLength: number;
}) {
  if (p.received >= p.collectionCount) return null;
  if (p.pageLength < PAGE_SIZE) return null;
  return p.page + 1;
}

type DueSession = {
  id: number;
  syncCursor: unknown;
  lastError?: string | null;
  syncRequestedAt: number | null;
  nextSyncAt: number;
  cookieExpiresAt: number;
};

export function orderDue<T extends DueSession>(sessions: readonly T[], now: number) {
  const rank = (s: T) =>
    s.lastError === "cosmo_unavailable" ? 3 : s.syncCursor ? 0 : s.syncRequestedAt !== null ? 1 : 2;
  return sessions
    .filter((s) => s.syncRequestedAt !== null || s.nextSyncAt <= now || s.cookieExpiresAt <= now)
    .toSorted(
      (a, b) =>
        rank(a) - rank(b) ||
        (rank(a) >= 2 ? 0 : (a.syncRequestedAt ?? 0) - (b.syncRequestedAt ?? 0)) ||
        a.nextSyncAt - b.nextSyncAt ||
        a.id - b.id,
    );
}

function hashId(id: number) {
  let h = 0x811c9dc5;
  for (const ch of String(id)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function nextSyncAt(id: number, completedAt: number) {
  return completedAt + SYNC_EVERY_MS + (hashId(id) % (JITTER_MINUTES + 1)) * MINUTE_MS;
}

export function parkAfterFailure(now: number) {
  return { nextSyncAt: new Date(now + RETRY_AFTER_MS).toISOString(), syncRequestedAt: null };
}

export function nextBackoff(previousMinutes: number | null) {
  return previousMinutes ? Math.min(previousMinutes * 2, BACKOFF_CAP) : BACKOFF_FIRST;
}

export function spacingMs(random: () => number = Math.random) {
  return 500 + Math.floor(random() * 251);
}

export function createRunBudget(now: () => number = Date.now) {
  const startedAt = now();
  let spent = 0;
  const timeLeft = () => now() - startedAt < RUN_MS;
  return {
    get spent() {
      return spent;
    },
    spend(requests = 1) {
      spent += requests;
    },
    canRequest() {
      return timeLeft();
    },
    canStartSession() {
      return timeLeft();
    },
  };
}

export function isCosmoWideOutage(kind: string, answeredThisRun: boolean) {
  return (kind === "busy" || kind === "unavailable") && !answeredThisRun;
}

export type SyncCounts = { seen: number; recorded: number; applied: number; skipped: number };
export type SyncCursor = { artist: string; page: number; stats: SyncCounts };

export const emptyCounts = (): SyncCounts => ({ seen: 0, recorded: 0, applied: 0, skipped: 0 });

export function addCounts(a: SyncCounts, b: SyncCounts): SyncCounts {
  return {
    seen: a.seen + b.seen,
    recorded: a.recorded + b.recorded,
    applied: a.applied + b.applied,
    skipped: a.skipped + b.skipped,
  };
}

const count = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : 0);

export function parseCursor(raw: unknown): SyncCursor | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { artist, page, stats } = raw as Record<string, unknown>;
  if (typeof artist !== "string" || typeof page !== "number" || !Number.isFinite(page)) return null;
  const s = (typeof stats === "object" && stats !== null ? stats : {}) as Record<string, unknown>;
  return {
    artist,
    page,
    stats: {
      seen: count(s.seen),
      recorded: count(s.recorded),
      applied: count(s.applied),
      skipped: count(s.skipped),
    },
  };
}

const KEEPALIVE_AGE_MS = 25 * MINUTE_MS;
const KEEPALIVE_JITTER_MINUTES = 6;
const KEPT_WINDOW_MS = 45 * MINUTE_MS;
export const KEEPALIVE_SLICE = 20;
export const KEEPALIVE_BACKOFF_SLICE = 5;

export function keepAliveAgeMs(id: number) {
  return KEEPALIVE_AGE_MS - (hashId(id) % KEEPALIVE_JITTER_MINUTES) * MINUTE_MS;
}

export function lastUseOf(s: { lastUsedAt: number | null; createdAt: number }) {
  return s.lastUsedAt === null ? s.createdAt : Math.max(s.lastUsedAt, s.createdAt);
}

type KeepAliveCandidate = {
  id: number;
  lastUsedAt: number | null;
  createdAt: number;
  cookieExpiresAt: number;
};

export function planKeepAlive(sessions: readonly KeepAliveCandidate[], now: number) {
  return sessions
    .filter((s) => s.cookieExpiresAt > now)
    .map((s) => ({ id: s.id, lastUse: lastUseOf(s) }))
    .filter((s) => now - s.lastUse >= keepAliveAgeMs(s.id))
    .toSorted(
      (a, b) =>
        Number(!endedWhileKept(a.lastUse, now)) - Number(!endedWhileKept(b.lastUse, now)) ||
        a.lastUse - b.lastUse ||
        a.id - b.id,
    )
    .map((s) => ({ id: s.id, idleMs: now - s.lastUse }));
}

export const KEEPALIVE_DEAD_STREAK = 5;
export const KEEPALIVE_FAILURE_STREAK = 3;

export function createKeepAliveGuard(backingOff: boolean) {
  let sawOk = false;
  let deadCount = 0;
  let failureStreak = 0;
  return {
    record(kind: "ok" | "dead" | "busy" | "unavailable" | "refused" | "unexpected") {
      const failure = kind === "refused" || kind === "unexpected";
      if (kind === "dead") deadCount++;
      failureStreak = failure ? failureStreak + 1 : 0;
      if (kind === "ok") sawOk = true;
      if (backingOff && (kind === "busy" || kind === "unavailable")) return "stop" as const;
      if (sawOk) return "continue" as const;
      if (deadCount >= KEEPALIVE_DEAD_STREAK) return "dead_streak" as const;
      if (!backingOff && failureStreak >= KEEPALIVE_FAILURE_STREAK) return "failures" as const;
      return "continue" as const;
    },
  };
}

export function endedWhileKept(lastUse: number, now: number) {
  return now - lastUse < KEPT_WINDOW_MS;
}

export function keepAliveSwitch(raw: string | undefined) {
  const value = (raw ?? "").trim().toLowerCase();
  if (value === "on") return { on: true, unknown: false };
  return { on: false, unknown: value !== "" && value !== "off" };
}
