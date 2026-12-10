const BUMP_TOUCH_MS = 60_000;

export function postTime(post: { bumpedAt: string | null; updatedAt: string }) {
  const changed =
    post.bumpedAt === null ||
    new Date(post.updatedAt).getTime() - new Date(post.bumpedAt).getTime() > BUMP_TOUCH_MS;
  return { changed, time: changed ? post.updatedAt : post.bumpedAt! };
}
