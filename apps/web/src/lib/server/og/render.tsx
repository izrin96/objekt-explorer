import { Renderer } from "@takumi-rs/core";
import type { Node } from "@takumi-rs/helpers";
import { fromJsx } from "@takumi-rs/helpers/jsx";

import type { OgCard } from "@/features/og/card";

import { CARD_HEIGHT, CARD_WIDTH, layoutCard } from "./cards";
import { FONT_PACKAGES, fontsFor, loadFontList } from "./fonts";

const ART_HOSTS = new Set(["media.objekt.top", "imagedelivery.net", "resources.cosmo.fans"]);
const ART_TIMEOUT_MS = 3000;
const ART_MAX_BYTES = 5 * 1024 * 1024;

function isArtUrl(value: string) {
  const url = URL.parse(value);
  return url?.protocol === "https:" && ART_HOSTS.has(url.hostname);
}

function createRenderer() {
  return {
    renderer: new Renderer({ cache: { maxBytes: 64 * 1024 * 1024 } }),
    fonts: loadFontList(),
  };
}

let shared: ReturnType<typeof createRenderer> | undefined;

const plainLetters = (text: string) =>
  text.replace(/[\u{1D400}-\u{1D7FF}]/gu, (letter) => letter.normalize("NFKC"));

function withoutGraphemes(text: string, missing: Set<string>) {
  const drawn = Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment)
    .filter((grapheme) => !missing.has(grapheme))
    .join("");
  return drawn.trim() || text;
}

function mapText(node: Node, change: (text: string) => string): Node {
  if (node.type === "text") return { ...node, text: change(node.text) };
  if (node.type !== "container") return node;
  return { ...node, children: node.children?.map((child) => mapText(child, change)) };
}

function withoutArt(node: Node): Node {
  if (node.type !== "container") return node;
  const children = node.children?.filter(
    (child) =>
      !(child.type === "image" && typeof child.src === "string" && child.src.startsWith("http")),
  );
  return { ...node, children: children?.map(withoutArt) };
}

/**
 * Draws a social card as a PNG. An artwork that fails to load leaves its colour behind, and a
 * decorative character no font has is left out instead of drawn as an empty box.
 */
export async function renderOgCard(card: OgCard): Promise<Uint8Array> {
  shared ??= createRenderer();
  const { renderer, fonts } = shared;
  const { node } = await fromJsx(layoutCard(card));
  let characters = "";
  const content = mapText(node, (text) => {
    const plain = plainLetters(text);
    characters += plain;
    return plain;
  });
  const usedFonts = fontsFor(fonts, characters);

  const missing = new Set<string>();
  const prepare = (tree: Node) =>
    renderer.prepare(tree, {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      fonts: usedFonts,
      fontFamilies: FONT_PACKAGES.map(({ family }) => family),
      loadFallbacks: (fallbacks) => {
        for (const { grapheme } of fallbacks) missing.add(grapheme);
        return [];
      },
      images: {
        allowUrl: isArtUrl,
        timeout: ART_TIMEOUT_MS,
        maxBytes: ART_MAX_BYTES,
        throwOnError: false,
      },
    });
  const draw = async (tree: Node) => renderer.render(await prepare(tree), { format: "png" });

  await prepare(withoutArt(content));
  const drawable =
    missing.size > 0 ? mapText(content, (text) => withoutGraphemes(text, missing)) : content;
  try {
    return await draw(drawable);
  } catch (error) {
    // an artwork that arrives but is cut short fails the whole render, and the error names none
    console.warn("[og image] drawn without its artwork", error);
    return draw(withoutArt(drawable));
  }
}
