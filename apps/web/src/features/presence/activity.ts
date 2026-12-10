import { ACTIVE_REPORT_SECONDS } from "@repo/api/schemas/presence";

export const ACTIVE_REPORT_MS = ACTIVE_REPORT_SECONDS * 1000;
export const REPORT_RETRY_MS = 10_000;

export function shouldReport(lastReport: number | undefined, now: number) {
  return lastReport === undefined || now - lastReport >= ACTIVE_REPORT_MS;
}

export function failedReportAt(now: number) {
  return now - ACTIVE_REPORT_MS + REPORT_RETRY_MS;
}

export const lastReportKey = (userId: string) => `presence:last-report:${userId}`;

export function storedLastReport(raw: string | null, now: number) {
  if (!raw) return undefined;
  const at = Number(raw);
  return Number.isFinite(at) && at <= now ? at : undefined;
}
