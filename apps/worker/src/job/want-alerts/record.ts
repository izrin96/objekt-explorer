import { DAY_LENGTH, utcDay } from "@repo/api/lib/notification-group";
import { db, type Tx } from "@repo/db";
import { notification, wantAlertSent } from "@repo/db/schema";
import type { ObjektVersion } from "@repo/lib/reprint";
import { and, desc, gte, inArray, isNull, or, sql } from "drizzle-orm";

import { chunks, unique } from "../../lib/array";
import { type Alert, alertKeyId, sentKeys, type Unhide } from "../../lib/want-alert-match";
import {
  type AlertGroup,
  type AlertPlan,
  groupAlerts,
  planAlerts,
  type StoredRow,
} from "../../lib/want-alert-plan";
import type { State } from "../../lib/want-alert-state";
import { saveProgress } from "./progress";
import { type WaitingChange, writeWaiting } from "./waiting";

const WRITE_CHUNK = 1000;

export type RunProgress = { cursor: number; state: State; first: boolean };

export type Recorded = Pick<AlertPlan, "notified" | "steps"> & { markedRead: number };

export async function recordRun(
  alerts: Alert[],
  copyVersions: ReadonlyMap<string, ObjektVersion | null>,
  unhides: Unhide[],
  waiting: WaitingChange,
  now: Date,
  progress: RunProgress,
) {
  return db.transaction(async (tx) => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('want-alerts'))`);

    for (const chunk of chunks(unhides, WRITE_CHUNK)) await unhidePosts(tx, chunk, now);
    const recorded = await recordAlerts(tx, alerts, copyVersions, now);
    await writeWaiting(tx, waiting, now);
    await saveProgress(tx, progress);
    return recorded;
  });
}

async function unhidePosts(tx: Tx, unhides: Unhide[], now: Date) {
  await tx.execute(sql`
    DELETE FROM hidden_trade_post gone
    USING unnest(
      ${sql.param(unhides.map((unhide) => unhide.userId))}::text[],
      ${sql.param(unhides.map((unhide) => unhide.postId))}::int[]
    ) AS u(user_id, post_id)
    WHERE gone.user_id = u.user_id
      AND gone.post_id = u.post_id
      AND gone.created_at < ${now.toISOString()}
  `);
}

async function recordAlerts(
  tx: Tx,
  alerts: Alert[],
  copyVersions: ReadonlyMap<string, ObjektVersion | null>,
  now: Date,
): Promise<Recorded> {
  const sending = alerts.map((alert) => ({ alert, ...sentKeys(alert, copyVersions) }));
  const fresh = new Set<string>();
  for (const chunk of chunks(
    sending.flatMap(({ stops, also }) => [...stops, ...also]),
    WRITE_CHUNK,
  )) {
    const inserted = await tx.insert(wantAlertSent).values(chunk).onConflictDoNothing().returning();
    for (const row of inserted) fresh.add(alertKeyId(row));
  }

  const groups = groupAlerts(
    sending
      .filter(({ stops }) => stops.some((key) => fresh.has(alertKeyId(key))))
      .map(({ alert }) => alert),
  );
  const stored = new Map<string, StoredRow[]>();
  for (const chunk of chunks(groups, WRITE_CHUNK)) {
    for (const [prefix, rows] of await storedAlerts(tx, chunk, now)) stored.set(prefix, rows);
  }

  const { added, updated, read, notified, steps } = planAlerts(groups, stored, now);
  for (const chunk of chunks(added, WRITE_CHUNK)) await tx.insert(notification).values(chunk);
  for (const chunk of chunks(read, WRITE_CHUNK)) {
    await tx
      .update(notification)
      .set({ readAt: sql`now()` })
      .where(inArray(notification.id, chunk));
  }
  for (const chunk of chunks(updated, WRITE_CHUNK)) {
    await tx.execute(sql`
      UPDATE notification n
      SET payload = u.payload::jsonb,
        created_at = CASE WHEN u.quiet THEN n.created_at ELSE now() END,
        read_at = CASE WHEN u.quiet THEN n.read_at END
      FROM unnest(
        ${sql.param(chunk.map((row) => row.id))}::int[],
        ${sql.param(chunk.map((row) => JSON.stringify(row.payload)))}::text[],
        ${sql.param(chunk.map((row) => row.quiet))}::boolean[]
      ) AS u(id, payload, quiet)
      WHERE n.id = u.id
    `);
  }
  return { notified, steps, markedRead: read.length };
}

async function storedAlerts(tx: Tx, groups: AlertGroup[], now: Date) {
  const midnight = `${utcDay(now)}T00:00:00Z`;
  const prefix = sql<string>`left(${notification.groupKey}, ${sql.raw(String(-DAY_LENGTH))})`;
  const rows = await tx
    .select({
      id: notification.id,
      prefix,
      payload: notification.payload,
      readAt: notification.readAt,
      alertedAt: notification.createdAt,
    })
    .from(notification)
    .where(
      and(
        inArray(notification.userId, unique(groups.map((group) => group.alert.userId))),
        inArray(
          prefix,
          groups.map((group) => group.prefix),
        ),
        or(isNull(notification.readAt), gte(notification.createdAt, midnight)),
      ),
    )
    .orderBy(desc(notification.createdAt), desc(notification.id))
    .for("update");
  return Map.groupBy(rows, (row) => row.prefix);
}
