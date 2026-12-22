import {
  type AlertMatch,
  type AlertPayload,
  type AlertType,
  LATEST_LIMIT,
} from "../schemas/notification";

export const DAY_LENGTH = "YYYY-MM-DD".length;

export const utcDay = (at: Date) => at.toISOString().slice(0, DAY_LENGTH);

export const groupPrefix = (type: AlertType, listId: number) => `${type}:${listId}:`;

export const groupKey = (type: AlertType, listId: number, at: Date) =>
  groupPrefix(type, listId) + utcDay(at);

export type StoredAlert = { readAt: string | null; alertedAt: string };

export type AlertStep<R> =
  | { kind: "new" }
  | { kind: "join"; row: R; alsoUnread: R[] }
  | { kind: "return" | "quiet"; row: R };

/** `rows` are newest first: every unread one, and at least the read ones of the current UTC day. */
export function alertStep<R extends StoredAlert>(
  rows: readonly R[],
  matches: readonly AlertMatch[],
  now: Date,
): AlertStep<R> {
  const [unread, ...alsoUnread] = rows.filter((row) => row.readAt === null);
  if (unread) return { kind: "join", row: unread, alsoUnread };
  const today = rows.find((row) => utcDay(new Date(row.alertedAt)) === utcDay(now));
  if (!today) return { kind: "new" };
  return { kind: matches.some(isSwap) ? "return" : "quiet", row: today };
}

const isSwap = (match: AlertMatch) => match.reason === "swap";

export function onePost(ids: readonly (number | null)[]): number | null {
  const [first] = ids;
  return first != null && ids.every((id) => id === first) ? first : null;
}

/** `matches` are newest first. */
export function mergePayload(
  existing: AlertPayload | null,
  list: AlertPayload["list"],
  matches: AlertMatch[],
  post: number | null,
  quiet = false,
): AlertPayload {
  const newest = [...matches, ...(existing?.latest ?? [])];
  const latest = (
    quiet ? newest : [...newest.filter(isSwap), ...newest.filter((match) => !isSwap(match))]
  ).slice(0, LATEST_LIMIT);
  const [lead] = latest;
  return {
    list,
    count: (existing?.count ?? 0) + matches.length,
    latest,
    match: lead && isSwap(lead) ? "mutual" : "any",
    post: existing && existing.post === post ? post : existing ? null : post,
    ...(quiet ? { sinceRead: (existing?.sinceRead ?? 0) + matches.length } : {}),
  };
}
