import type { CSSProperties, ReactNode } from "react";

import type { OgArt, OgCard } from "@/features/og/card";
import { SITE_NAME } from "@/lib/utils";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

const MARGIN = 44;
const PHOTOCARD = 1083 / 1673;

type Side = "have" | "want" | "sale";
type Kind<K extends OgCard["kind"]> = Extract<OgCard, { kind: K }>;

const TAG_SIDE = { wtt: "have", wtb: "want", wts: "sale" } as const;
const LIST_LABEL = { general: "List", have: "Have list", want: "Want list", sale: "Sale list" };
const SIDE_LABEL = { have: "Have", want: "Want", sale: "Sale" };

const number = (n: number) => n.toLocaleString("en");
const noun = (n: number, one: string) => (n === 1 ? one : `${one}s`);

const FULL_WIDTH_CHAR =
  /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\u{1f300}-\u{1faff}\u{20000}-\u{3fffd}]/u;

// the renderer makes the visible cut; without this one, a long name loads a font file for every
// character nobody sees
function cut(text: string, size: number, lines: number, width: number) {
  let room = (width * lines) / size;
  let kept = "";
  for (const { segment } of new Intl.Segmenter().segment(text)) {
    room -= FULL_WIDTH_CHAR.test(segment) ? 0.95 : 0.2;
    if (room < 0) return `${kept}…`;
    kept += segment;
  }
  return text;
}

const widthUnits = (text: string) =>
  Array.from(new Intl.Segmenter().segment(text)).reduce((sum, { segment }) => {
    if (/\p{Emoji_Presentation}|\ufe0f/u.test(segment)) return sum + 2.4;
    return sum + (FULL_WIDTH_CHAR.test(segment) ? 1.8 : 1);
  }, 0);

function fit(text: string, width: number, lines: number, max: number, min: number) {
  const longest = Math.max(...text.split(/[\s\u2e80-\u9fff]+/u).map(widthUnits));
  const total = widthUnits(text);
  const room = lines === 1 ? width : width * lines * 0.84;
  let size = max;
  while (size > min && (longest * 0.57 * size > width || total * 0.55 * size > room)) size -= 4;
  return size;
}

const clamp = (lines: number): CSSProperties =>
  lines === 1
    ? { overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }
    : {
        lineClamp: lines,
        textOverflow: "ellipsis",
        overflowWrap: "anywhere",
        textWrap: "balance",
      };

type TitleBox = { width: number; lines: number; max: number; min?: number };

function title(text: string, { width, lines: most, max, min = 44 }: TitleBox) {
  const steps = [
    { lines: Math.min(most, 2), size: max },
    { lines: 3, size: 76 },
    { lines: 4, size: 56 },
  ].filter(({ lines }) => lines <= most);
  const sizes = steps.map(({ lines, size }) => ({
    lines,
    size: fit(text, width, lines, Math.min(size, max), min),
  }));
  const { lines, size } = sizes.reduce((best, each) => (each.size >= best.size ? each : best));
  return (
    <div
      style={{
        fontFamily: "Instrument Sans",
        fontWeight: 600,
        fontSize: size,
        lineHeight: lines === 1 ? 1.25 : 1.08,
        letterSpacing: "-0.03em",
        wordBreak: /\p{Script=Hangul}/u.test(text) ? "keep-all" : "normal",
        ...clamp(lines),
      }}
    >
      {cut(text, size, lines, width)}
    </div>
  );
}

const line = (text: string, width: number, color: string, lines = 1, size = 36) => (
  <div style={{ fontSize: size, lineHeight: 1.3, color, ...clamp(lines) }}>
    {cut(text, size, lines, width)}
  </div>
);

const brand = (ink: string, paper: string, text = SITE_NAME, size = 30) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 12,
      flexShrink: 0,
      fontSize: size,
      fontWeight: 600,
      color: ink,
    }}
  >
    <svg width={size * 1.3} height={size * 1.3} viewBox="0 0 256 256">
      <rect width="256" height="256" rx="74.67" fill={ink} />
      <path
        transform="translate(53.33 53.33) scale(0.5833)"
        fill={paper}
        d="M225.6,62.64l-88-48.17a19.91,19.91,0,0,0-19.2,0l-88,48.17A20,20,0,0,0,20,80.19v95.62a20,20,0,0,0,10.4,17.55l88,48.17a19.89,19.89,0,0,0,19.2,0l88-48.17A20,20,0,0,0,236,175.81V80.19A20,20,0,0,0,225.6,62.64ZM128,36.57,200,76,128,115.4,56,76ZM44,96.79l72,39.4v76.67L44,173.44Zm96,116.07V136.19l72-39.4v76.65Z"
      />
    </svg>
    {text}
  </div>
);

const brandText = (card: OgCard) =>
  card.kind === "page" && card.title === SITE_NAME ? "objekt.top" : SITE_NAME;

const cardHeight = (width: number) => Math.round(width / PHOTOCARD);

function photocard(art: OgArt, width: number, key: string | number, style: CSSProperties) {
  const radius = width * 0.054;
  return (
    <div
      key={key}
      style={{
        display: "flex",
        position: "relative",
        flexShrink: 0,
        width,
        height: cardHeight(width),
        borderRadius: radius,
        overflow: "hidden",
        ...style,
      }}
    >
      {/* inset, or its colour would tint the smoothed edge of the art over it */}
      <div
        style={{
          position: "absolute",
          inset: 2,
          borderRadius: radius,
          backgroundColor: art.backgroundColor,
        }}
      />
      <img
        src={art.src}
        alt=""
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          objectFit: "cover",
        }}
      />
    </div>
  );
}

const PAGE = "oklch(0.158 0.004 285.898)";
const INK = "oklch(0.965 0.002 284.795)";
const INK_MUTED = "oklch(0.7 0.008 285.778)";
const WASH = "oklch(1 0 0 / 5%)";
const HAIRLINE = "oklch(1 0 0 / 7%)";
const TYPE_INK = { have: "0.8 0.12 182", want: "0.84 0.135 78", sale: "0.78 0.14 352" } as const;

const chip = (text: string, side?: Side, size = 34) => (
  <div
    key={text}
    style={{
      display: "flex",
      flexShrink: 0,
      padding: `4px ${size * 0.45}px`,
      borderRadius: 10,
      border: `2px solid ${side ? `oklch(${TYPE_INK[side]} / 24%)` : HAIRLINE}`,
      backgroundColor: side ? `oklch(${TYPE_INK[side]} / 14%)` : WASH,
      color: side ? `oklch(${TYPE_INK[side]})` : INK,
      fontSize: size,
      fontWeight: 600,
      lineHeight: 1.25,
    }}
  >
    {text}
  </div>
);

const chipRow = (children: ReactNode) => (
  <div style={{ display: "flex", gap: 12, flexShrink: 0 }}>{children}</div>
);

const tagChips = (tags: (keyof typeof TAG_SIDE)[], size?: number) =>
  tags.length > 0 && chipRow(tags.map((tag) => chip(tag.toUpperCase(), TAG_SIDE[tag], size)));

const listChip = (type: Kind<"list">["listType"]) =>
  chip(LIST_LABEL[type], type === "general" ? undefined : type);

const figure = (n: number, one: string, size = 60) => (
  <div style={{ display: "flex", alignItems: "baseline", gap: 12, flexShrink: 0 }}>
    <div style={{ fontSize: size, fontWeight: 600, lineHeight: 1.1, letterSpacing: "-0.02em" }}>
      {number(n)}
    </div>
    <div style={{ fontSize: 36, lineHeight: 1.1 }}>{noun(n, one)}</div>
  </div>
);

type Placed = { art: OgArt; x: number; y: number; width: number };

const GAP = 14;

const place = ({ art, x, y, width }: Placed, key: number) =>
  photocard(art, width, key, { position: "absolute", left: x, top: y });

function heroPicture(art: OgArt[]): { left: number; cards: Placed[] } {
  const [hero, second, third] = art;
  if (!hero) return { left: CARD_WIDTH, cards: [] };
  if (!second) {
    const width = 430;
    const left = CARD_WIDTH - width;
    return { left, cards: [{ art: hero, x: left, y: -17, width }] };
  }
  if (!third) {
    const width = 340;
    const left = CARD_WIDTH - 2 * width - GAP;
    return {
      left,
      cards: [
        { art: hero, x: left, y: -24, width },
        { art: second, x: left + width + GAP, y: 129, width },
      ],
    };
  }
  const heroWidth = 416;
  const width = 226;
  const left = CARD_WIDTH - width - GAP - heroWidth;
  const x = CARD_WIDTH - width;
  const top = Math.round((CARD_HEIGHT - 2 * cardHeight(width) - GAP) / 2);
  return {
    left,
    cards: [
      { art: hero, x: left, y: -6, width: heroWidth },
      { art: second, x, y: top, width },
      { art: third, x, y: top + cardHeight(width) + GAP, width },
    ],
  };
}

function wallPicture(art: OgArt[]): { left: number; cards: Placed[] } {
  const [a, b, c, d, e, f] = art;
  if (!a || !b || !c || !d || !e || !f) return heroPicture(art);
  const width = 214;
  const step = cardHeight(width) + GAP;
  const left = 548;
  const column = (index: number, top: number, cards: OgArt[]) =>
    cards.map((each, row) => ({
      art: each,
      x: left + index * (width + GAP),
      y: top + row * step,
      width,
    }));
  return {
    left,
    // the middle column starts with the foot of a card, so its offset leaves no hole at the top
    cards: [
      ...column(0, -40, [a, b]),
      ...column(1, 70 - step, [f, c, d]),
      ...column(2, -20, [e, f]),
    ],
  };
}

const canvas = (children: ReactNode) => (
  <div
    style={{
      display: "flex",
      position: "relative",
      width: "100%",
      height: "100%",
      overflow: "hidden",
      backgroundColor: PAGE,
      color: INK,
      fontFamily: "Google Sans Flex",
    }}
  >
    {children}
  </div>
);

function poster(
  { left, cards }: ReturnType<typeof heroPicture>,
  text: (width: number) => ReactNode,
  site = SITE_NAME,
) {
  const width = left - MARGIN - 36;
  return canvas(
    <>
      {cards.map(place)}
      <div
        style={{
          position: "absolute",
          left: MARGIN,
          top: MARGIN,
          bottom: MARGIN - 6,
          width,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {brand(INK, PAGE, site)}
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>{text(width)}</div>
      </div>
    </>,
  );
}

const SIDE_GAP = 32;
const POST_TOP = 196;
const POST_CARDS = 4;

/** How many of its cards each side shows: one in turn until the row is full. */
function shareOut(sides: { art: OgArt[] }[]) {
  const shown = sides.map(() => 0);
  let left = POST_CARDS;
  for (let turn = 0; turn < POST_CARDS; turn += 1)
    for (const [index, { art }] of sides.entries())
      if (left > 0 && art.length > turn) {
        shown[index]! += 1;
        left -= 1;
      }
  return shown;
}

const postHeader = (name: string, tags: Kind<"post">["tags"]) => (
  <div
    style={{
      position: "absolute",
      left: MARGIN,
      right: MARGIN,
      top: 32,
      height: 64,
      display: "flex",
      alignItems: "center",
      gap: 24,
    }}
  >
    <div style={{ display: "flex", minWidth: 0, maxWidth: tags.length > 2 ? 450 : 560 }}>
      {title(name, { width: tags.length > 2 ? 450 : 540, lines: 1, max: 60 })}
    </div>
    {tagChips(tags, 32)}
    <div style={{ display: "flex", marginLeft: "auto" }}>{brand(INK, PAGE, SITE_NAME, 28)}</div>
  </div>
);

const sideStack = ({ role, count }: Kind<"post">["sides"][number]) => (
  <div
    style={{
      display: "flex",
      flexDirection: "column",
      fontWeight: 600,
      letterSpacing: "-0.01em",
      color: `oklch(${TYPE_INK[role]})`,
    }}
  >
    <div style={{ fontSize: 46, lineHeight: 1.15 }}>{SIDE_LABEL[role]}</div>
    {count > 0 && (
      <div style={{ fontSize: count > 999 ? 52 : 76, lineHeight: 1.1 }}>{number(count)}</div>
    )}
  </div>
);

function postCard({ name, tags, sides }: Kind<"post">) {
  const shown = sides.filter(({ art }) => art.length > 0);
  if (shown.length < 2)
    return poster(heroPicture(shown[0]?.art ?? []), (width) => (
      <>
        {tagChips(tags)}
        {title(name, { width, lines: 2, max: 96 })}
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {sides.map((side) => (
            <div key={side.role}>{sideLabel(side, 48)}</div>
          ))}
        </div>
      </>
    ));

  const header = postHeader(name, tags);
  if (shown.every(({ art }) => art.length === 1) && shown.length === 2)
    return canvas(
      <>
        {header}
        {shown.map((side, index) => {
          const x = index * (CARD_WIDTH / 2 + 10);
          return (
            <div key={side.role} style={{ position: "absolute", left: x + MARGIN, top: 122 }}>
              {sideStack(side)}
            </div>
          );
        })}
        {shown.map(({ art }, index) =>
          place({ art: art[0]!, x: index === 0 ? 232 : 842, y: 122, width: 336 }, index),
        )}
      </>,
    );

  const slots = shareOut(shown);
  const total = slots.reduce((sum, n) => sum + n, 0);
  const full = total === POST_CARDS;
  const left = full ? -20 : MARGIN;
  // flush, so the strip with the last member's name is whole
  const room = (full ? CARD_WIDTH : CARD_WIDTH - MARGIN) - left;
  const gaps = (total - shown.length) * GAP + (shown.length - 1) * SIDE_GAP;
  const width = full ? Math.floor((room - gaps) / total) : 300;
  const spare = room - gaps - total * width;
  let x = left;
  const columns = shown.map((side, index) => {
    const start = x;
    const cards = side.art.slice(0, slots[index]).map((art, slot) => ({
      art,
      x: start + slot * (width + GAP),
      y: POST_TOP,
      width,
    }));
    x += slots[index]! * (width + GAP) - GAP + SIDE_GAP + spare / (shown.length - 1);
    return { side, start: Math.max(start, MARGIN), cards };
  });
  return canvas(
    <>
      {header}
      {columns.map(({ side, start }) => (
        <div key={side.role} style={{ position: "absolute", left: start, top: 122 }}>
          {sideLabel(side, 48)}
        </div>
      ))}
      {columns.flatMap(({ cards }) => cards).map(place)}
    </>,
  );
}

const sideLabel = ({ role, count }: Kind<"post">["sides"][number], size: number) => (
  <div
    style={{
      fontSize: size,
      fontWeight: 600,
      lineHeight: 1.2,
      letterSpacing: "-0.01em",
      color: `oklch(${TYPE_INK[role]})`,
    }}
  >
    {count > 0 ? `${SIDE_LABEL[role]} ${number(count)}` : SIDE_LABEL[role]}
  </div>
);

/** Plain functions, not components: React Compiler's memo hook has no renderer to run in here. */
export function layoutCard(card: OgCard) {
  switch (card.kind) {
    case "page":
      return poster(
        wallPicture(card.art),
        (width) => (
          <>
            {title(card.title, { width, lines: 3, max: card.art.length > 0 ? 104 : 160 })}
            {line(card.description, width, INK_MUTED, 4, 34)}
          </>
        ),
        brandText(card),
      );
    case "profile":
      return poster(heroPicture(card.art), (width) => (
        <>
          {title(card.name, { width, lines: 3, max: card.art.length > 0 ? 108 : 160 })}
          {card.counts && (
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {figure(card.counts.owned, "objekt")}
              {line(
                `${number(card.counts.collections)} ${noun(card.counts.collections, "collection")}`,
                width,
                INK_MUTED,
              )}
            </div>
          )}
        </>
      ));
    case "list":
      return poster(heroPicture(card.art), (width) => (
        <>
          {chipRow(listChip(card.listType))}
          {title(card.name, { width, lines: 4, max: 96 })}
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {figure(card.count, "objekt", 52)}
            {card.owner && line(`by ${card.owner}`, width, INK_MUTED)}
          </div>
        </>
      ));
    case "person":
      return poster(heroPicture(card.art), (width) => (
        <>
          {tagChips(card.tags)}
          {title(card.name, { width, lines: 3, max: 96 })}
          {figure(card.postCount, "trade post", 52)}
        </>
      ));
    case "post":
      return postCard(card);
    case "objekt":
      return poster(heroPicture([card.art]), (width) => (
        <>
          {chipRow(chip(card.artist))}
          {title(card.name, { width, lines: 3, max: 120 })}
          {line(`${card.season} · ${card.class}`, width, INK_MUTED, 1, 40)}
        </>
      ));
  }
}
