import { ALERT_TYPES, NOTIFICATION_DEFAULTS } from "@repo/api/schemas/notification";
import { fetchAddresses } from "@repo/api/services/trade/matches/holdings";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { notificationPref, userSanction } from "@repo/db/schema";
import { tradeVersionKey } from "@repo/lib/server/list-touch";
import { and, gt, inArray, isNull, lte, sql } from "drizzle-orm";

import { unique } from "../../lib/array";
import { log } from "../../lib/log";
import { redis } from "../../lib/redis";
import {
  changedVersions,
  changeWindow,
  turnedOn,
  unhandled,
  uuidAt,
} from "../../lib/want-alert-changes";
import { prefKey } from "../../lib/want-alert-match";
import type { State } from "../../lib/want-alert-state";
import type { WaitingPeople } from "./waiting";

const REDIS_WAIT_MS = 2000;

const changesLog = log("want-alerts");

/** Who changed since the last run, among the people with a match waiting, and what to keep for the next. */
export async function readChanges(
  state: State,
  { people, recipients }: WaitingPeople,
  lastRunMs: number,
  nowMs: number,
) {
  // read before anything it guards: a change commits and then bumps, so a version read first can
  // cost one more test and never hides a change
  const versions = await readVersions([...people]);
  const [alertsOff, sanctionsEnded, objekts] = await Promise.all([
    fetchAlertsOff([...recipients]),
    fetchSanctionsEnded([...people], lastRunMs, nowMs),
    fetchObjektChanges([...people], state.arrivals ?? [], changeWindow(lastRunMs, nowMs)),
  ]);
  const signals = {
    version: changedVersions(state.versions ?? {}, versions),
    objekt: objekts.people,
    "sanction end": sanctionsEnded,
    // someone who no longer waits has no pref read here, which is not the same as turned on
    "alert on": unique(turnedOn(state.alertsOff ?? [], alertsOff).map(userOfPref)).filter(
      (userId) => recipients.has(userId),
    ),
  };
  return {
    changed: new Set(Object.values(signals).flat()),
    signals,
    versions,
    alertsOff,
    arrivals: objekts.handled,
  };
}

/** Each person's `tradeVersionKey`, 0 when there is none; null when Redis cannot be read. */
export async function readVersions(userIds: string[]): Promise<Map<string, number> | null> {
  if (userIds.length === 0) return new Map();
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // the client queues commands while it is disconnected, so an outage would hang the run
    const values = await Promise.race([
      redis.mget(...userIds.map(tradeVersionKey)),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timed out")), REDIS_WAIT_MS);
      }),
    ]);
    return new Map(userIds.map((userId, i) => [userId, Number(values[i] ?? 0)]));
  } catch (error) {
    changesLog.warn("Versions unreadable; the ones kept stay for the next run:", error);
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const userOfPref = (key: string) => key.slice(0, key.lastIndexOf(":"));

async function fetchAlertsOff(recipientIds: string[]) {
  const rows = await db
    .select({
      userId: notificationPref.userId,
      type: notificationPref.type,
      enabled: notificationPref.enabled,
    })
    .from(notificationPref)
    .where(
      and(
        inArray(notificationPref.userId, recipientIds),
        inArray(notificationPref.type, [...ALERT_TYPES]),
      ),
    );
  const enabled = new Map(rows.map((row) => [`${row.userId}:${row.type}`, row.enabled]));
  return recipientIds.flatMap((userId) =>
    ALERT_TYPES.map((type) => ({ key: prefKey(userId, type), type }))
      .filter(({ key, type }) => !(enabled.get(key) ?? NOTIFICATION_DEFAULTS[type]))
      .map(({ key }) => key),
  );
}

async function fetchSanctionsEnded(userIds: string[], lastRunMs: number, nowMs: number) {
  const rows = await db
    .selectDistinct({ userId: userSanction.userId })
    .from(userSanction)
    .where(
      and(
        inArray(userSanction.userId, userIds),
        inArray(userSanction.type, ["trade_block", "ban"]),
        isNull(userSanction.revokedAt),
        gt(userSanction.expiresAt, new Date(lastRunMs).toISOString()),
        lte(userSanction.expiresAt, new Date(nowMs).toISOString()),
      ),
    );
  return rows.map((row) => row.userId);
}

type ObjektChange = { id: string; owner: string; slug: string };

/**
 * The people an objekt reached, or whose objekt became transferable, where its collection is on
 * one of their have or sale lists: nothing else can change a test. `handled` holds the rows the
 * next run's look-back reads again.
 */
async function fetchObjektChanges(
  userIds: string[],
  handledBefore: string[],
  window: { from: number; to: number },
) {
  const ownerOf = new Map(
    (await fetchAddresses(userIds)).flatMap((row) =>
      row.userId ? [[row.address.toLowerCase(), row.userId] as const] : [],
    ),
  );
  if (ownerOf.size === 0) return { people: [], handled: [] };
  const addresses = sql`${sql.param([...ownerOf.keys()])}::text[]`;

  const [arrived, opened] = await Promise.all([
    // by id, not `timestamp`: the id is made when the indexer parses the transfer, so a block
    // indexed late is still new here
    indexer.transaction(async (tx) => {
      // the planner expects 235,000 ids where 2,000 come, and compiles the query for 0.6 s
      await tx.execute(sql`SET LOCAL jit = off`);
      return tx.execute<ObjektChange>(sql`
        WITH recent AS MATERIALIZED (
          SELECT t.id, t."to" AS owner, t.collection_id FROM transfer t
          WHERE t.id >= ${uuidAt(window.from)}::uuid AND t.id < ${uuidAt(window.to)}::uuid
        )
        SELECT r.id::text AS id, r.owner, c.slug
        FROM recent r
        JOIN collection c ON c.id = r.collection_id
        WHERE r.owner = ANY(${addresses})
      `);
    }),
    indexer.execute<ObjektChange>(sql`
      SELECT u.id, o.owner, c.slug
      FROM transferability_update u
      JOIN objekt o ON o.id = u.token_id
      JOIN collection c ON c.id = o.collection_id
      WHERE u.applied_at > ${new Date(window.from).toISOString()}
        AND u.applied_at <= ${new Date(window.to).toISOString()}
        AND u.transferable
        AND o.owner = ANY(${addresses})
    `),
  ]);
  const rows = [...arrived.rows, ...opened.rows].flatMap((row) => {
    const userId = ownerOf.get(row.owner.toLowerCase());
    return userId ? [{ id: row.id, userId, slug: row.slug }] : [];
  });

  const fresh = unhandled(rows, handledBefore);
  const listed = await fetchListed(fresh);
  const named = fresh.filter((row) => listed.has(`${row.userId}:${row.slug}`));
  const handled = new Set([...handledBefore, ...named.map((row) => row.id)]);
  return {
    people: unique(named.map((row) => row.userId)),
    handled: rows.flatMap((row) => (handled.has(row.id) ? [row.id] : [])),
  };
}

async function fetchListed(rows: { userId: string; slug: string }[]) {
  if (rows.length === 0) return new Set<string>();
  const result = await db.execute<{ user_id: string; slug: string }>(sql`
    SELECT DISTINCT m.user_id, m.slug
    FROM unnest(
      ${sql.param(rows.map((row) => row.userId))}::text[],
      ${sql.param(rows.map((row) => row.slug))}::text[]
    ) AS m(user_id, slug)
    WHERE EXISTS (
      SELECT 1 FROM lists l
      JOIN list_entries e ON e.list_id = l.id
      WHERE l.user_id = m.user_id
        AND l.list_type IN ('have', 'sale')
        AND e.collection_slug = m.slug
    )
  `);
  return new Set(result.rows.map((row) => `${row.user_id}:${row.slug}`));
}
