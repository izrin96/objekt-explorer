type PostState = { listed: boolean; empty: boolean; tradeBlocked: boolean };

export type PostShown = "hidden" | "empty" | "idle" | "listed";

export function postShown(post: PostState): PostShown {
  if (post.tradeBlocked) return "hidden";
  if (post.empty) return "empty";
  return post.listed ? "listed" : "idle";
}

export function summarizePosts(posts: readonly PostState[]) {
  const count = { hidden: 0, empty: 0, idle: 0, listed: 0 };
  for (const post of posts) count[postShown(post)] += 1;
  return {
    ...count,
    shownByDefault: count.idle > 0 || count.empty > 0,
    overall: (["hidden", "listed", "idle", "empty"] as const).find((shown) => count[shown] > 0)!,
  };
}

export function ownEmptyKind(posts: readonly PostState[]): "none" | "blocked" | "idle" | "empty" {
  if (posts.length === 0) return "none";
  const { overall } = summarizePosts(posts);
  if (overall === "hidden") return "blocked";
  return overall === "idle" ? "idle" : "empty";
}
