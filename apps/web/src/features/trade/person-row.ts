import { type MatchCounts, mutualOf } from "@repo/api/schemas/trade";

type Match = {
  youHave: number;
  youWant: number;
  haveListIds?: readonly number[];
  wantListIds?: readonly number[];
};

type RowPost = {
  id: number;
  sides: readonly { list: { id: number } }[];
  bumpedAt: string | null;
  updatedAt: string;
  match?: Match;
};

function hits(post: RowPost) {
  return post.match ? post.match.youHave + post.match.youWant : 0;
}

const bumpTime = (post: RowPost) => Date.parse(post.bumpedAt ?? post.updatedAt);

const anchorId = (post: RowPost) => post.sides[0]?.list.id ?? 0;

export function orderPosts<P extends RowPost>(posts: readonly P[]): P[] {
  return posts.toSorted(
    (a, b) => hits(b) - hits(a) || bumpTime(b) - bumpTime(a) || anchorId(b) - anchorId(a),
  );
}

export function leadPost<P extends RowPost>(posts: readonly P[]): P | undefined {
  return orderPosts(posts)[0];
}

export type MatchBand =
  | { kind: "swap"; swap: number; theyHave: number; youHave: number }
  | { kind: "oneWay"; theyHave: number; youHave: number };

export function matchBand(counts: MatchCounts | undefined): MatchBand | null {
  if (!counts) return null;
  const { theyHave, youHave } = counts;
  if (theyHave === 0 && youHave === 0) return null;
  const swap = mutualOf(counts);
  if (swap > 0) return { kind: "swap", swap, theyHave, youHave };
  return { kind: "oneWay", theyHave, youHave };
}

export function swapThroughRules(
  counts: MatchCounts | undefined,
  posts: readonly {
    id: number;
    ruleMatches: readonly { slug: string; listId: number; swap: boolean }[];
  }[],
) {
  if (!counts?.swapPair) return 0;
  const swap = mutualOf(counts);
  if (swap === 0) return 0;
  const { myListIds, theirPostId } = counts.swapPair;
  const viaRules = new Set(
    posts.flatMap((post) =>
      post.id === theirPostId
        ? post.ruleMatches.flatMap((found) =>
            found.swap && myListIds.includes(found.listId) ? [found.slug] : [],
          )
        : [],
    ),
  ).size;
  const byHand = Math.max(0, counts.swapTheyHave - viaRules);
  return Math.max(0, swap - byHand);
}

export function listCount(post: RowPost, side: { role: "have" | "want" | "sale" }) {
  if (!post.match) return 0;
  return side.role === "want" ? post.match.youHave : post.match.youWant;
}

export function matchedListIds(post: RowPost, side: { role: "have" | "want" | "sale" }) {
  if (!post.match) return [];
  return (side.role === "want" ? post.match.haveListIds : post.match.wantListIds) ?? [];
}

export function ruleCountsOf<R extends { listId: number; ruleId: number }>(
  matches: readonly R[],
  listId: number,
) {
  const counts = new Map<number, { match: R; count: number }>();
  for (const match of matches) {
    if (match.listId !== listId) continue;
    const seen = counts.get(match.ruleId);
    if (seen) seen.count += 1;
    else counts.set(match.ruleId, { match, count: 1 });
  }
  return [...counts.values()];
}
