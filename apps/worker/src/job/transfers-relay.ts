import { createSubscriber } from "@repo/lib/server/redis-subscriber";

import { log } from "../lib/log";
import { redis } from "../lib/redis";

const relayLog = log("transfers-relay");

export async function relayTransfers(sourceUrl: string) {
  if (sourceUrl === process.env.REDIS_URL) {
    throw new Error("TRANSFERS_RELAY_FROM is this worker's own REDIS_URL");
  }
  const subscriber = createSubscriber(sourceUrl, "Transfers Relay");
  await subscriber.subscribe("transfers", (message) => {
    redis
      .publish("transfers", message)
      .catch((error: unknown) => relayLog.error("Failed to publish:", error));
  });
  return () => subscriber.close();
}
