import { db } from "@repo/db";
import { trade, tradeLeg } from "@repo/db/schema";
import { eq } from "drizzle-orm";

import { canReceiveAt } from "../../lib/offer-receive-at";
import { refuseOffer } from "./core";
import { publishTouched } from "./state";
import { lockTradeRow } from "./trade-row";
import { findTrade } from "./trades";

export async function setReceiveAt(me: string, tradeId: number, address: string) {
  const row = await findTrade(tradeId, me);
  const chosen = address.toLowerCase();

  await db.transaction(async (tx) => {
    if ((await lockTradeRow(tx, tradeId)) !== "in_progress") refuseOffer("trade_ended");
    const legs = await tx
      .select({ toUserId: tradeLeg.toUserId, toAddresses: tradeLeg.toAddresses })
      .from(tradeLeg)
      .where(eq(tradeLeg.tradeId, tradeId));
    if (!canReceiveAt({ status: "in_progress", legs }, me, chosen)) refuseOffer("receive_profile");
    await tx
      .update(trade)
      .set(me === row.userA ? { receiveA: chosen } : { receiveB: chosen })
      .where(eq(trade.id, tradeId));
  });

  await publishTouched([{ conversationId: row.conversationId, userIds: [me, row.partnerId] }], []);
}
