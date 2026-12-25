import type { PersonPostData } from "./post-types";

export function unringed(post: PersonPostData): PersonPostData {
  return {
    ...post,
    sides: post.sides.map((side) => ({
      ...side,
      items: side.items.map(({ ringed: _ringed, near: _near, ...item }) => item),
      sets: side.sets?.map(({ ringed: _ringed, near: _near, ...set }) => ({ ...set, matched: 0 })),
      rules: side.rules.map((tile) => ({ ...tile, matched: null, matchedSlugs: [] })),
      near: undefined,
    })),
  };
}
