import { describe, expect, test } from "bun:test";

import { thumbnailFile, thumbnailSrcSet } from "./thumbnail-sizes";

const path = "/collection-images/thumbnail/atom01-heejin-101z-1767168000000";

describe("thumbnailFile", () => {
  test("a stored URL keeps its host and folder", () => {
    expect(thumbnailFile(`https://media.example${path}.webp`, 320)).toBe(
      `https://media.example${path}-320w.webp`,
    );
  });

  test("a storage key", () => {
    expect(thumbnailFile("collection-images/thumbnail/a-1.webp", 160)).toBe(
      "collection-images/thumbnail/a-1-160w.webp",
    );
  });

  test("a slug with -160w in it gets the width at the end", () => {
    expect(thumbnailFile("collection-images/thumbnail/a-160w-1.webp", 160)).toBe(
      "collection-images/thumbnail/a-160w-1-160w.webp",
    );
  });
});

describe("thumbnailSrcSet", () => {
  test.each(["https://media.example", "http://127.0.0.1:9000/bucket"])(
    "a stored URL on %s offers the four files",
    (host) => {
      const url = `${host}${path}`;
      expect(thumbnailSrcSet(`${url}.webp`)).toBe(
        `${url}-160w.webp 160w, ${url}-320w.webp 320w, ${url}-420w.webp 420w, ${url}.webp 583w`,
      );
    },
  );

  test.each([
    "https://resources.cosmo.fans/images/collection-thumbnail/a.webp",
    "https://imagedelivery.net/a/b/thumbnail",
    "https://media.example/collection-images/front/a-1.webp",
    `https://media.example${path}.png`,
    "",
    undefined,
  ])("%p has no smaller files", (url) => {
    expect(thumbnailSrcSet(url)).toBeUndefined();
  });
});
