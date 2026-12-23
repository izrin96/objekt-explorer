import { ALERT_TYPES, NOTIFICATION_DEFAULTS } from "@repo/api/schemas/notification";
import { tradeSanctionEndedWhere } from "@repo/api/services/moderation/safety";
import { fetchAddresses } from "@repo/api/services/trade/matches/holdings";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { notificationPref, userSanction } from "@repo/db/schema";
import { ruleVersionKey, tradeVersionKey } from "@repo/lib/server/list-touch";
import { and, inArray, sql } from "drizzle-orm";

import { unique } from "../../lib/array";
import { log } from "../../lib/log";
import { redis } from "../../lib/redis";
import {
  changedRules,
  changedVersions,
  changeWindow,
  type Couple,
  splitVersions,
  stillHandled,
  turnedOn,
  unhandled,
  uuidAt,
} from "../../lib/want-alert-changes";
import { prefKey, userOfPref } from "../../lib/want-alert-match";
import type { State } from "../../lib/want-alert-state";
import { within } from "../../lib/within";
import type { WaitingPeople } from "./waiting";

const REDIS_WAIT_MS = 2000;

const changesLog = log("want-alerts");

export async function readChanges(
  state: State,
  { people, recipients }: WaitingPeople,
  lastRunMs: number,
  nowMs: number,
  overlapFrom: number,
) {
  // read before anything it guards: a change commits and then bumps, so a version read first can
  // cost one more test and never hides a change
  const read = await readVersions([...people]);
  const ruleFloor = Math.min(state.ruleFloor ?? overlapFrom, overlapFrom);
  const ruled = changedRules(
    state.versions ?? {},
    state.ruleVersions ?? {},
    read?.ruleVersions ?? null,
  );
  const [ruleWants, alertsOff, sanctionsEnded, objekts] = await Promise.all([
    fetchRuleWants(ruled, ruleFloor),
    fetchAlertsOff([...recipients]),
    fetchSanctionsEnded([...people], lastRunMs, nowMs),
    fetchObjektChanges([...people], state.arrivals ?? [], changeWindow(lastRunMs, nowMs)),
  ]);
  const [byRules, byObjekts] = await Promise.all([
    fetchTouched(ruleWants, "offers", [...people]),
    fetchTouched(objekts.reached, "wants", [...people]),
  ]);
  const signals = {
    version: changedVersions(state.versions ?? {}, read?.versions ?? null),
    "sanction end": sanctionsEnded,
    // someone who no longer waits has no pref read here, which is not the same as turned on
    "alert on": unique(turnedOn(state.alertsOff ?? [], alertsOff).map(userOfPref)).filter(
      (userId) => recipients.has(userId),
    ),
  };
  return {
    changed: new Set(Object.values(signals).flat()),
    signals,
    read,
    touched: [...byRules, ...byObjekts],
    touches: {
      rules: { people: ruled.length, couples: byRules.length / 2 },
      objekt: {
        people: unique(objekts.reached.map((gain) => gain.userId)).length,
        couples: byObjekts.length / 2,
      },
    },
    ruleFloor: read ? undefined : ruleFloor,
    alertsOff,
    arrivals: objekts.handled,
  };
}

/** Each person's two counters, 0 where there is none; null when Redis cannot be read. */
export async function readVersions(userIds: string[]) {
  if (userIds.length === 0) return splitVersions([], [], []);
  try {
    // the client queues commands while it is disconnected, so an outage would hang the run
    const values = await within(
      redis.mget(...userIds.map(tradeVersionKey), ...userIds.map(ruleVersionKey)),
      REDIS_WAIT_MS,
    );
    return splitVersions(userIds, values.slice(0, userIds.length), values.slice(userIds.length));
  } catch (error) {
    changesLog.debug("Versions unreadable:", error);
    return null;
  }
}

type Gain = { userId: string; slug: string };

/** The wants rules added for these people. `floor` is below any entry a bump since the last read stands for. */
async function fetchRuleWants(ruled: string[], floor: number): Promise<Gain[]> {
  if (ruled.length === 0) return [];
  const { rows } = await db.execute<{ user_id: string; slug: string }>(sql`
    SELECT DISTINCT l.user_id, e.collection_slug AS slug
    FROM list_entries e
    JOIN lists l ON l.id = e.list_id
    WHERE e.id > ${floor}
      AND e.rule_id IS NOT NULL
      AND l.user_id = ANY(${sql.param(ruled)}::text[])
  `);
  return rows.map((row) => ({ userId: row.user_id, slug: row.slug }));
}

/**
 * Whose matches these gains can let pass, both ways round. A new want helps only with someone who
 * offers that collection, and an objekt someone now holds only with someone who wants it.
 */
async function fetchTouched(
  gains: Gain[],
  otherSide: "offers" | "wants",
  waiting: string[],
): Promise<Couple[]> {
  if (gains.length === 0) return [];
  const types = otherSide === "offers" ? sql`('have', 'sale')` : sql`('want')`;
  const { rows } = await db.execute<{ user_id: string; other_id: string }>(sql`
    WITH gained AS MATERIALIZED (
      SELECT * FROM unnest(
        ${sql.param(gains.map((gain) => gain.userId))}::text[],
        ${sql.param(gains.map((gain) => gain.slug))}::text[]
      ) AS g(user_id, slug)
    ),
    others AS MATERIALIZED (
      SELECT DISTINCT l.user_id, e.collection_slug AS slug
      FROM list_entries e
      JOIN lists l ON l.id = e.list_id
      WHERE e.collection_slug = ANY(ARRAY(SELECT DISTINCT slug FROM gained))
        AND l.list_type IN ${types}
        AND l.user_id = ANY(${sql.param(waiting)}::text[])
    )
    SELECT DISTINCT g.user_id, o.user_id AS other_id
    FROM gained g
    JOIN others o ON o.slug = g.slug
    WHERE o.user_id <> g.user_id
  `);
  return rows.flatMap((row): Couple[] => [
    [row.user_id, row.other_id],
    [row.other_id, row.user_id],
  ]);
}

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
  const enabled = new Map(rows.map((row) => [prefKey(row.userId, row.type), row.enabled]));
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
        tradeSanctionEndedWhere(new Date(lastRunMs), new Date(nowMs)),
      ),
    );
  return rows.map((row) => row.userId);
}

type ObjektChange = { id: string; owner: string; slug: string };

/**
 * The objekts that reached someone, or became transferable, where the collection is on one of their
 * have or sale lists: nothing else can change a test. `handled` holds the rows the next run's
 * look-back reads again.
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
  if (ownerOf.size === 0) return { reached: [], handled: [] };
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
  return {
    reached: named,
    handled: stillHandled(rows, handledBefore, named),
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
