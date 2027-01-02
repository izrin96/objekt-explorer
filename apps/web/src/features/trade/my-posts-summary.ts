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
    overall: (["hidden", "listed", "idle", "empty"] as const).find((shown) => count[shown] > 0)!,
  };
}

/** Whether Your posts starts shown, while this browser has no saved choice. */
export function startsShown(posts: readonly PostState[], offTrade: number): boolean {
  // with nothing on Trade there is only what is off it, so a first draft shows its Continue
  if (posts.length === 0) return offTrade > 0;
  const { idle, empty } = summarizePosts(posts);
  return idle > 0 || empty > 0;
}

export function ownEmptyKind(posts: readonly PostState[]): "none" | "blocked" | "idle" | "empty" {
  if (posts.length === 0) return "none";
  const { overall } = summarizePosts(posts);
  if (overall === "hidden") return "blocked";
  return overall === "idle" ? "idle" : "empty";
}
