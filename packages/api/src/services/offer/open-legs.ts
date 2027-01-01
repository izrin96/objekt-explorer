import { db } from "@repo/db";
import { trade, tradeLeg } from "@repo/db/schema";
import { and, eq } from "drizzle-orm";

import { openLegsView } from "../../lib/offer-open-legs";
import { readCollections } from "../list/entries";
import { assertProfileOwned } from "../profile";
import { fetchObjekts } from "./core";

/** What the caller's trades in progress will take from and bring to one of their profiles. */
export async function fetchOpenLegs(me: string, profileAddress: string) {
  const address = profileAddress.toLowerCase();
  await assertProfileOwned(address, me);

  const open = and(eq(tradeLeg.open, true), eq(trade.status, "in_progress"));
  const [giving, coming] = await Promise.all([
    db
      .select({
        slug: tradeLeg.collectionSlug,
        objektId: tradeLeg.objektId,
        fromAddresses: tradeLeg.fromAddresses,
      })
      .from(tradeLeg)
      .innerJoin(trade, eq(trade.id, tradeLeg.tradeId))
      .where(and(eq(tradeLeg.fromUserId, me), open)),
    db
      .select({
        slug: tradeLeg.collectionSlug,
        objektId: tradeLeg.objektId,
        toAddresses: tradeLeg.toAddresses,
        tradeId: trade.id,
        userA: trade.userA,
        userB: trade.userB,
        receiveA: trade.receiveA,
        receiveB: trade.receiveB,
      })
      .from(tradeLeg)
      .innerJoin(trade, eq(trade.id, tradeLeg.tradeId))
      .where(and(eq(tradeLeg.toUserId, me), open)),
  ]);

  const named = coming.filter((leg) => leg.objektId !== null);
  const [copies, { versioned }] = await Promise.all([
    fetchObjekts(named.map((leg) => leg.objektId!)),
    readCollections(named.map((leg) => leg.slug)),
  ]);

  return openLegsView({ me, address, giving, coming, copies, versioned });
}
