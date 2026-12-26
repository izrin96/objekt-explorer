import type { CSSProperties, ReactNode } from "react";

import type { OgArt, OgCard } from "@/features/og/card";
import { SITE_NAME } from "@/lib/utils";

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

const MARGIN = 44;
const GAP = 14;
const PHOTOCARD = 1083 / 1673;
const FULL_HEIGHT = CARD_HEIGHT - 2 * MARGIN;
const HALF_HEIGHT = (FULL_HEIGHT - GAP) / 2;
const PAGE_OF_SIX = 6;

const PAGE = "oklch(0.158 0.004 285.898)";
const INK = "oklch(0.965 0.002 284.795)";
const INK_MUTED = "oklch(0.7 0.008 285.778)";
const WASH = "oklch(1 0 0 / 5%)";
const HAIRLINE = "oklch(1 0 0 / 7%)";
const TYPE_INK = {
  have: "0.8 0.12 182",
  want: "0.84 0.135 78",
  sale: "0.78 0.14 352",
} as const;

type Side = keyof typeof TYPE_INK;
type Kind<K extends OgCard["kind"]> = Extract<OgCard, { kind: K }>;

const TAG_SIDE = { wtt: "have", wtb: "want", wts: "sale" } as const;
const LIST_LABEL = { general: "List", have: "Have list", want: "Want list", sale: "Sale list" };
const SIDE_LABEL = { have: "Have", want: "Want", sale: "Sale" };

const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

const TEXT_WIDTH = CARD_WIDTH - 3 * MARGIN - FULL_HEIGHT * PHOTOCARD;
const FULL_WIDTH_CHAR =
  /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\u{1f300}-\u{1faff}\u{20000}-\u{3fffd}]/u;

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
  Array.from(new Intl.Segmenter().segment(text)).reduce(
    (sum, { segment }) => sum + (segment.codePointAt(0)! >= 0x1100 ? 1.8 : 1),
    0,
  );

function titleSize(text: string) {
  const units = widthUnits(text);
  if (units <= 16) return 84;
  if (units <= 32) return 68;
  return units <= 60 ? 54 : 46;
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

const title = (
  text: string,
  size = titleSize(text),
  lines = size > 60 ? 3 : 4,
  width = TEXT_WIDTH,
) => (
  <div
    style={{
      fontFamily: "Instrument Sans",
      fontWeight: 600,
      fontSize: size,
      lineHeight: 1.12,
      letterSpacing: "-0.025em",
      wordBreak: /\p{Script=Hangul}/u.test(text) ? "keep-all" : "normal",
      ...clamp(lines),
    }}
  >
    {cut(text, size, lines, width)}
  </div>
);

const LINE_SIZE = 36;

const line = (text: string, color = INK_MUTED, lines = 1) => (
  <div
    style={{
      fontSize: LINE_SIZE,
      lineHeight: 1.3,
      color,
      ...clamp(lines),
    }}
  >
    {cut(text, LINE_SIZE, lines, TEXT_WIDTH)}
  </div>
);

const chip = (text: string, side?: Side) => (
  <div
    key={text}
    style={{
      display: "flex",
      padding: "4px 16px",
      borderRadius: 10,
      border: `2px solid ${side ? `oklch(${TYPE_INK[side]} / 20%)` : HAIRLINE}`,
      backgroundColor: side ? `oklch(${TYPE_INK[side]} / 16%)` : WASH,
      color: side ? `oklch(${TYPE_INK[side]})` : INK,
      fontSize: 34,
      fontWeight: 600,
      lineHeight: 1.3,
    }}
  >
    {text}
  </div>
);

const chips = (children: ReactNode) => (
  <div style={{ display: "flex", gap: 12, flexShrink: 0 }}>{children}</div>
);

const tagChips = (tags: (keyof typeof TAG_SIDE)[]) =>
  tags.length > 0 && chips(tags.map((tag) => chip(tag.toUpperCase(), TAG_SIDE[tag])));

const brand = (text = SITE_NAME) => (
  <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 32, fontWeight: 600 }}>
    <svg width={42} height={42} viewBox="0 0 256 256">
      <rect width="256" height="256" rx="74.67" fill="#FBFBFB" />
      <path
        transform="translate(53.33 53.33) scale(0.5833)"
        fill="#09090B"
        d="M225.6,62.64l-88-48.17a19.91,19.91,0,0,0-19.2,0l-88,48.17A20,20,0,0,0,20,80.19v95.62a20,20,0,0,0,10.4,17.55l88,48.17a19.89,19.89,0,0,0,19.2,0l88-48.17A20,20,0,0,0,236,175.81V80.19A20,20,0,0,0,225.6,62.64ZM128,36.57,200,76,128,115.4,56,76ZM44,96.79l72,39.4v76.67L44,173.44Zm96,116.07V136.19l72-39.4v76.65Z"
      />
    </svg>
    {text}
  </div>
);

function sleeve(art: OgArt | undefined, height: number, key: number) {
  const width = Math.round(height * PHOTOCARD);
  const box = { width, height: Math.round(height), borderRadius: width * 0.054, flexShrink: 0 };
  if (!art)
    return (
      <div key={key} style={{ ...box, backgroundColor: WASH, border: `2px solid ${HAIRLINE}` }} />
    );
  return (
    <div key={key} style={{ ...box, display: "flex", position: "relative", overflow: "hidden" }}>
      {/* inset, or its colour would tint the smoothed edge of the art over it */}
      <div
        style={{
          position: "absolute",
          inset: 2,
          borderRadius: box.borderRadius,
          backgroundColor: art.backgroundColor,
        }}
      />
      <img
        src={art.src}
        alt=""
        style={{ position: "relative", width: "100%", height: "100%", objectFit: "cover" }}
      />
    </div>
  );
}

const row = (slots: (OgArt | undefined)[], height: number) => (
  <div key={slots.length} style={{ display: "flex", gap: GAP }}>
    {slots.map((art, index) => sleeve(art, height, index))}
  </div>
);

function binderPage(art: OgArt[]) {
  if (art.length === 1) return row(art, FULL_HEIGHT);
  if (art.length === 2) return row(art, 420);
  if (art.length === 3) return row(art, 300);
  const slots = art.length === 4 ? 4 : PAGE_OF_SIX;
  const page = Array.from({ length: slots }, (_, index) => art[index]);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: GAP }}>
      <div style={{ display: "flex" }}>{row(page.slice(0, slots / 2), HALF_HEIGHT)}</div>
      <div style={{ display: "flex" }}>{row(page.slice(slots / 2), HALF_HEIGHT)}</div>
    </div>
  );
}

const canvas = (children: ReactNode, direction: "row" | "column") => (
  <div
    style={{
      display: "flex",
      flexDirection: direction,
      width: "100%",
      height: "100%",
      padding: MARGIN,
      backgroundColor: PAGE,
      color: INK,
      fontFamily: "Google Sans Flex",
    }}
  >
    {children}
  </div>
);

const beside = (art: OgArt[], text: ReactNode, footer = brand()) =>
  canvas(
    <>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
          minWidth: 0,
          marginRight: MARGIN,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>{text}</div>
        {footer}
      </div>
      <div style={{ display: "flex", alignItems: "center", flexShrink: 0 }}>{binderPage(art)}</div>
    </>,
    "row",
  );

function postCard({ name, tags, sides }: Kind<"post">) {
  const [first] = sides;
  if (!first || sides.length === 1)
    return beside(
      first?.art ?? [],
      <>
        {tagChips(tags)}
        {title(name)}
        {first && first.count > 0 && line(count(first.count, "objekt"))}
      </>,
    );
  const perSide = sides.length === 2 && sides.some(({ art }) => art.length > 2) ? 3 : 2;
  const sideWidth = (CARD_WIDTH - MARGIN * (sides.length + 1)) / sides.length;
  const cardHeight = Math.min(310, (sideWidth - GAP * (perSide - 1)) / perSide / PHOTOCARD);
  return canvas(
    <>
      <div style={{ display: "flex", justifyContent: "space-between", gap: MARGIN }}>
        <div style={{ display: "flex", minWidth: 0 }}>{title(name, 60, 1, CARD_WIDTH)}</div>
        <div style={{ display: "flex", alignItems: "center" }}>{tagChips(tags)}</div>
      </div>
      <div style={{ display: "flex", gap: MARGIN, marginTop: 28 }}>
        {sides.map(({ role, count: total, art }) => (
          <div
            key={role}
            style={{ display: "flex", flexDirection: "column", flex: 1, gap: 14, minWidth: 0 }}
          >
            <div
              style={{
                fontSize: 40,
                fontWeight: 600,
                lineHeight: 1.2,
                color: `oklch(${TYPE_INK[role]})`,
              }}
            >
              {total > 0 ? `${SIDE_LABEL[role]} ${total.toLocaleString("en")}` : SIDE_LABEL[role]}
            </div>
            {row(
              Array.from({ length: perSide }, (_, index) => art[index]),
              cardHeight,
            )}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", marginTop: "auto" }}>{brand()}</div>
    </>,
    "column",
  );
}

/** Plain functions, not components: React Compiler's memo hook has no renderer to run in here. */
export function layoutCard(card: OgCard) {
  switch (card.kind) {
    case "page":
      return beside(
        card.art,
        <>
          {title(card.title)}
          {line(card.description, INK_MUTED, 4)}
        </>,
        brand(card.title === SITE_NAME ? "objekt.top" : SITE_NAME),
      );
    case "profile":
      return beside(
        card.art,
        <>
          {title(card.name)}
          {card.counts && (
            <div style={{ display: "flex", flexDirection: "column" }}>
              {line(count(card.counts.owned, "objekt"), INK)}
              {line(count(card.counts.collections, "collection"))}
            </div>
          )}
        </>,
      );
    case "list":
      return beside(
        card.art,
        <>
          {chips(
            chip(
              LIST_LABEL[card.listType],
              card.listType === "general" ? undefined : card.listType,
            ),
          )}
          {title(card.name)}
          <div style={{ display: "flex", flexDirection: "column" }}>
            {line(count(card.count, "objekt"), INK)}
            {card.owner && line(`by ${card.owner}`)}
          </div>
        </>,
      );
    case "person":
      return beside(
        card.art,
        <>
          {tagChips(card.tags)}
          {title(card.name)}
          {line(count(card.postCount, "trade post"))}
        </>,
      );
    case "post":
      return postCard(card);
    case "objekt":
      return beside(
        [card.art],
        <>
          {chips(chip(card.artist))}
          {title(card.name)}
          {line(`${card.season} · ${card.class}`)}
        </>,
      );
  }
}
