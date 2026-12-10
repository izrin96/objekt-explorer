import { endOfDay, format, isEqual } from "date-fns";

import { formatTimestamp } from "@/lib/time";

export function checkpointDate(at: string | undefined): Date | undefined {
  if (at === undefined) return undefined;
  const parsed = new Date(at);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

export function formatCheckpoint(date: Date): string {
  return isEqual(date, endOfDay(date)) ? format(date, "yyyy/MM/dd") : formatTimestamp(date);
}
