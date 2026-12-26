import { describe, expect, test } from "bun:test";

import type { OgArt, OgCard } from "@/features/og/card";

import { fontsFor, loadFontList, parseFontFaces } from "./fonts";
import { renderOgCard } from "./render";

const refused: OgArt = { src: "https://example.com/art.png", backgroundColor: "#75FB4C" };
const list = (name: string, art: OgArt[] = []): OgCard => ({
  kind: "list",
  name,
  owner: null,
  listType: "have",
  count: 3,
  art,
});

const same = async (a: OgCard, b: OgCard) =>
  Buffer.from(await renderOgCard(a)).equals(Buffer.from(await renderOgCard(b)));

describe("renderOgCard", () => {
  test("draws a 1200 by 630 PNG even when every artwork is refused", async () => {
    const png = Buffer.from(await renderOgCard(list("김채연 さくら 🌸", [refused, refused])));
    expect(png.subarray(1, 4).toString()).toBe("PNG");
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  test("leaves out a character no font has, and folds styled letters", async () => {
    expect(await same(list("서연꒰꒱"), list("서연"))).toBe(true);
    expect(await same(list("𝓼𝓮𝓸"), list("seo"))).toBe(true);
  });

  test("keeps a name made only of characters no font has", async () => {
    expect(await same(list("꒰꒱"), list(""))).toBe(false);
  });
});

describe("fonts", () => {
  test("reads each face's file and ranges, and skips a face without a range", () => {
    const css = `
      @font-face { src: url(./files/a-1.woff2) format('woff2'); unicode-range: U+20, U+AC00-AC0F; }
      @font-face { src: url(./files/b.woff2) format('woff2'); }`;
    expect(parseFontFaces(css)).toEqual([
      {
        file: "files/a-1.woff2",
        unicodeRange: [
          [0x20, 0x20],
          [0xac00, 0xac0f],
        ],
      },
    ]);
  });

  test("has a face for each script names are written in", () => {
    const fonts = loadFontList();
    for (const [text, family] of [
      ["a", "Instrument Sans"],
      ["가", "Noto Sans KR"],
      ["さ", "Noto Sans JP"],
      ["们", "Noto Sans SC"],
      ["ส", "Noto Sans Thai"],
      ["🌸", "Twemoji"],
    ] as const)
      expect(fontsFor(fonts, text).map((font) => font.name)).toContain(family);
  });
});
