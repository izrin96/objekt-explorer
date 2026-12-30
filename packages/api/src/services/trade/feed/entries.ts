import { db } from "@repo/db";
import { listEntries, listRule, lists, tradePost } from "@repo/db/schema";
import { reprintField, UNDECIDED_MS } from "@repo/lib/reprint";
import { type SQL, and, eq, inArray, isNotNull, sql } from "drizzle-orm";

import { exactWantsOf, isCovered } from "../../../lib/exact-wants";
import { tradeableEntries, withSets } from "../../../lib/trade-feed";
import { type PostRow } from "../../../lib/trade-post-state";
import { type FeedEntry, type PostFields, postFromRow } from "../../../lib/trade-posts";
import { listTradeStateSql } from "../../../lib/trade-sql";
import type { ListType } from "../../../schemas/list";
import type { PostRatioRow } from "../../../schemas/trade-ratio";
import { fetchSetRows } from "../../list/sets";
import { mintedSince, reprintsAmong } from "../../objekt/reprint";
import { redis, redisFailOpen } from "../../redis";
import { postRowColumns } from "../lists";
import { fetchUntradeable } from "../untradeable";

const POST_FRESH_SECONDS = 60;
const POST_KEEP_SECONDS = 900;
const POST_REFRESH_CLAIM_SECONDS = 60;

/** A list's own columns; a post reader adds its row's state ({@link postOfFeedRow}). */
export const feedListColumns = {
  id: lists.id,
  userId: lists.userId,
  slug: lists.slug,
  name: lists.name,
  description: lists.description,
  listType: lists.listType,
  matchSale: lists.matchSale,
  matchHave: lists.matchHave,
  takesSwaps: lists.takesSwaps,
  currency: lists.currency,
  isProfileBind: lists.isProfileBind,
  profileAddress: lists.profileAddress,
  profileSlug: lists.profileSlug,
  updatedAt: lists.updatedAt,
  ratio: lists.ratio,
  hideSerial: lists.hideSerial,
};

/**
 * {@link feedListColumns} for a read that names only a list: its Open to, `takes_swaps` and bump
 * are the union of its sides on Trade (`listTradeStateSql`), else its own.
 */
export const feedListByListColumns = {
  ...feedListColumns,
  matchSale: listTradeStateSql("lists", "matchSale"),
  matchHave: listTradeStateSql("lists", "matchHave"),
  takesSwaps: listTradeStateSql("lists", "takesSwaps"),
  bumpedAt: listTradeStateSql("lists", "bumpedAt"),
};

export type FeedListRow = {
  id: number;
  userId: string;
  slug: string;
  name: string;
  description: string | null;
  listType: ListType;
  matchSale: boolean;
  matchHave: boolean;
  takesSwaps: boolean;
  currency: string | null;
  isProfileBind: boolean;
  profileAddress: string | null;
  profileSlug: string | null;
  updatedAt: string;
  ratio: number | null;
  hideSerial: boolean;
};

/** A list as a post holds it, with its side's state from the post's row. */
export type FeedList = FeedListRow & PostFields;

type NamedPostRow = PostRow &
  PostRatioRow & { number: number; name: string | null; openToOffers: boolean };

/** The `trade_post` rows `where` names, by id: what a post reader builds each post's state from. */
export async function fetchPostRows(where: SQL): Promise<Map<number, NamedPostRow>> {
  const rows = await db
    .select({
      ...postRowColumns,
      number: tradePost.number,
      name: tradePost.name,
      ratioGive: tradePost.ratioGive,
      ratioGet: tradePost.ratioGet,
    })
    .from(tradePost)
    .where(where);
  return new Map(rows.map((row) => [row.id, row]));
}

/**
 * The post a `postsCte` row names (its anchor `id`, its `partner_id` and its row), built from its
 * row's state; undefined when a list or the row is gone.
 */
export function postOfFeedRow<L extends FeedListRow>(
  feedRow: { id: number; partner_id: number | null; post_id: number },
  rowById: ReadonlyMap<number, PostRow>,
  listById: ReadonlyMap<number, L>,
) {
  const row = rowById.get(feedRow.post_id);
  if (!row) return undefined;
  const member = (id: number | null) =>
    id !== null && (id === feedRow.id || id === feedRow.partner_id)
      ? (listById.get(id) ?? null)
      : null;
  return postFromRow(row, member(row.leadListId), member(row.wantListId)).find(
    (post) => post.anchor.id === feedRow.id,
  );
}

const postKey = (list: Pick<FeedList, "id" | "updatedAt">) =>
  `trade:post:8:${list.id}:${list.updatedAt}`;

type StoredPost = { at: number; entries: FeedEntry[] };

function parseStored(json: string | null): StoredPost | undefined {
  if (!json) return undefined;
  try {
    const stored = JSON.parse(json) as Partial<StoredPost> | null;
    return typeof stored?.at === "number" && Array.isArray(stored.entries)
      ? (stored as StoredPost)
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Stage 2: each list's shown entries, have and sale narrowed to what the owner can still
 * trade. Keyed by `updated_at`, so an entry edit shows at once and a sale within
 * `POST_FRESH_SECONDS`. With `stale`, a copy past that is still returned and refreshed in the
 * background, since the ownership check on a large profile-bound list takes seconds.
 */
export async function fetchPostEntries(
  feedLists: Pick<FeedList, "id" | "userId" | "listType" | "updatedAt">[],
  addressesOf: ReadonlyMap<string, ReadonlySet<string>>,
  { stale = false }: { stale?: boolean } = {},
): Promise<Map<number, FeedEntry[]>> {
  const result = new Map<number, FeedEntry[]>();
  // MGET takes at least one key
  const cached =
    feedLists.length === 0
      ? []
      : (((await redisFailOpen("trade post", () => redis.send("MGET", feedLists.map(postKey)))) as
          | (string | null)[]
          | null) ?? []);

  const now = Date.now();
  const misses: typeof feedLists = [];
  const expired: typeof feedLists = [];
  feedLists.forEach((list, i) => {
    const stored = parseStored(cached[i] ?? null);
    if (!stored) return misses.push(list);
    const fresh = now - stored.at <= POST_FRESH_SECONDS * 1000;
    if (!fresh && !stale) return misses.push(list);
    result.set(list.id, stored.entries);
    if (!fresh) expired.push(list);
  });

  if (expired.length > 0) {
    void refreshPostEntries(expired, addressesOf).catch((error: unknown) => {
      console.warn(`[trade post] refresh of ${expired.length} lists failed`, error);
    });
  }
  if (misses.length === 0) return result;
  for (const [id, entries] of await computePostEntries(misses, addressesOf)) {
    result.set(id, entries);
  }
  return result;
}

async function refreshPostEntries(
  feedLists: Pick<FeedList, "id" | "userId" | "listType" | "updatedAt">[],
  addressesOf: ReadonlyMap<string, ReadonlySet<string>>,
) {
  const claims = await Promise.all(
    feedLists.map((list) =>
      redisFailOpen("trade post", () =>
        redis.send("SET", [
          `${postKey(list)}:refresh`,
          "1",
          "NX",
          "EX",
          String(POST_REFRESH_CLAIM_SECONDS),
        ]),
      ),
    ),
  );
  const claimed = feedLists.filter((_, i) => claims[i] !== null);
  if (claimed.length > 0) await computePostEntries(claimed, addressesOf);
}

async function computePostEntries(
  feedLists: Pick<FeedList, "id" | "userId" | "listType" | "updatedAt">[],
  addressesOf: ReadonlyMap<string, ReadonlySet<string>>,
): Promise<Map<number, FeedEntry[]>> {
  const at = Date.now();
  const rows = await db
    .select({
      listId: listEntries.listId,
      id: listEntries.id,
      slug: listEntries.collectionSlug,
      objektId: listEntries.objektId,
      ruleId: listEntries.ruleId,
      ratio: sql<number | null>`coalesce(${listEntries.ratio}, ${listRule.ratio})`,
      setId: listEntries.bundleId,
      version: listEntries.version,
    })
    .from(listEntries)
    .leftJoin(listRule, eq(listRule.id, listEntries.ruleId))
    .where(
      and(
        inArray(
          listEntries.listId,
          feedLists.map((list) => list.id),
        ),
        isNotNull(listEntries.collectionSlug),
      ),
    );

  const tokenIds = rows.flatMap((row) => row.objektId ?? []);
  const [reprints, fresh] = await Promise.all([
    reprintsAmong(tokenIds),
    mintedSince(tokenIds, at - UNDECIDED_MS),
  ]);
  // a sale list's version is the copy's price group, so only a want list's asks for one
  const wantListIds = new Set(
    feedLists.flatMap((list) => (list.listType === "want" ? [list.id] : [])),
  );
  const wantRows = rows.flatMap((row) =>
    wantListIds.has(row.listId) ? [{ ...row, slug: row.slug! }] : [],
  );
  const exact = exactWantsOf(wantRows);
  const versionOf = new Map(wantRows.map((row) => [row.id, row.version]));

  const byList = new Map<number, (FeedEntry & { setId: number | null })[]>();
  for (const row of rows) {
    const version = versionOf.get(row.id) ?? null;
    const covered =
      wantListIds.has(row.listId) &&
      isCovered(exact, { listId: row.listId, slug: row.slug!, version });
    // a rule's stays in its tile; a hand-added one beside an exact want is left out
    if (covered && row.ruleId === null) continue;
    const reprint = row.objektId !== null && reprints.has(row.objektId);
    const entries = byList.get(row.listId) ?? [];
    entries.push({
      id: row.id,
      slug: row.slug!,
      objektId: row.objektId,
      ...(row.ruleId !== null && { ruleId: row.ruleId }),
      ...(row.ratio !== null && { ratio: row.ratio }),
      ...reprintField(reprint),
      ...(version && { version }),
      ...(!reprint && row.objektId !== null && fresh.has(row.objektId) && { undecided: true }),
      ...(covered && { covered: true }),
      setId: row.setId,
    });
    byList.set(row.listId, entries);
  }

  const [setRows, untradeable] = await Promise.all([
    fetchSetRows({ setIds: rows.flatMap((row) => row.setId ?? []) }),
    fetchUntradeable(
      feedLists
        .filter((list) => list.listType !== "want")
        .flatMap((list) =>
          (byList.get(list.id) ?? []).map((entry) => ({
            userId: list.userId,
            objektId: entry.objektId,
            slug: entry.slug,
          })),
        ),
      addressesOf,
    ),
  ]);
  const setsByList = Map.groupBy(setRows, (set) => set.listId);

  const result = new Map<number, FeedEntry[]>();
  await Promise.all(
    feedLists.map((list) => {
      const entries = byList.get(list.id) ?? [];
      const shown = withSets(
        list.listType === "want" ? entries : tradeableEntries(entries, list.userId, untradeable),
        setsByList.get(list.id) ?? [],
      );
      result.set(list.id, shown);
      const stored: StoredPost = { at, entries: shown };
      return redisFailOpen("trade post", () =>
        redis.set(postKey(list), JSON.stringify(stored), "EX", POST_KEEP_SECONDS),
      );
    }),
  );
  return result;
}
