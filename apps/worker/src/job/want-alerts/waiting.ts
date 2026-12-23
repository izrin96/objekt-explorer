import { db, type Tx } from "@repo/db";
import { sql } from "drizzle-orm";

import { chunks } from "../../lib/array";
import { type Couple, groupOf, type Owed } from "../../lib/want-alert-changes";
import type { Match, Waiting } from "../../lib/want-alert-match";
import { WAIT_MS } from "../../lib/want-alert-state";
import type { Due } from "./pairs";

const WRITE_CHUNK = 5000;

const cutoff = (nowMs: number) => new Date(nowMs - WAIT_MS).toISOString();

export type WaitingPeople = {
  people: ReadonlySet<string>;
  recipients: ReadonlySet<string>;
  matches: number;
  oldestMs: number | null;
};

export async function loadWaitingPeople(nowMs: number): Promise<WaitingPeople> {
  const { rows } = await db.execute<{
    recipient_id: string;
    partner_id: string;
    matches: number;
    oldest_ms: string;
  }>(sql`
    SELECT recipient_id, partner_id, count(*)::int AS matches,
      (extract(epoch FROM min(since)) * 1000)::bigint AS oldest_ms
    FROM want_alert_waiting
    WHERE since > ${cutoff(nowMs)}
    GROUP BY recipient_id, partner_id
  `);
  return {
    people: new Set(rows.flatMap((row) => [row.recipient_id, row.partner_id])),
    recipients: new Set(rows.map((row) => row.recipient_id)),
    matches: rows.reduce((sum, row) => sum + row.matches, 0),
    oldestMs: rows.length === 0 ? null : Math.min(...rows.map((row) => Number(row.oldest_ms))),
  };
}

export async function loadDue(
  nowMs: number,
  { recipients }: WaitingPeople,
  why: {
    changed: ReadonlySet<string>;
    touched: readonly Couple[];
    owed: readonly Owed[];
    groups: ReadonlySet<number>;
  },
): Promise<Due[]> {
  const inGroup = [...recipients].filter((userId) => why.groups.has(groupOf(userId)));
  const { rows } = await db.execute<{ entry_id: number; list_id: number; for_alert: boolean }>(sql`
    SELECT entry_id, list_id, for_alert
    FROM want_alert_waiting
    WHERE since > ${cutoff(nowMs)}
      AND (
        recipient_id = ANY(${sql.param([...new Set([...why.changed, ...inGroup])])}::text[])
        OR partner_id = ANY(${sql.param([...why.changed])}::text[])
        OR (recipient_id, partner_id) IN (
          SELECT * FROM unnest(
            ${sql.param(why.touched.map(([recipientId]) => recipientId))}::text[],
            ${sql.param(why.touched.map(([, partnerId]) => partnerId))}::text[]
          )
        )
        OR (list_id, partner_id) IN (
          SELECT * FROM unnest(
            ${sql.param(why.owed.map(([listId]) => listId))}::int[],
            ${sql.param(why.owed.map(([, partnerId]) => partnerId))}::text[]
          )
        )
      )
  `);
  return rows.map((row) => ({
    entryId: row.entry_id,
    listId: row.list_id,
    forAlert: row.for_alert,
  }));
}

export type WaitingChange = {
  settled: Match[];
  added: Waiting[];
  /** on a list newly on Trade, whose entries count as new, so their wait starts again */
  renewed: Waiting[];
  /** from before this table: waiting since the entry was added */
  seeded: Waiting[];
};

export const noWaiting: WaitingChange = { settled: [], added: [], renewed: [], seeded: [] };

const rowsOf = (rows: readonly Waiting[]) => sql`unnest(
  ${sql.param(rows.map((row) => row.entryId))}::int[],
  ${sql.param(rows.map((row) => row.listId))}::int[],
  ${sql.param(rows.map((row) => row.recipientId))}::text[],
  ${sql.param(rows.map((row) => row.partnerId))}::text[],
  ${sql.param(rows.map((row) => row.forAlert))}::boolean[]
) AS w(entry_id, list_id, recipient_id, partner_id, for_alert)`;

const insertInto = sql`INSERT INTO want_alert_waiting
  (entry_id, list_id, recipient_id, partner_id, for_alert, since)`;

export async function writeWaiting(tx: Tx, change: WaitingChange, now: Date) {
  const at = now.toISOString();
  await tx.execute(sql`DELETE FROM want_alert_waiting WHERE since <= ${cutoff(now.getTime())}`);
  for (const chunk of chunks(change.settled, WRITE_CHUNK)) {
    await tx.execute(sql`
      DELETE FROM want_alert_waiting gone
      USING unnest(
        ${sql.param(chunk.map((match) => match.entryId))}::int[],
        ${sql.param(chunk.map((match) => match.listId))}::int[]
      ) AS s(entry_id, list_id)
      WHERE gone.entry_id = s.entry_id AND gone.list_id = s.list_id
    `);
  }
  for (const chunk of chunks(change.added, WRITE_CHUNK)) {
    await tx.execute(sql`
      ${insertInto} SELECT w.*, ${at}::timestamptz FROM ${rowsOf(chunk)}
      ON CONFLICT (entry_id, list_id) DO UPDATE SET for_alert = true
        WHERE excluded.for_alert AND NOT want_alert_waiting.for_alert
    `);
  }
  for (const chunk of chunks(change.renewed, WRITE_CHUNK)) {
    await tx.execute(sql`
      ${insertInto} SELECT w.*, ${at}::timestamptz FROM ${rowsOf(chunk)}
      ON CONFLICT (entry_id, list_id)
      DO UPDATE SET since = excluded.since, for_alert = excluded.for_alert
    `);
  }
  for (const chunk of chunks(change.seeded, WRITE_CHUNK)) {
    await tx.execute(sql`
      ${insertInto} SELECT w.*, e.created_at
      FROM ${rowsOf(chunk)}
      JOIN list_entries e ON e.id = w.entry_id
      ON CONFLICT DO NOTHING
    `);
  }
}
