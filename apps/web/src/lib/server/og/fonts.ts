import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

type FontPackage = { name: string; css: string; family: string };

/**
 * The faces a card's text falls back through, in order. Each stylesheet splits its font into
 * `unicode-range` files, and a render reads only the files its characters need. Japanese comes
 * before Korean and Chinese so shared kanji take their Japanese form.
 */
export const FONT_PACKAGES: FontPackage[] = [
  { name: "@fontsource-variable/instrument-sans", css: "wght.css", family: "Instrument Sans" },
  { name: "@fontsource-variable/google-sans-flex", css: "wght.css", family: "Google Sans Flex" },
  { name: "@fontsource-variable/noto-sans", css: "wght.css", family: "Noto Sans" },
  { name: "@fontsource-variable/noto-sans-jp", css: "wght.css", family: "Noto Sans JP" },
  { name: "@fontsource-variable/noto-sans-kr", css: "wght.css", family: "Noto Sans KR" },
  { name: "@fontsource-variable/noto-sans-sc", css: "wght.css", family: "Noto Sans SC" },
  { name: "@fontsource-variable/noto-sans-thai", css: "wght.css", family: "Noto Sans Thai" },
  { name: "@emoji-components/twemoji-font", css: "twemoji.css", family: "Twemoji" },
];

type FontFace = { file: string; unicodeRange: [number, number][] };

/** The files and ranges a font stylesheet declares, paths relative to the stylesheet. */
export function parseFontFaces(css: string): FontFace[] {
  return [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].flatMap(([, body = ""]) => {
    const file = /url\(["']?\.\/([^"')]+)/.exec(body)?.[1];
    const ranges = /unicode-range:([^;]+)/.exec(body)?.[1];
    if (!file || !ranges) return [];
    return [
      {
        file,
        unicodeRange: ranges.split(",").map((range): [number, number] => {
          const [start = "", end = start] = range.trim().slice(2).split("-");
          return [Number.parseInt(start, 16), Number.parseInt(end, 16)];
        }),
      },
    ];
  });
}

const { resolve } = createRequire(import.meta.url);

/** Every face of every package as a lazy loader for the renderer. */
export function loadFontList() {
  return FONT_PACKAGES.flatMap(({ name, css, family }) => {
    const stylesheet = resolve(`${name}/${css}`);
    return parseFontFaces(readFileSync(stylesheet, "utf8")).map(({ file, unicodeRange }) => ({
      key: `${name}/${file}`,
      name: family,
      unicodeRange,
      data: () => Bun.file(join(stylesheet, "..", file)).bytes(),
    }));
  });
}

/**
 * The faces of `fonts` that cover a character of `text`. The renderer picks by range too, but it
 * copies the whole list on the event loop several times per card, about 8 ms for these packages.
 */
export function fontsFor<T extends Pick<FontFace, "unicodeRange">>(fonts: T[], text: string): T[] {
  const points = [...new Set(text)].map((char) => char.codePointAt(0)!);
  return fonts.filter(({ unicodeRange }) =>
    unicodeRange.some(([start, end]) => points.some((point) => point >= start && point <= end)),
  );
}
