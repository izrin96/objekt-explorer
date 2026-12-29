import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { userAddress } from "@repo/db/schema";
import { asc, inArray, sql } from "drizzle-orm";

import { type CopyPair, type HeldObjekt, type Holdings, copyKey } from "../../../lib/trade-rank";

type AddressRow = {
  userId: string | null;
  address: string;
  nickname: string | null;
  isDefault: boolean;
};

// async, so callers share one Promise: a bare drizzle builder runs its query again on each `.then`
export async function fetchAddresses(userIds: string[]): Promise<AddressRow[]> {
  if (userIds.length === 0) return [];
  return db
    .select({
      userId: userAddress.userId,
      address: userAddress.address,
      nickname: userAddress.nickname,
      isDefault: userAddress.isDefault,
    })
    .from(userAddress)
    .where(inArray(userAddress.userId, userIds))
    .orderBy(sql`${userAddress.linkedAt} ASC NULLS LAST`, asc(userAddress.id));
}

type HoldingRow = {
  owner: string;
  key: string;
  transferable: boolean;
  token: boolean;
  minted_at: number | null;
};

/** The copies of exactly these (address, collection) pairs (`copyPairsOf`), and these tokens' owners. */
export async function fetchHoldings(
  tokenIds: string[],
  pairs: readonly CopyPair[],
): Promise<Holdings> {
  const objekts = new Map<string, HeldObjekt>();
  const copies = new Map<string, boolean>();
  if (tokenIds.length === 0 && pairs.length === 0) return { objekts, copies };

  const result = await indexer.execute<HoldingRow>(sql`
    SELECT p.owner, p.slug AS key, bool_or(o.transferable) AS transferable, false AS token,
      NULL::float8 AS minted_at
    FROM unnest(
      ${sql.param(pairs.map((pair) => pair.owner))}::text[],
      ${sql.param(pairs.map((pair) => pair.slug))}::text[]
    ) AS p(owner, slug)
    JOIN collection c ON c.slug = p.slug
    JOIN objekt o ON o.owner = p.owner AND o.collection_id = c.id
    GROUP BY p.owner, p.slug
    UNION ALL
    SELECT owner, id, transferable, true, (extract(epoch FROM minted_at) * 1000)::float8 FROM objekt
    WHERE id = ANY(${sql.param(tokenIds)}::varchar[])
  `);

  for (const row of result.rows) {
    const owner = row.owner.toLowerCase();
    if (row.token) {
      const mintedAt = row.minted_at ?? undefined;
      objekts.set(row.key, { owner, transferable: row.transferable, mintedAt });
    } else copies.set(copyKey(owner, row.key), row.transferable);
  }
  return { objekts, copies };
}
