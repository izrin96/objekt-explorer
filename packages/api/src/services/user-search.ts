import { search } from "@repo/cosmo/server/user";
import type { CosmoSearchResult } from "@repo/cosmo/types/user";
import { db } from "@repo/db";
import { userAddress } from "@repo/db/schema";
import { cacheableUsers } from "@repo/lib/address-change";
import { cacheUsers } from "@repo/lib/server/user";
import { desc, inArray, sql } from "drizzle-orm";

import { getCache, globalRateLimited, ipRateLimited } from "./redis";
import { getAccessToken } from "./token";

const emptyResult: CosmoSearchResult = { hasNext: false, nextStartAfter: null, results: [] };

const RESULT_TTL_SECONDS = 60;
const COSMO_SEARCHES_PER_MINUTE = 300;

async function isUserSearchLimited(headers: Headers): Promise<boolean> {
  const [minute, burst] = await Promise.all([
    ipRateLimited("user-search", headers, 20, 60),
    ipRateLimited("user-search-burst", headers, 5, 5),
  ]);
  return minute || burst;
}

const OVER_GLOBAL_LIMIT = new Error("Cosmo user search over its global limit");

async function searchCosmo(query: string): Promise<CosmoSearchResult> {
  if (await globalRateLimited("user-search", COSMO_SEARCHES_PER_MINUTE, 60)) {
    throw OVER_GLOBAL_LIMIT;
  }

  const accessToken = await getAccessToken();

  const results = await search(accessToken.accessToken, query);

  const validUsers = results.results.filter((u) => !!u.nickname);

  if (validUsers.length > 0) void cacheFound(validUsers);

  return { ...results, results: validUsers };
}

async function cacheFound(found: CosmoSearchResult["results"]) {
  try {
    const holders = await db
      .select({
        nickname: userAddress.nickname,
        address: userAddress.address,
        cosmoId: userAddress.cosmoId,
      })
      .from(userAddress)
      .where(
        inArray(
          userAddress.nickname,
          found.map((u) => u.nickname),
        ),
      );

    await cacheUsers(
      cacheableUsers(found, holders).map((u) => ({
        nickname: u.nickname,
        address: u.address,
        cosmoId: u.id,
      })),
      { waitForLock: false },
    );
  } catch (err) {
    console.error("Caching searched users failed:", err);
  }
}

/**
 * Cosmo's user search. A caller over its own limit, or Cosmo failing or over its global limit,
 * gets the nicknames cached here instead; the search itself is never refused.
 */
export async function searchUsers(query: string, headers: Headers): Promise<CosmoSearchResult> {
  if (query.length < 1) return emptyResult;

  if (!(await isUserSearchLimited(headers))) {
    try {
      return await getCache(`user-search-result:${query.toLowerCase()}`, RESULT_TTL_SECONDS, () =>
        searchCosmo(query),
      );
    } catch (err) {
      if (err !== OVER_GLOBAL_LIMIT) console.error("Cosmo user search failed:", err);
    }
  }

  return getCache(`user-search-fallback:${query.toLowerCase()}`, RESULT_TTL_SECONDS, () =>
    searchStoredUsers(query),
  );
}

async function searchStoredUsers(query: string): Promise<CosmoSearchResult> {
  const escapedQuery = query.replace(/[\\%_]/g, "\\$&");
  const users = await db
    .selectDistinctOn([userAddress.nickname], {
      cosmoId: userAddress.cosmoId,
      nickname: userAddress.nickname,
      address: userAddress.address,
    })
    .from(userAddress)
    // the expression `user_address_nickname_prefix_idx` indexes; a citext LIKE scans every row
    .where(sql`lower(${userAddress.nickname}::text) LIKE lower(${escapedQuery}) || '%'`)
    .orderBy(userAddress.nickname, desc(userAddress.id))
    .limit(100);

  return {
    hasNext: false,
    nextStartAfter: null,
    results: users.map((a) => ({
      id: a.cosmoId ?? 0,
      nickname: a.nickname!,
      address: a.address,
      profileImageUrl: "",
      userProfiles: [],
    })),
  };
}
