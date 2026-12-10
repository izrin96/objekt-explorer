import type { PostSideData } from "./post-types";

export function isEmptySide(side: PostSideData) {
  return side.copyCount === 0;
}
