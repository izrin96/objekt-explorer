import { ALERT_TYPES, NOTIFICATION_DEFAULTS } from "@repo/api/schemas/notification";
import { tradeSanctionEndedWhere } from "@repo/api/services/moderation/safety";
import { fetchAddresses } from "@repo/api/services/trade/matches/holdings";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { notificationPref, userSanction } from "@repo/db/schema";
import { ruleVersionKey, tradeVersionKey } from "@repo/lib/server/list-touch";
import { and, inArray, type SQL, sql } from "drizzle-orm";

import { unique } from "../../lib/array";
import { log } from "../../lib/log";
import { redis } from "../../lib/redis";
import { CURSOR_KEY } from "../../lib/reprint-db";
import {
  changedPeople,
  changeWindow,
  type Couple,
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

type Span = { from: number; until: number };

const changesLog = log("want-alerts");

export async function readChanges(
  state: State,
  { people, recipients }: WaitingPeople,
  lastRunMs: number,
  nowMs: number,
  overlapFrom: number,
  decided: Span,
) {
  // read before anything it guards: a change commits and then bumps, so a version read first can
  // cost one more test and never hides a change
  const read = await readVersions([...people]);
  const ruleFloor = Math.min(state.ruleFloor ?? overlapFrom, overlapFrom);
  const { full, ruled } = changedPeople(state, read);
  const [ruleWants, alertsOff, sanctionsEnded, objekts] = await Promise.all([
    fetchRuleWants(ruled, ruleFloor),
    fetchAlertsOff([...recipients]),
    fetchSanctionsEnded([...people], lastRunMs, nowMs),
    fetchObjektChanges([...people], state.arrivals ?? [], changeWindow(lastRunMs, nowMs), decided),
  ]);
  const [byRules, byObjekts] = await Promise.all([
    fetchTouched(ruleWants, "offers", [...people]),
    fetchTouched(objekts.gains, "wants", [...people]),
  ]);
  const signals = {
    version: full,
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
    touched: [...byRules, ...byObjekts].flatMap(([userId, otherId]): Couple[] => [
      [userId, otherId],
      [otherId, userId],
    ]),
    touches: {
      rules: { people: ruled.length, couples: byRules.length },
      objekt: {
        people: unique(objekts.gains.map((gain) => gain.userId)).length,
        couples: byObjekts.length,
      },
    },
    ruleFloor: read ? undefined : ruleFloor,
    alertsOff,
    arrivals: objekts.handled,
  };
}

export async function readReprintCursor() {
  try {
    return await within(redis.get(CURSOR_KEY), REDIS_WAIT_MS);
  } catch (error) {
    changesLog.warn(`Reprint cursor unreadable: ${String(error)}`);
    return null;
  }
}

export async function readVersions(userIds: string[]) {
  if (userIds.length === 0) return countersOf([], []);
  try {
    // the client queues commands while it is disconnected, so an outage would hang the run
    const values = await within(
      redis.mget(...userIds.map(tradeVersionKey), ...userIds.map(ruleVersionKey)),
      REDIS_WAIT_MS,
    );
    return countersOf(userIds, values);
  } catch (error) {
    changesLog.debug("Versions unreadable:", error);
    return null;
  }
}

function countersOf(userIds: string[], values: (string | null)[]) {
  const from = (start: number) =>
    new Map(userIds.map((userId, i) => [userId, Number(values[start + i] ?? 0)]));
  return { versions: from(0), ruleVersions: from(userIds.length) };
}

type Gain = { userId: string; slug: string };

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

async function fetchTouched(
  gains: Gain[],
  otherSide: "offers" | "wants",
  waiting: string[],
): Promise<[string, string][]> {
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
  return rows.map((row) => [row.user_id, row.other_id]);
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

async function fetchObjektChanges(
  userIds: string[],
  handledBefore: string[],
  window: { from: number; to: number },
  decided: Span,
) {
  const ownerOf = new Map(
    (await fetchAddresses(userIds)).flatMap((row) =>
      row.userId ? [[row.address.toLowerCase(), row.userId] as const] : [],
    ),
  );
  if (ownerOf.size === 0) return { gains: [], handled: [] };
  const addresses = sql`${sql.param([...ownerOf.keys()])}::text[]`;

  const [arrived, opened, marked] = await Promise.all([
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
    fetchMarked(userIds, addresses, decided),
  ]);
  const withUser = (changes: ObjektChange[]) =>
    changes.flatMap((row) => {
      const userId = ownerOf.get(row.owner.toLowerCase());
      return userId ? [{ id: row.id, userId, slug: row.slug }] : [];
    });
  const rows = withUser([...arrived.rows, ...opened.rows]);

  const fresh = unhandled(rows, handledBefore);
  const decidedNow = withUser(marked);
  const listed = await fetchListed([...fresh, ...decidedNow]);
  const isListed = (row: Gain) => listed.has(`${row.userId}:${row.slug}`);
  const named = fresh.filter(isListed);
  return {
    gains: [...named, ...decidedNow.filter(isListed)],
    handled: stillHandled(rows, handledBefore, named),
  };
}

async function fetchMarked(userIds: string[], addresses: SQL, { from, until }: Span) {
  if (from >= until) return [];
  const { rows: wanted } = await db.execute<{ slug: string }>(sql`
    SELECT DISTINCT e.collection_slug AS slug
    FROM list_entries e
    JOIN lists l ON l.id = e.list_id
    WHERE e.version IS NOT NULL
      AND l.list_type = 'want'
      AND l.user_id = ANY(${sql.param(userIds)}::text[])
  `);
  if (wanted.length === 0) return [];
  const { rows } = await indexer.execute<ObjektChange>(sql`
    SELECT o.id, o.owner, c.slug
    FROM objekt o
    JOIN collection c ON c.id = o.collection_id
    WHERE o.minted_at >= ${new Date(from).toISOString()}
      AND o.minted_at < ${new Date(until).toISOString()}
      AND c.slug = ANY(${sql.param(wanted.map((row) => row.slug))}::text[])
      AND o.owner = ANY(${addresses})
  `);
  return rows;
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
