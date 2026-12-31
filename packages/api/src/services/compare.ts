import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts, objektVariants } from "@repo/db/indexer/schema";
import { Addresses, chunkMap, isAddress } from "@repo/lib";
import { canBeReprint, copyVersion, type ObjektVersion, UNDECIDED_MS } from "@repo/lib/reprint";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { and, eq, exists, gte, inArray, lt, sql } from "drizzle-orm";

import { TOKEN_CHUNK_SIZE } from "../constants";
import {
  type CompareTarget,
  compareTargetOf,
  type CompareWord,
  compareWord,
  isMatched,
  namedWords,
} from "../lib/compare-version";
import { refuse } from "../lib/refuse";
import { unique } from "../lib/unique";
import type { CompareInput } from "../schemas/compare";
import { buildListEntries } from "./list/entry-view";
import { fetchListWithEntries } from "./list/read";
import { isReprint, versionsOfCopies } from "./objekt/reprint";

export async function fetchHeldSlugs(addresses: Iterable<string>): Promise<Set<string>> {
  const owners = Array.from(addresses, (address) => address.toLowerCase());
  if (owners.length === 0) return new Set();
  const held = await indexer
    .select({ slug: collections.slug })
    .from(collections)
    .where(
      exists(
        indexer
          .select({ one: sql`1` })
          .from(objekts)
          .where(and(eq(objekts.collectionId, collections.id), inArray(objekts.owner, owners))),
      ),
    );

  return new Set(held.map((row) => row.slug));
}

async function fetchHeldVersions(address: string, slugs: string[], undecidedSince: number) {
  if (slugs.length === 0) return [];
  const since = new Date(undecidedSince).toISOString();
  // a join, not `isReprint`: that looks the mark up again in each of the three
  const marked = sql`coalesce(${objektVariants.variant} = 'reprint', false)`;
  const rows = await indexer
    .select({
      slug: collections.slug,
      reprint: sql<boolean>`bool_or(${marked})`,
      original: sql<boolean>`bool_or(not ${marked} and ${lt(objekts.mintedAt, since)})`,
      new: sql<boolean>`bool_or(not ${marked} and ${gte(objekts.mintedAt, since)})`,
    })
    .from(objekts)
    .innerJoin(collections, eq(collections.id, objekts.collectionId))
    .leftJoin(objektVariants, eq(objektVariants.tokenId, objekts.id))
    .where(and(eq(objekts.owner, address.toLowerCase()), inArray(collections.slug, slugs)))
    .groupBy(collections.slug);

  return rows.flatMap((row) =>
    (["reprint", "original", "new"] as const)
      .filter((word) => row[word])
      .map((word) => ({ slug: row.slug, word })),
  );
}

/**
 * What a list holds, or `null` when there is no such list, or when `ownerId` is
 * given and the list is not theirs. A list shows only the column its binding
 * uses, so only that column counts.
 */
export async function fetchListObjekts(
  slug: string,
  ownerId?: string,
  undecidedSince = Date.now() - UNDECIDED_MS,
): Promise<{ slug: string; word: CompareWord }[] | null> {
  const list = await db.query.lists.findFirst({
    columns: { listType: true, isProfileBind: true },
    with: { entries: { columns: { collectionSlug: true, objektId: true, version: true } } },
    where: { slug, ...(ownerId === undefined ? {} : { userId: ownerId }) },
  });

  if (!list) return null;

  if (!list.isProfileBind) {
    return namedWords(
      list.entries.flatMap(({ collectionSlug, version }) =>
        collectionSlug === null ? [] : [{ slug: collectionSlug, version }],
      ),
      list.listType === "want",
    );
  }

  const objektIds = list.entries.flatMap((entry) => entry.objektId ?? []);
  const rows = await chunkMap(objektIds, TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({
        slug: collections.slug,
        artist: collections.artist,
        season: collections.season,
        onOffline: collections.onOffline,
        mintedAt: objekts.mintedAt,
        reprint: isReprint,
      })
      .from(objekts)
      .innerJoin(collections, eq(collections.id, objekts.collectionId))
      .where(inArray(objekts.id, batch)),
  );

  return rows.map((row) => ({
    slug: row.slug,
    word: compareWord(row, null, copyVersion(row, undecidedSince)),
  }));
}

async function withWords(
  objekts: ListObjekt[],
  entries: { id: number; objektId: string | null; version: ObjektVersion | null }[],
  undecidedSince: number,
) {
  const entryOf = new Map(entries.map((entry) => [entry.id, entry]));
  const joined = objekts.map((objekt) => ({ objekt, entry: entryOf.get(objekt.entryId)! }));
  const copies = await versionsOfCopies(
    joined.flatMap(({ objekt, entry }) =>
      entry.objektId !== null && canBeReprint(objekt) ? [entry.objektId] : [],
    ),
    undecidedSince,
  );

  return joined.map(({ objekt, entry }) => ({
    objekt,
    word: compareWord(
      objekt,
      entry.version,
      entry.objektId === null ? undefined : (copies.get(entry.objektId) ?? null),
    ),
  }));
}

function performComparison(
  source: { objekt: ListObjekt; word: CompareWord }[],
  target: CompareTarget,
  mode: "missing" | "matches",
): ListObjekt[] {
  return source
    .filter(({ objekt, word }) => isMatched(target, objekt.slug, word) === (mode === "matches"))
    .map(({ objekt }) => objekt);
}

function findProfileAddress(identifier: string) {
  return db.query.userAddress.findFirst({
    columns: { address: true },
    where: {
      [isAddress(identifier) ? "address" : "nickname"]: identifier,
    },
  });
}

export function findOwnProfileAddress(address: string, userId: string) {
  return db.query.userAddress.findFirst({
    columns: { address: true },
    where: { address, userId },
  });
}

export async function compareLists(input: CompareInput) {
  // one moment for both sides, so no copy is new on one and Original on the other
  const undecidedSince = Date.now() - UNDECIDED_MS;

  async function buildSourceEntries() {
    const sourceList = await fetchListWithEntries({ slug: input.sourceId });

    if (!sourceList) refuse("NOT_FOUND", "compare_source_list_not_found", "Source list not found");

    const objekts = await buildListEntries(sourceList.entries, sourceList.isProfileBind, {
      artists: input.artist,
      hideSerial: sourceList.hideSerial,
    });
    return withWords(objekts, sourceList.entries, undecidedSince);
  }

  const sourceEntries = buildSourceEntries();

  async function buildTarget(): Promise<CompareTarget> {
    if (input.targetType === "profile") {
      const targetProfile = await findProfileAddress(input.targetProfile);

      if (!targetProfile)
        refuse("NOT_FOUND", "compare_target_profile_not_found", "Target profile not found");

      const heldSlugs = fetchHeldSlugs([targetProfile.address]);

      // it holds millions of copies: on production their versions took 11 s for 200 collections
      if (targetProfile.address.toLowerCase() === Addresses.SPIN)
        return compareTargetOf(Array.from(await heldSlugs, (slug) => ({ slug, word: "any" })));

      const [held, versions] = await Promise.all([
        heldSlugs,
        sourceEntries.then((source) => {
          const versioned = source.filter(({ word }) => word !== "any");
          return fetchHeldVersions(
            targetProfile.address,
            unique(versioned.map(({ objekt }) => objekt.slug)),
            undecidedSince,
          );
        }),
      ]);

      return { slugs: held, keys: compareTargetOf(versions).keys };
    }

    const targetObjekts = await fetchListObjekts(input.targetListId, undefined, undecidedSince);

    if (!targetObjekts)
      refuse("NOT_FOUND", "compare_target_list_not_found", "Target list not found");

    return compareTargetOf(targetObjekts);
  }

  const [source, target] = await Promise.allSettled([sourceEntries, buildTarget()]);

  if (source.status === "rejected") throw source.reason;
  if (target.status === "rejected") throw target.reason;

  return {
    objekts: performComparison(source.value, target.value, input.mode),
  };
}
