import { FEED_CANDIDATE_LIMIT, oneWayPeople, toRanked } from "../../../lib/trade-rank";
import { getCache, readCache } from "../../redis";
import { recountPartners, type Sides, tradeCacheScope } from "./index";

const PEOPLE_TTL_SECONDS = 300;

type OneWayPeople = Awaited<ReturnType<typeof getOneWayPeople>>;

const cacheKey = (userId: string, scope: string, sides: Sides) =>
  `trade:oneway-people:10:${userId}:${scope}:${sides.listId ?? "all"}`;

export async function getOneWayPeople(userId: string, sides: Sides) {
  const scope = await tradeCacheScope(userId);
  return getCache(cacheKey(userId, scope, sides), PEOPLE_TTL_SECONDS, async () => {
    const { recounted } = await recountPartners(userId, sides, "all", {
      limit: FEED_CANDIDATE_LIMIT,
    });
    return oneWayPeople(recounted.map(toRanked));
  });
}

export function cachedOneWayPeople(userId: string, scope: string, sides: Sides) {
  return readCache<OneWayPeople>(cacheKey(userId, scope, sides));
}
