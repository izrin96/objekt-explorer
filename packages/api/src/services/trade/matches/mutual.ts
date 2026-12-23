import { FEED_CANDIDATE_LIMIT, mutualPeople, toRanked } from "../../../lib/trade-rank";
import { matchIndexOf, narrowViewer } from "../../../lib/trade-viewer";
import { getCache } from "../../redis";
import { countFeedOwners } from "../feed/query";
import { fetchViewer } from "../feed/viewer";
import { recountPartners, resolveCompareSides, type Sides, tradeCacheScope } from "./index";
import { cachedOneWayPeople } from "./one-way";

const COUNT_TTL_SECONDS = 60;
const PEOPLE_TTL_SECONDS = 300;

export async function getMutualPeople(userId: string, sides: Sides) {
  const scope = await tradeCacheScope(userId);
  const everyone = await cachedOneWayPeople(userId, scope, sides);
  return everyone ? mutualPeople(everyone) : rankMutualPeople(userId, scope, sides);
}

function rankMutualPeople(userId: string, scope: string, sides: Sides) {
  return getCache(
    `trade:mutual-people:13:${userId}:${scope}:${sides.listId ?? "all"}`,
    PEOPLE_TTL_SECONDS,
    async () => {
      const { recounted } = await recountPartners(userId, sides, "mutual", {
        limit: FEED_CANDIDATE_LIMIT,
      });
      return mutualPeople(recounted.map(toRanked));
    },
  );
}

/**
 * "Mutual N": the Mutual people for the compared lists who have a WTT post Mutual would list,
 * whatever artist or collection filter the viewer set. It reads the people Mutual reads.
 */
export async function mutualCount(userId: string, list: string | undefined) {
  const sides = await resolveCompareSides(userId, list, true);
  if (sides.haveListIds.length === 0 || sides.wantListIds.length === 0) return 0;
  const scope = await tradeCacheScope(userId);
  return getCache(
    `trade:mutual-count:11:${userId}:${scope}:${sides.listId ?? "all"}`,
    COUNT_TTL_SECONDS,
    async () => {
      const [mutual, viewer] = await Promise.all([
        getMutualPeople(userId, sides),
        fetchViewer(userId),
      ]);
      const people = mutual.map((partner) => partner.userId);
      return countFeedOwners(
        {
          viewerId: userId,
          type: "wtt",
          slugs: null,
          slug: null,
          matches: matchIndexOf(narrowViewer(viewer, sides)),
          skipHiddenPosts: true,
        },
        people,
      );
    },
  );
}
