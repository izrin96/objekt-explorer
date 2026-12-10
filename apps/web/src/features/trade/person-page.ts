import type { PersonPostData } from "./post-types";

export function withHandle(href: string, handle: string) {
  const end = href.search(/[?#]/);
  const path = end === -1 ? href : href.slice(0, end);
  const segments = path.split("/");
  segments[2] = `@${encodeURIComponent(handle)}`;
  return `/${segments.slice(1).join("/")}${end === -1 ? "" : href.slice(end)}`;
}

export function offerHandleOf(person: {
  handle: string | null;
  identity: { address: string | null };
}) {
  if (person.handle === null) return null;
  return person.identity.address?.toLowerCase() ?? person.handle;
}

export function anchorOf(post: PersonPostData) {
  return post.sides[0];
}

export type SlugTarget =
  | { kind: "post"; post: PersonPostData }
  | { kind: "anchor"; slug: string }
  | { kind: "gone" };

export function slugTarget(posts: readonly PersonPostData[], slug: string): SlugTarget {
  for (const post of posts) {
    const anchor = anchorOf(post);
    if (anchor?.list.slug === slug) return { kind: "post", post };
    if (anchor && post.sides.some((side) => side.list.slug === slug)) {
      return { kind: "anchor", slug: anchor.list.slug };
    }
  }
  return { kind: "gone" };
}
