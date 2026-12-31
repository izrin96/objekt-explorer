import { thumbnailSrcSet } from "@repo/lib/thumbnail-sizes";

// The default grid's card width, not a safe large value: where this picks another file than
// `auto` does, Firefox may download both. No `min()`, Safari 18 skips an entry that has one.
const CARD_SIZES =
  "(min-width: 1536px) 204px, (min-width: 1024px) calc(100vw / 7 - 16px), (min-width: 768px) calc(20vw - 16px), calc(33.3vw - 18px)";

export function thumbnailProps(url: string | undefined, eager = false) {
  const srcSet = thumbnailSrcSet(url);
  // `loading` and `sizes` stay ahead of `src`: they must be set before it takes effect
  return {
    loading: eager ? ("eager" as const) : ("lazy" as const),
    // an eager image can't use `auto`
    sizes: srcSet && (eager ? CARD_SIZES : `auto, ${CARD_SIZES}`),
    src: url,
    srcSet,
  };
}
