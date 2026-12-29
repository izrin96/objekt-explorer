import { publishUsers } from "@repo/api/realtime";
import { matchableList } from "@repo/api/services/trade/lists";
import { mutualPartnerIds } from "@repo/api/services/trade/matches/recount";
import { db } from "@repo/db";
import { lists } from "@repo/db/schema";
import { bumpTradeVersion } from "@repo/lib/server/list-touch";
import { and, eq, inArray, sql } from "drizzle-orm";

import { chunks, unique } from "../../lib/array";
import { heartbeat, log } from "../../lib/log";
import { redis } from "../../lib/redis";
import { versionsAskable } from "../../lib/reprint-db";
import {
  causeTally,
  coupleKey,
  dueGroups,
  fitTests,
  keepVersions,
  nextOwed,
  testKey,
} from "../../lib/want-alert-changes";
import {
  type Alert,
  alertTally,
  listProgress,
  matchId,
  matchOf,
  mutualKey,
  type MutualQuestion,
  mutualQuestions,
  selectAlerts,
  selectUnhides,
  settledOf,
  type Unhide,
  waitingOf,
} from "../../lib/want-alert-match";
import {
  decidedSpan,
  keepMarks,
  needsSeed,
  overlapFloor,
  type State,
} from "../../lib/want-alert-state";
import { readChanges, readReprintCursor, readVersions } from "./changes";
import { loadContext } from "./context";
import { fetchDuePairs, fetchPairs, type Pair, takeWhole } from "./pairs";
import { loadProgress } from "./progress";
import { recordRun } from "./record";
import { readSeed } from "./seed";
import { loadDue, loadWaitingPeople, noWaiting } from "./waiting";

const BATCH_SIZE = 5000;
const PAIR_LIMIT = 40_000;

const alertsLog = log("want-alerts");
const alertsBeat = heartbeat(alertsLog);

export async function sendWantAlerts() {
  const startedAt = performance.now();
  let lapAt = startedAt;
  const laps: string[] = [];
  const lap = (step: string) => {
    const now = performance.now();
    const ms = Math.round(now - lapAt);
    alertsBeat.max(`slowest ${step} ms`, ms);
    laps.push(`${step} ${ms}`);
    lapAt = now;
  };
  const {
    rows: [clock],
  } = await db.execute<{ now_ms: string; max_id: number | null }>(
    sql`SELECT (extract(epoch FROM now()) * 1000)::bigint AS now_ms, max(id) AS max_id FROM list_entries`,
  );
  const nowMs = Number(clock?.now_ms);
  const maxId = clock?.max_id ?? 0;

  const discoverable = await db
    .select({ id: lists.id })
    .from(lists)
    .where(and(eq(lists.discoverable, true), matchableList));

  const progress = await loadProgress();
  if (progress.kind === "unreadable") {
    alertsLog.error("Stored progress unreadable; leaving it as it is");
    return;
  }

  if (progress.kind === "first") {
    await recordRun([], new Map(), [], noWaiting, new Date(nowMs), {
      cursor: maxId,
      state: {
        discoverable: discoverable.map((list) => list.id),
        marks: [[nowMs, maxId]],
        versions: {},
      },
      first: true,
    });
    alertsLog.info(`Cursor set to ${maxId} (first run)`);
    return;
  }

  const { cursor, state } = progress;
  const floor = overlapFloor(state.marks, cursor);

  // before any read of `objekt_variant`: the reprint job writes its rows first and its cursor after,
  // so read the other way round a copy marked in between would pass for an original
  const decided = decidedSpan(state.decidedUntil, await readReprintCursor());
  const waiting = await loadWaitingPeople(nowMs);
  const changes = await readChanges(
    state,
    waiting,
    state.marks.at(-1)?.[0] ?? nowMs,
    nowMs,
    floor,
    decided,
  );
  const pass = dueGroups(state.step, nowMs);
  const owed = state.owed ?? [];

  const {
    rows: [batch],
  } = await db.execute<{ last_id: number | null }>(sql`
    SELECT max(id) AS last_id FROM (
      SELECT id FROM list_entries WHERE id > ${cursor} ORDER BY id LIMIT ${BATCH_SIZE}
    ) b
  `);
  const batchEnd = batch?.last_id ?? cursor;

  const known = new Set(state.discoverable);
  const pending = discoverable.map((list) => list.id).filter((id) => !known.has(id));
  const storedProgress = new Map(state.progress ?? []);

  const overlap = await fetchPairs({
    where: sql`e.id > ${floor} AND e.id <= ${cursor}`,
    order: "entry",
    limit: null,
    newLists: pending,
    skipWaiting: true,
  });

  const fresh = await takeWhole({
    where: sql`e.id > ${cursor} AND e.id <= ${batchEnd}`,
    order: "entry",
    limit: PAIR_LIMIT,
    newLists: pending,
  });
  const nextCursor = fresh.complete ? batchEnd : (fresh.taken.at(-1)?.entryId ?? cursor);

  const afterProgress = storedProgress.size
    ? sql`AND e.id > coalesce((
        SELECT n.after FROM unnest(
          ${sql.param([...storedProgress.keys()])}::int[], ${sql.param([...storedProgress.values()])}::int[]
        ) AS n(list_id, after) WHERE n.list_id = e.list_id
      ), 0)`
    : sql``;
  const newLists =
    pending.length === 0
      ? { complete: true, taken: [] as Pair[] }
      : await takeWhole({
          where: sql`e.list_id = ANY(${sql.param(pending)}::int[]) AND e.id <= ${floor} ${afterProgress}`,
          order: "list",
          limit: Math.max(PAIR_LIMIT - fresh.taken.length, 0),
          newLists: pending,
        });
  const resume = listProgress(pending, storedProgress, newLists.taken, newLists.complete);

  const due = await loadDue(nowMs, waiting, {
    changed: changes.changed,
    touched: changes.touched,
    owed,
    groups: pass.groups,
  });
  const seed = await readSeed(state, cursor, nowMs);

  const newPairs = [...overlap, ...fresh.taken, ...newLists.taken];
  const readAsNew = new Set(newPairs.map((pair) => matchId(matchOf(pair))));
  const duePairs = (await fetchDuePairs(due)).filter(
    (pair) => !readAsNew.has(matchId(matchOf(pair))),
  );
  const pairs = [...newPairs, ...duePairs].toSorted((a, b) => b.entryId - a.entryId);

  const versions = new Map(changes.read?.versions);
  const ruleVersions = new Map(changes.read?.ruleVersions);
  const owners = await ownersOf([...newPairs, ...seed.pairs]);
  const met = owners.filter((userId) => !waiting.people.has(userId));
  const metRead = await readVersions(met);
  for (const [userId, version] of metRead?.versions ?? []) versions.set(userId, version);
  for (const [userId, version] of metRead?.ruleVersions ?? []) ruleVersions.set(userId, version);
  const unread = (changes.read ? 0 : waiting.people.size) + (metRead ? 0 : met.length);
  if (unread > 0) {
    alertsLog.warn(`Versions unreadable for ${unread} people`);
  }

  lap("reads");

  const context = pairs.length === 0 ? null : await loadContext(pairs, decided.until);
  const asks = context ? mutualQuestions(context) : [];
  const newRows = context ? waitingOf(context.lists, newPairs, []) : [];
  const tests = fitTests(asks, {
    owed,
    fresh: new Set(newRows.map((row) => testKey(row.listId, row.partnerId))),
    changed: changes.changed,
    touched: new Set(changes.touched.map((couple) => coupleKey(...couple))),
  });
  lap("context");
  const { mutual, failed } = await mutualPairs(tests.now, decided.until);
  lap("tests");
  if (failed.length > 0) {
    alertsLog.warn(`Can swap check failed for ${failed.length} lists; they go first next run`);
  }
  const { alerts, ...leftOut } = context ? selectAlerts(context, mutual) : nothingFound;
  const returning = context ? selectUnhides(context) : nothingFound;
  const copyVersions = await versionsAskable(
    unique(alerts.flatMap((alert) => alert.copies ?? [])),
    decided.until,
  );

  const renewedIds = new Set(newLists.taken.map((pair) => matchId(matchOf(pair))));
  const dueIds = new Set(duePairs.map((pair) => matchId(matchOf(pair))));
  const stillWaiting = context
    ? waitingOf(context.lists, forAlertOf(leftOut), forPostOf(returning))
    : [];
  const seeded = await seedRows(seed.pairs, decided.until);
  const untested = [...tests.later, ...failed];

  const stillWaits = [
    ...waiting.people,
    ...[...stillWaiting, ...seeded].flatMap((row) => [row.recipientId, row.partnerId]),
  ];
  const unfinished = new Set(pending.filter((id) => !resume.done.includes(id)));
  const next: State = {
    discoverable: discoverable.map((list) => list.id).filter((id) => !unfinished.has(id)),
    marks: keepMarks(state.marks, [nowMs, maxId]),
    progress: [...resume.progress],
    versions: keepVersions(state.versions ?? {}, versions, stillWaits),
    ruleVersions: keepVersions(state.ruleVersions ?? {}, ruleVersions, stillWaits),
    ruleFloor: changes.ruleFloor,
    alertsOff: changes.alertsOff,
    arrivals: changes.arrivals,
    owed: nextOwed(owed, untested),
    step: pass.step,
    seed: seed.next,
    decidedUntil: decided.until,
  };
  const { notified, steps, markedRead } = await recordRun(
    alerts,
    copyVersions,
    returning.unhides,
    {
      settled: context ? settledOf(context, alerts, returning.unhides, stillWaiting) : [],
      added: stillWaiting.filter(
        (row) => !dueIds.has(matchId(row)) && !renewedIds.has(matchId(row)),
      ),
      renewed: stillWaiting.filter((row) => renewedIds.has(matchId(row))),
      seeded,
    },
    new Date(nowMs),
    { cursor: nextCursor, state: next, first: false },
  );

  await bumpTradeVersion(redis, unique(returning.unhides.map((unhide) => unhide.userId)));
  await publishUsers(notified, { type: "notifications_changed" });
  lap("write");

  const sinceLast = Math.round((nowMs - (state.marks.at(-1)?.[0] ?? nowMs)) / 60_000);
  alertsBeat.count("runs");
  alertsBeat.count("pairs", pairs.length);
  alertsBeat.count("alerts", alerts.length);
  for (const [key, count] of Object.entries(alertTally(alerts))) alertsBeat.count(key, count);
  alertsBeat.count("list alerts made", steps.new);
  alertsBeat.count("list alerts returned", steps.return);
  alertsBeat.count("list alerts joined", steps.join);
  alertsBeat.count("list alerts quiet", steps.quiet);
  alertsBeat.count("older ones marked read", markedRead);
  alertsBeat.count("posts unhidden", returning.unhides.length);
  alertsBeat.count("can swap tests", tests.now.length);
  for (const [cause, count] of causeTally(tests.now)) alertsBeat.count(`tests ${cause}`, count);
  alertsBeat.count("tests failed", failed.length);
  alertsBeat.max("most tests carried over", untested.length);
  for (const [signal, people] of Object.entries(changes.signals)) {
    alertsBeat.count(`people changed by ${signal}`, people.length);
  }
  for (const [signal, { people, couples }] of Object.entries(changes.touches)) {
    alertsBeat.count(`people changed by ${signal}`, people);
    alertsBeat.count(`couples touched by ${signal}`, couples);
  }
  alertsBeat.count("matches read again", due.length);
  alertsBeat.count("pairs too new for a version", leftOut.undecided?.length ?? 0);
  alertsBeat.max("most matches waiting", waiting.matches);
  alertsBeat.max("oldest wait h", hoursSince(waiting.oldestMs, nowMs));
  alertsBeat.max("most behind", maxId - nextCursor);
  const tookMs = Math.round(performance.now() - startedAt);
  alertsBeat.max("slowest run ms", tookMs);
  const seeding =
    needsSeed(state) && seed.range
      ? `; waiting matches start from entries ${seed.range[0] + 1} to ${seed.range[1]}`
      : "";
  alertsLog.info(
    `${pairs.length} pairs, ${tests.now.length} Can swap tests, ${alerts.length} alerts, ${notified.length} users notified, ${returning.unhides.length} hidden posts brought back; cursor ${cursor} → ${nextCursor}; behind ${maxId - nextCursor}; took ${tookMs} ms (${laps.join(", ")}); since last run ${sinceLast} min; ${unfinished.size} lists to resume${seeding}`,
  );
  alertsBeat.flush();
}

type LeftOut = { unowned: Pair[]; notMutual: Pair[]; undecided?: Pair[] };

const nothingFound: LeftOut & { alerts: Alert[]; unhides: Unhide[] } = {
  alerts: [],
  unhides: [],
  unowned: [],
  notMutual: [],
};

const forAlertOf = ({ unowned, notMutual, undecided = [] }: LeftOut) => [
  ...unowned,
  ...notMutual,
  ...undecided,
];
const forPostOf = ({ unowned, undecided = [] }: Omit<LeftOut, "notMutual">) => [
  ...unowned,
  ...undecided,
];

const hoursSince = (ms: number | null, nowMs: number) =>
  ms === null ? 0 : Math.round((nowMs - ms) / 360_000) / 10;

async function ownersOf(pairs: Pair[]) {
  if (pairs.length === 0) return [];
  const listIds = unique(pairs.flatMap((pair) => [pair.offerListId, pair.wantListId]));
  const rows = await db
    .selectDistinct({ userId: lists.userId })
    .from(lists)
    .where(inArray(lists.id, listIds));
  return rows.map((row) => row.userId);
}

/** Nothing alerts here: a match that would pass at once and has not was silent for another reason. */
async function seedRows(pairs: Pair[], undecidedSince: number) {
  if (pairs.length === 0) return [];
  const context = await loadContext(pairs, undecidedSince);
  return waitingOf(
    context.lists,
    forAlertOf(selectAlerts(context)),
    forPostOf(selectUnhides(context)),
  );
}

const MUTUAL_CONCURRENCY = 4;

async function mutualPairs(asks: MutualQuestion[], undecidedSince: number) {
  const mutual = new Set<string>();
  const failed: MutualQuestion[] = [];
  for (const batch of chunks(asks, MUTUAL_CONCURRENCY)) {
    await Promise.all(
      batch.map(async (question) => {
        const { recipientId, list, partnerIds } = question;
        try {
          const partners = await mutualPartnerIds(
            recipientId,
            list.slug,
            [...partnerIds],
            undecidedSince,
          );
          for (const partnerId of partners) mutual.add(mutualKey(recipientId, list.id, partnerId));
        } catch (error) {
          failed.push(question);
          alertsLog.debug(`Can swap check failed for ${recipientId}`, error);
        }
      }),
    );
  }
  return { mutual, failed };
}
