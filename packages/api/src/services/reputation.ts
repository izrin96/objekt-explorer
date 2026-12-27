import { unique } from "../lib/unique";
import { type Reputation, reputationKey, reputationSchema } from "../schemas/reputation";
import { redis, redisFailOpen } from "./redis";
import { computeReputation } from "./reputation-read";

const TTL_SECONDS = 600;

function parseJson(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

/** Cached per user for 10 minutes; the verifier and `offer.rate` delete the key on change. */
export async function reputationOf(userIds: string[]): Promise<Map<string, Reputation>> {
  const ids = unique(userIds);
  const found = new Map<string, Reputation>();
  if (ids.length === 0) return found;

  const cached =
    ((await redisFailOpen("reputation", () => redis.send("MGET", ids.map(reputationKey)))) as
      | (string | null)[]
      | null) ?? [];
  const missing: string[] = [];
  ids.forEach((id, i) => {
    const parsed = cached[i] ? reputationSchema.safeParse(parseJson(cached[i])) : null;
    if (parsed?.success) found.set(id, parsed.data);
    else missing.push(id);
  });
  if (missing.length === 0) return found;

  const fresh = await computeReputation(missing);
  await Promise.all(
    [...fresh].map(([id, reputation]) =>
      redisFailOpen("reputation", () =>
        redis.set(reputationKey(id), JSON.stringify(reputation), "EX", TTL_SECONDS),
      ),
    ),
  );
  for (const [id, reputation] of fresh) found.set(id, reputation);
  return found;
}

/** Runs after the write commits; a failed delete leaves the cached copy until its TTL. */
export async function forgetReputation(userIds: string[]) {
  if (userIds.length === 0) return;
  await redisFailOpen("reputation", () => redis.send("DEL", unique(userIds).map(reputationKey)));
}
