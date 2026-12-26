import { handleName } from "@repo/api/schemas/trade-person";

import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { PersonPostData, PostTag } from "./post-types";

const TAG_ORDER: readonly PostTag[] = ["wtt", "wtb", "wts"];

export function presentTags(tags: Iterable<PostTag>): PostTag[] {
  const present = new Set(tags);
  return TAG_ORDER.filter((tag) => present.has(tag));
}

const tagsText = (tags: Iterable<PostTag>, separator: string) =>
  presentTags(tags)
    .map((tag) => tag.toUpperCase())
    .join(separator);

export type SharePreview = { title: string; description: string };

export function sharePreview(
  { handle, posts }: { handle: string; posts: readonly PersonPostData[] },
  post?: PersonPostData,
): SharePreview {
  const name = handleName(handle);
  if (!post) {
    const tags = tagsText(
      posts.flatMap((each) => each.tags),
      ", ",
    );
    const description =
      posts.length === 1
        ? m.trade_share_person_description_one({ tags })
        : m.trade_share_person_description({ count: formatCount(posts.length), tags });
    return { title: m.trade_share_person_title({ name }), description };
  }

  const description = post.sides
    .map((side) =>
      side.role === "want"
        ? m.trade_share_post_wants({ count: formatCount(side.copyCount) })
        : m.trade_share_post_has({ count: formatCount(side.copyCount) }),
    )
    .join(" · ");
  return { title: m.trade_share_post_title({ name, tags: tagsText(post.tags, "/") }), description };
}
