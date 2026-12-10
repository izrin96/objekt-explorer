import { publishActivity } from "@repo/api/realtime";
import { enrichTransfers, type TransferData } from "@repo/api/services/activity/batch";
import { createSubscriber } from "@repo/lib/server/redis-subscriber";

import { log } from "../lib/log";
import { createRecentTransfers } from "../lib/recent-transfers";
import { whileLeader } from "../lib/redis-lock";

const relayLog = log("activity-relay");

export function relayActivity() {
  return whileLeader("worker:lock:activity-relay", { ttlMs: 30_000, label: "activity-relay" }, () =>
    subscribeActivity(),
  );
}

async function subscribeActivity() {
  const subscriber = createSubscriber(process.env.REDIS_URL, "Activity Relay");
  const fresh = createRecentTransfers(10 * 60 * 1000);
  try {
    await subscriber.subscribe("transfers", async (message) => {
      try {
        const transfers = fresh(JSON.parse(message) as TransferData[]);
        if (transfers.length === 0) return;
        await publishActivity(await enrichTransfers(transfers));
      } catch (error) {
        relayLog.error("Failed to relay transfers:", error);
      }
    });
  } catch (error) {
    subscriber.close();
    throw error;
  }
  return () => subscriber.close();
}
