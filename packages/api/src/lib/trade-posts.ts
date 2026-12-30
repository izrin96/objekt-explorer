import type { ObjektVersion } from "@repo/lib/reprint";

import type { ListType } from "../schemas/list";
import type { OpenToFlags } from "../schemas/open-to";
import { groupPosts, type PostTag, tagsOf } from "../schemas/trade-post";
import { needsFix, type SetState } from "./list-sets";
import { HOUR_MS } from "./time";
import { type PostRow, sideStateOf, type SideList } from "./trade-post-state";
import { isIdle } from "./trade-rank";

export const BUMP_COOLDOWN_HOURS = 24;

export type { PostTag };

export type TradeList = OpenToFlags & {
  id: number;
  userId: string;
  listType: ListType;
  linkedListId: number | null;
  takesSwaps: boolean;
  bumpedAt: string | null;
  updatedAt: string;
  /** its Ratio for all */
  ratio?: number | null;
  hideSerial?: boolean;
};

export type ListState = Pick<TradeList, "listType" | "matchHave" | "matchSale" | "takesSwaps">;

export type Post<L extends TradeList> = {
  /** the have list when there is one */
  anchor: L;
  have: L | null;
  want: L | null;
  sale: L | null;
  tags: PostTag[];
  /** The one tag chat post cards carry: a want list alone open to swaps or buying stays WTB here. */
  tag: PostTag;
  bumpedAt: string | null;
  updatedAt: string;
};

const time = (at: string | null) => (at === null ? -Infinity : Date.parse(at));

export function latest(...times: (string | null)[]): string | null {
  let best: string | null = null;
  for (const at of times) if (at !== null && time(at) > time(best)) best = at;
  return best;
}

function toPost<L extends TradeList>(anchor: L, partner: L | null): Post<L> {
  const have = anchor.listType === "have" ? anchor : null;
  const want = anchor.listType === "want" ? anchor : partner;
  const sale = anchor.listType === "sale" ? anchor : null;
  const members = partner ? [anchor, partner] : [anchor];
  const tags = tagsOf({ have, want, sale });
  return {
    anchor,
    have,
    want,
    sale,
    tags,
    tag: sale ? "wts" : have || !want?.matchSale ? "wtt" : "wtb",
    bumpedAt: latest(...members.map((list) => list.bumpedAt)),
    updatedAt: latest(...members.map((list) => list.updatedAt)) ?? anchor.updatedAt,
  };
}

/**
 * One post per list on Trade, except that a have list, or a sale list that takes swaps, and the
 * want list it links to form one post when both are on Trade. `lists` holds only lists on Trade.
 */
export function pairPosts<L extends TradeList>(lists: L[]): Post<L>[] {
  return groupPosts(lists).map((post) =>
    toPost(post.anchor, post.have || post.sale ? post.want : null),
  );
}

export type PostFields = { linkedListId: number | null; postId: number; bumpedAt: string | null };

/**
 * The posts of one `trade_post` row: copies of the lists passed (`lead`, the row's lead, and
 * `want`, its want list; null for a side the caller leaves out), each with its side's state
 * (`sideStateOf`), the row's other list as its partner and the row as `postId`, grouped as
 * {@link pairPosts} groups them. A Sell only lead and a want side both passed are two posts.
 */
export function postFromRow<L extends SideList & { userId: string; updatedAt: string }>(
  row: PostRow,
  lead: L | null,
  want: L | null,
): Post<L & PostFields>[] {
  const copy = (list: L | null, partner: number | null): (L & PostFields)[] => {
    if (!list) return [];
    const { onTrade: _onTrade, ...state } = sideStateOf(row, list);
    return [{ ...list, ...state, linkedListId: partner, postId: row.id }];
  };
  return pairPosts([...copy(lead, row.wantListId), ...copy(want, row.leadListId)]);
}

export function leadPostTags(row: PostRow, leadType: ListType): PostTag[] {
  if (!row.leadOnTrade) return [];
  const side = (id: number, listType: ListType) => ({
    id,
    listType,
    userId: "",
    updatedAt: "",
    matchHave: false,
    matchSale: false,
    takesSwaps: false,
  });
  const posts = postFromRow(
    row,
    side(row.leadListId, leadType),
    row.wantListId !== null && row.wantOnTrade ? side(row.wantListId, "want") : null,
  );
  return posts.find((post) => post.anchor.id === row.leadListId)?.tags ?? [];
}

export function brokenSetsByList(sets: Iterable<SetState>): Map<number, number> {
  const broken = new Map<number, number>();
  for (const set of sets) {
    if (needsFix(set)) broken.set(set.listId, (broken.get(set.listId) ?? 0) + 1);
  }
  return broken;
}

type Ordered = { bumpedAt: string | null; updatedAt: string; anchor: { id: number } };

/**
 * Newest bump first; an edit moves `updatedAt` only, so it never reorders a bumped post. A post
 * never bumped sorts by its last change.
 */
export function comparePosts(a: Ordered, b: Ordered) {
  return (
    time(b.bumpedAt ?? b.updatedAt) - time(a.bumpedAt ?? a.updatedAt) || b.anchor.id - a.anchor.id
  );
}

/** Idle once 30 days have passed since both the last bump and the last change. */
export function isPostIdle(post: { bumpedAt: string | null; updatedAt: string }, now: Date) {
  return isIdle(latest(post.bumpedAt, post.updatedAt) ?? post.updatedAt, now);
}

/** When the post may be bumped again, or null when it may be bumped now. */
export function nextBumpAt(bumpedAt: string | null, now: Date): string | null {
  if (bumpedAt === null) return null;
  const next = time(bumpedAt) + BUMP_COOLDOWN_HOURS * HOUR_MS;
  return next > now.getTime() ? new Date(next).toISOString() : null;
}

export type EntrySet = { id: number; size: number; price: number | null; asks: number | null };

export type FeedEntry = {
  id: number;
  slug: string;
  objektId: string | null;
  /** set on a want-list rule's entries, which show as the rule's tile, not as cards */
  ruleId?: number;
  /** the entry's or its rule's own trade ratio; the feed's readers add the list's where that counts */
  ratio?: number;
  reprint?: true;
  /** on a want that asks for one version; absent is Any */
  version?: ObjektVersion;
  /** on a copy too new for its missing mark to mean Original */
  undecided?: true;
  /** on a rule's Any that an exact want on its list leaves out: it answers nothing */
  covered?: true;
  set?: EntrySet;
};
