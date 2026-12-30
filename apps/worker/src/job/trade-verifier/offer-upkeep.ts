import { type OfferRef, offerNotes } from "@repo/api/lib/offer-notes";
import { type HeldItem, itemStillHeld, type SeenTransfer } from "@repo/api/lib/offer-rules";
import { markItems } from "@repo/api/services/offer/gone";
import { partyNames, writeNotes } from "@repo/api/services/offer/notes";
import { shownCopies } from "@repo/api/services/offer/verify";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { objekts, transfers } from "@repo/db/indexer/schema";
import { addressLinkEvent, offer } from "@repo/db/schema";
import { chunkMap } from "@repo/lib";
import { and, eq, gte, inArray, lte, type SQL, sql } from "drizzle-orm";

import { unique } from "../../lib/array";
import { earliest, toPublish } from "../../lib/offer-notes";
import {
  leftGiver,
  type LinkEvent,
  type SentItem,
  sentChanges,
  stuckItems,
} from "../../lib/offer-sent";
import { heldOffers } from "../../lib/pending-parties";
import type { Publish } from "../../lib/trade-publish";
import { readPendingAddresses } from "./pending";

const OWNER_BATCH = 500;

const offerRef = {
  id: offer.id,
  conversationId: offer.conversationId,
  fromUserId: offer.fromUserId,
  toUserId: offer.toUserId,
};

export async function offerUpkeep() {
  const expiring = await db
    .select(offerRef)
    .from(offer)
    .where(and(eq(offer.status, "open"), lte(offer.expiresAt, sql`now()`)));
  const publishes: Publish[] = [];
  let expired = 0;
  if (expiring.length > 0) {
    const name = await partyNames(expiring.flatMap((o) => [o.fromUserId, o.toUserId]));
    const publish = await db.transaction(async (tx) => {
      const rows = await tx
        .update(offer)
        .set({ status: "expired", respondedAt: sql`now()` })
        .where(
          and(
            inArray(
              offer.id,
              expiring.map((o) => o.id),
            ),
            eq(offer.status, "open"),
            lte(offer.expiresAt, sql`now()`),
          ),
        )
        .returning(offerRef);
      expired = rows.length;
      return toPublish(rows, await writeNotes(tx, offerNotes(rows, "expired", null, name)));
    });
    publishes.push(publish);
  }

  const held = await db.execute<{
    item_id: number;
    offer_id: number;
    conversation_id: number;
    from_user_id: string;
    to_user_id: string;
    marked: boolean;
    objekt_id: string;
    since: string;
    holders: string[];
    receivers: string[];
  }>(sql`
    SELECT i.id AS item_id, o.id AS offer_id, o.conversation_id, o.from_user_id, o.to_user_id,
      i.sent_at IS NOT NULL AS marked, i.objekt_id, coalesce(i.sent_at, o.created_at)::text AS since,
      ARRAY(
        SELECT lower(a.address) FROM user_address a
        WHERE a.user_id = CASE WHEN i.side = 'give' THEN o.from_user_id ELSE o.to_user_id END
      ) AS holders,
      ARRAY(
        SELECT lower(a.address) FROM user_address a
        WHERE a.user_id = CASE WHEN i.side = 'give' THEN o.to_user_id ELSE o.from_user_id END
      ) AS receivers
    FROM offer o
    JOIN offer_item i ON i.offer_id = o.id
    WHERE o.status = 'open' AND o.expires_at > now() AND i.objekt_id IS NOT NULL
  `);
  const watched = held.rows.map((row) => ({
    itemId: row.item_id,
    marked: row.marked,
    offer: {
      id: row.offer_id,
      conversationId: row.conversation_id,
      fromUserId: row.from_user_id,
      toUserId: row.to_user_id,
    },
    offerId: row.offer_id,
    objektId: row.objekt_id,
    holders: row.holders,
    receivers: row.receivers,
    since: row.since,
  }));
  const watchedObjekts = unique(watched.map((item) => item.objektId));
  const owners = await chunkMap(watchedObjekts, OWNER_BATCH, (ids) =>
    indexer
      .select({ id: objekts.id, owner: objekts.owner, transferable: objekts.transferable })
      .from(objekts)
      .where(inArray(objekts.id, ids)),
  );
  const ownerOf = new Map(owners.map((row) => [row.id, row.owner.toLowerCase()]));
  const untransferable = new Set(owners.flatMap((row) => (row.transferable ? [] : [row.id])));
  const onHold = heldOffers(await readPendingAddresses(), watched);
  const items = onHold.size === 0 ? watched : watched.filter((item) => !onHold.has(item.offerId));
  const sent = await sentToReceivers(
    items.filter((item) => {
      const owner = ownerOf.get(item.objektId);
      return owner !== undefined && item.receivers.includes(owner);
    }),
  );
  const moved = items.filter((item) => !itemStillHeld(item, ownerOf.get(item.objektId), sent));
  const movedSet = new Set(moved.map((item) => item.offerId));
  const stuck = stuckItems(
    items.filter((item) => !movedSet.has(item.offerId)),
    ownerOf,
    sent,
    untransferable,
  );
  const stuckSet = new Set(stuck.map((item) => item.offerId));

  const sentAway = await sentByGivers(moved);
  const left = leftGiver(moved, sentAway, await linkEventsSince(sentAway));
  const movedRun = await cancelOffers([...movedSet], "token_moved", left);
  const stuckRun = await cancelOffers([...stuckSet], "not_transferable", stuck);
  publishes.push(...movedRun.publishes, ...stuckRun.publishes);
  const offerOf = new Map(items.map((item) => [item.offerId, item.offer]));
  const sentRun = await applySent(
    sentChanges(items, ownerOf, sent, new Set([...movedSet, ...stuckSet])),
    offerOf,
  );
  if (sentRun.publish !== null) publishes.push(sentRun.publish);
  return {
    publishes,
    expired,
    moved: movedRun.cancelled + stuckRun.cancelled,
    sentChanged: sentRun.offers,
    held: onHold.size,
    watchedObjekts,
  };
}

async function applySent(
  { mark, clear }: ReturnType<typeof sentChanges>,
  offerOf: Map<number, OfferRef>,
) {
  if (mark.length === 0 && clear.length === 0) return { publish: null, offers: 0 };
  const changed = await db.transaction(async (tx) => {
    // An UPDATE that waited for a counter's clear re-checks the item but not the joined offer,
    // so without this lock it would mark an item the counter has just taken over.
    await tx
      .select({ id: offer.id })
      .from(offer)
      .where(inArray(offer.id, unique([...mark, ...clear].map((change) => change.offerId))))
      .orderBy(offer.id)
      .for("update");
    const ids: number[] = [];
    if (mark.length > 0) {
      const values = sql.join(
        mark.map((m) => sql`(${m.itemId}::int, ${m.at}::timestamptz)`),
        sql`, `,
      );
      const rows = await tx.execute<{ offer_id: number }>(sql`
        UPDATE offer_item i SET sent_at = v.at
        FROM (VALUES ${values}) AS v(id, at), offer o
        WHERE i.id = v.id AND o.id = i.offer_id AND o.status = 'open' AND i.sent_at IS NULL
        RETURNING i.offer_id
      `);
      ids.push(...rows.rows.map((row) => row.offer_id));
    }
    if (clear.length > 0) {
      const rows = await tx.execute<{ offer_id: number }>(sql`
        UPDATE offer_item i SET sent_at = NULL
        FROM offer o
        WHERE i.id = ANY(${sql.param(clear.map((c) => c.itemId))}::int[])
          AND o.id = i.offer_id AND o.status = 'open' AND i.sent_at IS NOT NULL
        RETURNING i.offer_id
      `);
      ids.push(...rows.rows.map((row) => row.offer_id));
    }
    return unique(ids).flatMap((id) => offerOf.get(id) ?? []);
  });
  return {
    publish: changed.length === 0 ? null : toPublish(changed, []),
    offers: changed.length,
  };
}

/** `named` are the items the cards and the notes name as what ended their offers. */
async function cancelOffers(
  ids: number[],
  reason: "token_moved" | "not_transferable",
  named: SentItem[],
) {
  if (ids.length === 0) return { publishes: [], cancelled: 0 };
  let cancelled = 0;
  const copyOf = await shownCopies(named.map((item) => item.objektId));
  const publish = await db.transaction(async (tx) => {
    const rows = await tx
      .update(offer)
      .set({ status: "cancelled", cancelReason: reason, respondedAt: sql`now()` })
      .where(and(inArray(offer.id, ids), eq(offer.status, "open")))
      .returning(offerRef);
    cancelled = rows.length;
    const gone = await markItems(
      tx,
      rows.map((o) => o.id),
      named.map((item) => item.itemId),
    );
    const name = await partyNames(
      rows.flatMap((o) => [o.fromUserId, o.toUserId]),
      tx,
    );
    const notes = offerNotes(rows, "cancelled", reason, name, { items: gone, copyOf });
    return toPublish(rows, await writeNotes(tx, notes));
  });
  return { publishes: [publish], cancelled };
}

const sentToReceivers = (items: HeldItem[]) =>
  transfersOf(items, inArray(transfers.to, unique(items.flatMap((item) => item.receivers))));

const sentByGivers = (items: HeldItem[]) =>
  transfersOf(items, inArray(transfers.from, unique(items.flatMap((item) => item.holders))));

async function linkEventsSince(sentAway: SeenTransfer[]): Promise<LinkEvent[]> {
  if (sentAway.length === 0) return [];
  const since = earliest(sentAway.map((t) => t.timestamp));
  return chunkMap(unique(sentAway.map((t) => t.to.toLowerCase())), OWNER_BATCH, (addresses) =>
    db
      .select({
        address: addressLinkEvent.address,
        userId: addressLinkEvent.userId,
        event: addressLinkEvent.event,
        at: addressLinkEvent.createdAt,
      })
      .from(addressLinkEvent)
      .where(
        and(inArray(addressLinkEvent.address, addresses), gte(addressLinkEvent.createdAt, since)),
      ),
  );
}

async function transfersOf(items: HeldItem[], where: SQL): Promise<SeenTransfer[]> {
  if (items.length === 0) return [];
  const since = earliest(items.map((item) => item.since));
  const rows = await chunkMap(unique(items.map((item) => item.objektId)), OWNER_BATCH, (ids) =>
    indexer
      .select({
        objektId: transfers.objektId,
        from: transfers.from,
        to: transfers.to,
        timestamp: transfers.timestamp,
      })
      .from(transfers)
      .where(and(inArray(transfers.objektId, ids), where, gte(transfers.timestamp, since))),
  );
  return rows.flatMap(({ objektId, from, to, timestamp }) =>
    objektId ? [{ objektId, from, to, timestamp }] : [],
  );
}
