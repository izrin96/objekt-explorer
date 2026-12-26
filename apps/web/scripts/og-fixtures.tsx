import { mkdir } from "node:fs/promises";
import { join } from "node:path";

import type { OgArt, OgCard } from "../src/features/og/card";
import { renderOgCard } from "../src/lib/server/og/render";

const front = (file: string, backgroundColor: string): OgArt => ({
  src: `https://media.objekt.top/collection-images/thumbnail/${file}.webp`,
  backgroundColor,
});

const ART = [
  front("divine02-jiyeon-106z-1796092442412", "#B400FF"),
  front("cream02-kaede-322a-1797610441227", "#9B1837"),
  front("atom02-choerry-117z-1797390240200", "#FFDD00"),
  front("autumn26-jihoo-240z-1798251840477", "#D72330"),
  front("cream02-seoyeon-120z-1793885628883", "#FF7477"),
  front("binary02-xinyu-359z-1782339716815", "#00A2E5"),
  front("divine02-shion-402z-1795568667378", "#2E3192"),
];
const BROKEN = front("no-such-objekt", "#75FB4C");
const NOT_ALLOWED: OgArt = { src: "https://example.com/art.png", backgroundColor: "#619AFF" };
const LONG_NAME =
  "Everything I still need from Cream01 to finish my SeoYeon, JiYeon and Kaede pages before the next season drops, trades first please";
const LONG_JAPANESE = `🌸さくら推し${String.fromCodePoint(...Array.from({ length: 248 }, (_, i) => 0x4e00 + i * 40))}`;

const CARDS: Record<string, OgCard> = {
  "page-home": {
    kind: "page",
    title: "Objekt Tracker",
    description: "Browse every Cosmo objekt, track collections and trade with other collectors.",
    art: ART,
  },
  "page-no-art": {
    kind: "page",
    title: "Trade",
    description: "Find people who have what you want.",
    art: [],
  },
  profile: {
    kind: "profile",
    name: "izrin96",
    counts: { owned: 12480, collections: 3127 },
    art: ART,
  },
  "profile-korean-one-art": {
    kind: "profile",
    name: "김채연사랑해요",
    counts: { owned: 1, collections: 1 },
    art: ART.slice(0, 1),
  },
  "profile-no-art": {
    kind: "profile",
    name: "0x1f9a…c04e",
    counts: null,
    art: [],
  },
  "list-want": {
    kind: "list",
    name: "ISO Kaede & SeoYeon",
    owner: "kaedebestgirl",
    listType: "want",
    count: 48,
    art: ART.slice(0, 5),
  },
  "list-have-japanese": {
    kind: "list",
    name: "さくら推しの交換リスト 髙橋",
    owner: "みやわき咲良",
    listType: "have",
    count: 1204,
    art: ART.slice(0, 4),
  },
  "list-long-japanese": {
    kind: "list",
    name: LONG_JAPANESE,
    owner: LONG_JAPANESE,
    listType: "want",
    count: 12,
    art: ART.slice(0, 1),
  },
  "list-sale-emoji": {
    kind: "list",
    name: "🌸✨ cheap WTS 🇰🇷👩‍👩‍👧 🫩1️⃣",
    owner: "꒰ა 서연 ໒꒱ 💖",
    listType: "sale",
    count: 2,
    art: ART.slice(0, 2),
  },
  "list-long-name": {
    kind: "list",
    name: LONG_NAME,
    owner: "a".repeat(60),
    listType: "general",
    count: 0,
    art: ART.slice(0, 3),
  },
  "list-broken-art": {
    kind: "list",
    name: "Broken art",
    owner: null,
    listType: "have",
    count: 6,
    art: [ART[0]!, BROKEN, ART[2]!, NOT_ALLOWED, ART[4]!, ART[5]!],
  },
  person: {
    kind: "person",
    name: "𝓼𝓮𝓸𝔂𝓮𝓸𝓷 ʀɪᴋᴏ ⋆✧",
    postCount: 3,
    tags: ["wts", "wtt", "wtb"],
    art: ART,
  },
  "post-two-sides": {
    kind: "post",
    name: "kaedebestgirl",
    tags: ["wtt", "wtb"],
    sides: [
      { role: "have", count: 36, art: ART.slice(0, 4) },
      { role: "want", count: 1, art: ART.slice(5, 6) },
    ],
  },
  "post-three-sides": {
    kind: "post",
    name: "서연이의 포토카드 가게 — さくら 🌸 very long shop name",
    tags: ["wts", "wtt", "wtb"],
    sides: [
      { role: "have", count: 12, art: ART.slice(0, 2) },
      { role: "want", count: 7, art: ART.slice(2, 4) },
      { role: "sale", count: 1250, art: ART.slice(4, 6) },
    ],
  },
  "post-one-each": {
    kind: "post",
    name: "김채연사랑해요",
    tags: ["wtt"],
    sides: [
      { role: "have", count: 1250, art: ART.slice(1, 2) },
      { role: "want", count: 1, art: ART.slice(2, 3) },
    ],
  },
  "post-three-cards": {
    kind: "post",
    name: "kaede",
    tags: ["wtt"],
    sides: [
      { role: "have", count: 2, art: ART.slice(0, 2) },
      { role: "want", count: 1, art: [BROKEN] },
    ],
  },
  "post-few-art": {
    kind: "post",
    name: "kaede",
    tags: ["wtt"],
    sides: [
      { role: "have", count: 1, art: ART.slice(1, 2) },
      { role: "want", count: 0, art: [] },
    ],
  },
  "post-one-side": {
    kind: "post",
    name: "xinyu_store",
    tags: ["wts"],
    sides: [{ role: "sale", count: 6, art: ART }],
  },
  objekt: {
    kind: "objekt",
    name: "Kaede CC322A",
    artist: "tripleS",
    season: "Cream02",
    class: "Double",
    art: ART[1]!,
  },
};

const folder = process.argv[2] ?? "/tmp/og-cards";
await mkdir(folder, { recursive: true });
for (const [name, card] of Object.entries(CARDS)) {
  const started = performance.now();
  const png = await renderOgCard(card);
  await Bun.write(join(folder, `${name}.png`), png);
  console.log(
    `${name}: ${Math.round(performance.now() - started)} ms, ${Math.round(png.length / 1024)} KB`,
  );
}
