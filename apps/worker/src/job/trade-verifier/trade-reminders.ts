import {
  payeeOf,
  remindedParties,
  suggestFirstSender,
  type TradeParty,
} from "@repo/api/lib/offer-rules";
import { REMIND_AFTER_HOURS } from "@repo/api/schemas/offer";
import { partyNames, writeNotes } from "@repo/api/services/offer/notes";
import { legCopies, type SettledTrade } from "@repo/api/services/offer/verify";
import { readTradeParties } from "@repo/api/services/reputation-read";
import { db, type Tx } from "@repo/db";
import { offer, trade, tradeCancelRequest, tradeLeg } from "@repo/db/schema";
import { and, eq, inArray, isNull, lte, sql } from "drizzle-orm";

import { partiesOwingBoth } from "../../lib/both-owe";
import type { Publish } from "../../lib/trade-publish";
import { lockTrade } from "./locked-trade";
import type { RunSkips } from "./run-skips";

const REMIND_AFTER = sql`make_interval(hours => ${REMIND_AFTER_HOURS})`;

type Parties = Map<string, TradeParty>;

async function readPartiesOwingBoth(tradeIds: number[]) {
  if (tradeIds.length === 0) return new Map<number, string[]>();
  return partiesOwingBoth(
    await db
      .selectDistinct({ tradeId: tradeLeg.tradeId, userId: tradeLeg.fromUserId })
      .from(tradeLeg)
      .where(
        and(
          inArray(tradeLeg.tradeId, tradeIds),
          eq(tradeLeg.open, true),
          isNull(tradeLeg.verifiedAt),
        ),
      ),
  );
}

async function readReminder(tx: Tx, settled: SettledTrade, parties: Parties) {
  const { tradeId, userA, userB } = settled;
  const rows = await tx
    .select({
      id: tradeLeg.id,
      fromUserId: tradeLeg.fromUserId,
      open: tradeLeg.open,
      verifiedAt: tradeLeg.verifiedAt,
      untransferableAt: tradeLeg.untransferableAt,
    })
    .from(tradeLeg)
    .where(eq(tradeLeg.tradeId, tradeId));
  const [request] = await tx
    .select({ askedBy: tradeCancelRequest.askedBy })
    .from(tradeCancelRequest)
    .where(and(eq(tradeCancelRequest.tradeId, tradeId), eq(tradeCancelRequest.status, "pending")));
  const [money] = await tx
    .select({ topupPayer: offer.topupPayer })
    .from(offer)
    .where(eq(offer.id, settled.offerId));
  const copies = await legCopies(
    tx,
    rows.map((leg) => leg.id),
  );
  const pending = new Set(copies.filter((c) => c.status === "pending").map((c) => c.legId));
  const legs = rows.map((leg) => ({
    fromUserId: leg.fromUserId,
    open: leg.open,
    verifiedAt: leg.verifiedAt,
    stuck: leg.untransferableAt !== null,
    copyPending: pending.has(leg.id),
  }));
  const first =
    parties.has(userA) && parties.has(userB) ? suggestFirstSender(settled, legs, parties) : null;
  return {
    due: remindedParties(settled, legs, request?.askedBy ?? null, first),
    payee: payeeOf({ sender: userA, recipient: userB }, money?.topupPayer ?? null),
    progress: {
      verified: legs.filter((leg) => leg.verifiedAt !== null).length,
      total: legs.length,
    },
  };
}

async function remind(tx: Tx, tradeId: number, parties: Parties): Promise<Publish | null> {
  const settled = await lockTrade(tx, tradeId);
  if (!settled) return null;
  const { due, payee, progress } = await readReminder(tx, settled, parties);
  if (due.length === 0) return null;
  const marked = await tx
    .update(trade)
    .set({ remindedAt: sql`now()` })
    .where(and(eq(trade.id, tradeId), isNull(trade.remindedAt)))
    .returning({ id: trade.id });
  if (marked.length === 0) return null;

  const { userA, userB, offerId, conversationId } = settled;
  const name = await partyNames([userA, userB], tx);
  const notified = await writeNotes(
    tx,
    due.map((userId) => ({
      type: "trade" as const,
      userId,
      payload: {
        tradeId,
        offerId,
        conversationId,
        event: "reminder" as const,
        reason: null,
        progress,
        partner: name(userId === userA ? userB : userA),
        ...(userId === payee ? { agreePayment: true } : {}),
      },
    })),
  );
  return { notified, conversations: [] };
}

/** A trade in which it is nobody's turn stays unmarked, so a later run reminds once it is. */
export async function remindStalls(seenUntil: string | null, skips: RunSkips): Promise<Publish[]> {
  if (seenUntil === null) return [];
  const stalled = await db
    .select({ id: trade.id })
    .from(trade)
    .where(
      and(
        eq(trade.status, "in_progress"),
        isNull(trade.remindedAt),
        lte(trade.acceptedAt, sql`${seenUntil}::timestamptz - ${REMIND_AFTER}`),
      ),
    );
  const ids = stalled.map((row) => row.id).filter((id) => !skips.has(id));
  const owingBoth = await readPartiesOwingBoth(ids);
  const publishes: Publish[] = [];
  for (const id of ids) {
    const publish = await skips.step(id, async () => {
      const parties = await readTradeParties(owingBoth.get(id) ?? []);
      return db.transaction((tx) => remind(tx, id, parties));
    });
    if (publish) publishes.push(publish);
  }
  return publishes;
}
