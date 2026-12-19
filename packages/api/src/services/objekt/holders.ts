import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { Addresses } from "@repo/lib";
import { fetchPublicNicknames, fetchUserProfiles } from "@repo/lib/server/user";
import { and, count, eq, min, notInArray } from "drizzle-orm";
import type * as z from "zod";

import { type RankedHolder, type Ranking, rankHolders } from "../../lib/holder-ranking";
import type { HolderRow, HoldersOutput, holdersInputSchema } from "../../schemas/collections";
import { getCache } from "../redis";

const RANKING_TTL_SECONDS = 60;

function loadRanking(slug: string): Promise<Ranking> {
  return getCache(`holders:ranking:2:${slug}`, RANKING_TTL_SECONDS, () => computeRanking(slug));
}

async function computeRanking(slug: string): Promise<Ranking> {
  const rows = await indexer
    .select({
      owner: objekts.owner,
      copies: count(),
      lowestSerial: min(objekts.serial),
    })
    .from(objekts)
    .innerJoin(collections, eq(objekts.collectionId, collections.id))
    .where(
      and(eq(collections.slug, slug), notInArray(objekts.owner, [Addresses.SPIN, Addresses.NULL])),
    )
    .groupBy(objekts.owner);

  return rankHolders(rows);
}

function toRow(
  [address, copies, lowestSerial, rank]: RankedHolder,
  viewerAddresses: Set<string>,
  nicknameOf: (address: string) => string | undefined,
): HolderRow {
  return {
    rank,
    copies,
    lowestSerial,
    holder: { kind: "public", address, nickname: nicknameOf(address) ?? null },
    isViewer: viewerAddresses.has(address),
  };
}

export async function fetchHolders(
  input: z.output<typeof holdersInputSchema>,
  viewerId: string | undefined,
): Promise<HoldersOutput> {
  const [ranking, profiles] = await Promise.all([
    loadRanking(input.collectionSlug),
    viewerId ? fetchUserProfiles(viewerId) : [],
  ]);

  const viewerAddresses = new Set(profiles.map((profile) => profile.address.toLowerCase()));

  const page = ranking.holders.slice(input.offset, input.offset + input.limit);
  const own =
    input.offset === 0 && viewerAddresses.size > 0
      ? ranking.holders.filter(([address]) => viewerAddresses.has(address))
      : [];

  // only the rows returned: the ranking holds every holder, thousands for a large collection
  const nicknameOf = await fetchPublicNicknames([...page, ...own].map(([address]) => address));

  const end = input.offset + page.length;
  return {
    summary: ranking.summary,
    rows: page.map((holder) => toRow(holder, viewerAddresses, nicknameOf)),
    viewer: own.map((holder) => toRow(holder, viewerAddresses, nicknameOf)),
    nextOffset: end < ranking.holders.length ? end : undefined,
  };
}
