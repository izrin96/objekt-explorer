type PostState = { listed: boolean };

export function summarizePosts(posts: readonly PostState[]) {
  const idle = posts.filter((post) => !post.listed).length;
  return {
    listed: posts.length - idle,
    idle,
    shownByDefault: idle > 0,
  };
}

export function ownEmptyKind(
  posts: readonly (PostState & { tradeBlocked: boolean })[],
): "none" | "blocked" | "idle" | "empty" {
  if (posts.length === 0) return "none";
  if (posts.some((post) => post.tradeBlocked)) return "blocked";
  if (!posts.some((post) => post.listed)) return "idle";
  return "empty";
}
