import { describe, expect, test } from "bun:test";

import { thumbnailProps } from "./thumbnail-props";

const STORED = "https://media.example/collection-images/thumbnail/atom01-1.webp";

describe("thumbnailProps", () => {
  test("a lazy card uses the drawn width, with the grid's card width after it", () => {
    const { loading, sizes, src, srcSet } = thumbnailProps(STORED);
    expect(loading).toBe("lazy");
    expect(sizes).toStartWith("auto, (min-width: 1536px) 204px, ");
    expect(src).toBe(STORED);
    expect(srcSet).toContain("atom01-1-160w.webp 160w");
  });

  test("a first card is eager and has the written width alone", () => {
    const { loading, sizes } = thumbnailProps(STORED, true);
    expect(loading).toBe("eager");
    expect(sizes).toStartWith("(min-width: 1536px) 204px, ");
    expect(sizes).not.toContain("auto,");
  });

  test.each(["https://cosmo.example/thumbnail.png", undefined])(
    "%p has no smaller files and no width",
    (url) => {
      const { sizes, src, srcSet } = thumbnailProps(url);
      expect([sizes, srcSet]).toEqual([undefined, undefined]);
      expect(src).toBe(url);
    },
  );
});
