import {
  type AlertStep,
  alertStep,
  groupKey,
  groupPrefix,
  mergePayload,
  onePost,
  type StoredAlert,
} from "@repo/api/lib/notification-group";
import {
  type AlertMatch,
  type AlertPayload,
  alertPayloadSchema,
  type AlertType,
} from "@repo/api/schemas/notification";

import type { Alert } from "./want-alert-match";

export type AlertGroup = {
  prefix: string;
  alert: Alert;
  matches: AlertMatch[];
  postIds: (number | null)[];
};

export type StoredRow = StoredAlert & { id: number; payload: unknown };

export type AlertPlan = {
  added: { userId: string; type: AlertType; groupKey: string; payload: AlertPayload }[];
  updated: { id: number; payload: AlertPayload; quiet: boolean }[];
  read: number[];
  notified: string[];
  steps: Record<AlertStep<unknown>["kind"], number>;
};

export function groupAlerts(alerts: Alert[]): AlertGroup[] {
  const groups = new Map<string, AlertGroup>();
  for (const alert of alerts) {
    const prefix = groupPrefix(alert.type, alert.list.id);
    const group = groups.get(prefix) ?? { prefix, alert, matches: [], postIds: [] };
    group.matches.push(alert.match);
    group.postIds.push(alert.postId);
    groups.set(prefix, group);
  }
  return [...groups.values()];
}

export function planAlerts(
  groups: AlertGroup[],
  stored: ReadonlyMap<string, StoredRow[]>,
  now: Date,
): AlertPlan {
  const plan: AlertPlan = {
    added: [],
    updated: [],
    read: [],
    notified: [],
    steps: { new: 0, join: 0, return: 0, quiet: 0 },
  };
  const notified = new Set<string>();

  for (const { prefix, alert, matches, postIds } of groups) {
    const step = alertStep(stored.get(prefix) ?? [], matches, now);
    const quiet = step.kind === "quiet";
    const parsed = step.kind === "new" ? null : alertPayloadSchema.safeParse(step.row.payload);
    const existing = parsed?.success ? parsed.data : null;
    const payload = mergePayload(existing, alert.list, matches, onePost(postIds), quiet);

    plan.steps[step.kind]++;
    if (step.kind === "new") {
      const key = groupKey(alert.type, alert.list.id, now);
      plan.added.push({ userId: alert.userId, type: alert.type, groupKey: key, payload });
    } else {
      plan.updated.push({ id: step.row.id, payload, quiet });
    }
    if (step.kind === "join") plan.read.push(...step.alsoUnread.map((row) => row.id));
    if (!quiet) notified.add(alert.userId);
  }
  plan.notified = [...notified];
  return plan;
}
