import {
  type AlertMatch,
  type AlertMatchMode,
  type AlertPayload,
  LATEST_LIMIT,
  type NotificationType,
} from "../schemas/notification";

/** One unread notification per type, list and UTC day. */
export function groupKey(type: NotificationType, listId: number, at: Date) {
  return `${type}:${listId}:${at.toISOString().slice(0, 10)}`;
}

export function onePost(ids: readonly (number | null)[]): number | null {
  const [first] = ids;
  return first != null && ids.every((id) => id === first) ? first : null;
}

/** `matches` are newest first; they push older ones out of `latest`, and their `match` wins. */
export function mergePayload(
  existing: AlertPayload | null,
  list: AlertPayload["list"],
  matches: AlertMatch[],
  match: AlertMatchMode | undefined,
  post: number | null,
): AlertPayload {
  return {
    list,
    count: (existing?.count ?? 0) + matches.length,
    latest: [...matches, ...(existing?.latest ?? [])].slice(0, LATEST_LIMIT),
    ...(match === undefined ? {} : { match }),
    post: existing && existing.post === post ? post : existing ? null : post,
  };
}
