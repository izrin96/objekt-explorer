import { db } from "@repo/db";
import { offer, trade, tradeLeg, tradeSubstitute } from "@repo/db/schema";
import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";

import { hasUnshownDelivery, legsAlike } from "../../lib/trade-match";
import { removeReceived } from "../list/received";
import { forgetReputation } from "../reputation";
import { refuseOffer } from "./core";
import { partyNames, writeNotes } from "./notes";
import { partyTo, receiverLegColumns, receiverOnly } from "./receiver";
import { publishTouched } from "./state";
import { lockTradeRow } from "./trade-row";
import { stillBehindAfterWait } from "./trades";
import { finishSettle, loadOpenLegs, matchOpenLegs, recordedCopies } from "./verify";

async function findLeg(legId: number, me: string) {
  const [row] = await db
    .select(receiverLegColumns)
    .from(tradeLeg)
    .innerJoin(trade, eq(trade.id, tradeLeg.tradeId))
    .innerJoin(offer, eq(offer.id, trade.offerId))
    .where(and(eq(tradeLeg.id, legId), partyTo(me)));
  return receiverOnly(row, me);
}

async function lookForDelivery(giverId: string, legId: number) {
  const refuseIfArrived = async () => {
    const legs = await loadOpenLegs([giverId]);
    const alike = legsAlike(legs, legId);
    if (alike.length === 0) return alike;
    const [matched, recorded] = await Promise.all([
      matchOpenLegs(legs, null),
      recordedCopies(alike.map((leg) => leg.id)),
    ]);
    if (hasUnshownDelivery(alike, matched, recorded)) refuseOffer("delivery_arrived");
    return alike;
  };
  const alike = await refuseIfArrived();
  if (alike.length === 0) return alike;
  if (await stillBehindAfterWait(alike)) refuseOffer("indexer_behind");
  await refuseIfArrived();
  return alike;
}

/**
 * The receiver closes a waiting leg by hand, with no transfer behind it. Under the trade's row
 * lock, the lock the verifier settles under, so a run that verifies or breaks the same leg
 * either finished first (the leg reads closed) or waits for this.
 */
export async function confirmLeg(me: string, legId: number) {
  const found = await findLeg(legId, me);
  const parties = [found.userA, found.userB];
  const [alike, name] = await Promise.all([
    lookForDelivery(found.giverId, legId),
    partyNames(parties),
  ]);

  const settled = await db.transaction(async (tx) => {
    if ((await lockTradeRow(tx, found.tradeId)) !== "in_progress") refuseOffer("trade_ended");
    const legs = await tx
      .select({ id: tradeLeg.id, open: tradeLeg.open, verifiedAt: tradeLeg.verifiedAt })
      .from(tradeLeg)
      .where(eq(tradeLeg.tradeId, found.tradeId));
    const leg = legs.find((row) => row.id === legId);
    if (!leg?.open) refuseOffer("leg_closed");
    const [copy] = await tx
      .select({ id: tradeSubstitute.id })
      .from(tradeSubstitute)
      .where(and(eq(tradeSubstitute.tradeLegId, legId), eq(tradeSubstitute.status, "pending")))
      .limit(1);
    if (copy) refuseOffer("copy_pending");
    // the verifier may have given the delivery to another of these legs during the look
    const [arrived] = await tx
      .select({ id: tradeLeg.id })
      .from(tradeLeg)
      .where(
        and(
          inArray(
            tradeLeg.id,
            alike.map((row) => row.id),
          ),
          isNotNull(tradeLeg.txHash),
        ),
      )
      .limit(1);
    if (arrived) refuseOffer("delivery_arrived");

    const [closed] = await tx
      .update(tradeLeg)
      .set({ open: false, verifiedAt: sql`now()`, confirmedAt: sql`now()` })
      .where(eq(tradeLeg.id, legId))
      .returning({ at: tradeLeg.confirmedAt });
    await removeReceived(tx, [legId]);

    const progress = {
      alreadyVerified: legs.filter((row) => row.verifiedAt !== null).length,
      verified: 1,
      total: legs.length,
    };
    const result = await finishSettle(
      tx,
      found,
      legs
        .filter((row) => row.open)
        .map((row) =>
          row.id === legId
            ? {
                kind: "verified" as const,
                transferId: "",
                txHash: "",
                objektId: "",
                at: closed!.at!,
              }
            : { kind: "pending" as const },
        ),
      progress,
      name,
      { noteLegs: false },
    );
    if (result.ended) return result;

    const notified = await writeNotes(tx, [
      {
        type: "trade",
        userId: found.giverId,
        payload: {
          tradeId: found.tradeId,
          offerId: found.offerId,
          conversationId: found.conversationId,
          event: "leg_confirmed",
          reason: null,
          progress: { verified: progress.alreadyVerified + 1, total: progress.total },
          partner: name(me),
        },
      },
    ]);
    return { ...result, notified };
  });

  await Promise.all([
    forgetReputation(settled.reputations),
    publishTouched([{ conversationId: found.conversationId, userIds: parties }], settled.notified),
  ]);
}
