import type { fetchObjektSummaries } from "@repo/cosmo/server/session";
import { db } from "@repo/db";
import { cosmoSession } from "@repo/db/schema";
import { and, eq, sql } from "drizzle-orm";

import { heartbeat, log } from "@/lib/log";
import { epochMs } from "@/lib/media-db";
import { type createRunBudget, spacingMs } from "@/lib/media-sync";

export const mediaLog = log("collection-media");
export const mediaBeat = heartbeat(mediaLog);

export const DUE_READ_LIMIT = 200;

export const iso = (ms: number) => new Date(ms).toISOString();
// ISO 8601 with the database's full precision, so a value read back compares equal when matched
export const isoOf = (column: unknown) => sql<string>`to_json(${column}) #>> '{}'`;

export type SessionRow = {
  id: number;
  userId: string;
  cosmoAddress: string;
  objektsConsented: boolean;
  variantConsented: boolean;
  cookieSealed: string;
  syncCursor: unknown;
  lastError: string | null;
  syncRequestedAt: number | null;
  nextSyncAt: number;
  cookieExpiresAt: number;
};

export type Page = Awaited<ReturnType<typeof fetchObjektSummaries>>;

export type Run = {
  budget: ReturnType<typeof createRunBudget>;
  lastRequestAt: number;
  requests: number;
  cosmoDown: boolean;
  cosmoAnswered: boolean;
  rejectedHosts: Set<string>;
  keyUnreadable: number;
  failedSessions: number[];
  recorded: number;
  markedDead: number;
  keepEnded: { hours: number; kept: boolean }[];
  chainHeight: number | null;
  objektsRecorded: number;
  objektsFailed: number;
  unknownVariants: number;
};

export async function pace(run: Run) {
  const wait = run.lastRequestAt + spacingMs() - Date.now();
  if (run.requests > 0 && wait > 0) await Bun.sleep(wait);
  run.lastRequestAt = Date.now();
  run.requests += 1;
  run.budget.spend();
}

export function ownRow(session: SessionRow) {
  return and(eq(cosmoSession.id, session.id), eq(cosmoSession.cookieSealed, session.cookieSealed));
}

export async function markDead(
  run: Run,
  session: SessionRow,
  error: "session_dead" | "session_expired",
  now: number,
) {
  const marked = await db
    .update(cosmoSession)
    .set({
      deadAt: iso(now),
      cookieSealed: null,
      lastError: error,
      syncCursor: null,
      syncRequestedAt: null,
    })
    .where(ownRow(session))
    .returning({ id: cosmoSession.id });
  run.markedDead += marked.length;
}

export const sessionColumns = {
  id: cosmoSession.id,
  userId: cosmoSession.userId,
  cosmoAddress: cosmoSession.cosmoAddress,
  objektsConsented: cosmoSession.objektsConsented,
  variantConsented: cosmoSession.variantConsented,
  cookieSealed: cosmoSession.cookieSealed,
  syncCursor: cosmoSession.syncCursor,
  lastError: cosmoSession.lastError,
  syncRequestedAt: epochMs(cosmoSession.syncRequestedAt).mapWith((v) =>
    v === null ? null : Number(v),
  ),
  nextSyncAt: epochMs(cosmoSession.nextSyncAt).mapWith(Number),
  cookieExpiresAt: epochMs(cosmoSession.cookieExpiresAt).mapWith(Number),
};
