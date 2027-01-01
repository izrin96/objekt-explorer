import type { PostRatio } from "@repo/api/schemas/trade-ratio";
import type { ObjektVersion } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { Link } from "@tanstack/react-router";
import { type ReactNode, memo } from "react";

import { getListLinkOption } from "@/features/list/list-link";
import { LIST_TYPE_LABEL, LIST_TYPE_TONE } from "@/features/list/list-type-labels";
import { RatioChip } from "@/features/list/ratio-chip";
import { type RatioSide, ratioName } from "@/features/list/ratio-text";
import { collectionName } from "@/features/objekt/collection-name";
import { ObjektCard, QTY_BADGE, RATIO_ON_CARD } from "@/features/objekt/objekt-card";
import { asReprint, versionName } from "@/features/objekt/reprint";
import { NEAR_RING, RING, SlugTile } from "@/features/objekt/thumb-grid";
import { useElementSize } from "@/hooks/use-element-size";
import { nearRingText } from "@/lib/near-text";
import { formatCount } from "@/lib/number";
import { TONE_INK } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import type { Surface } from "./browse-search";
import type { NearOpen, OpenSideObjekt } from "./near";
import { type OfferRule, offerRuleText } from "./offer-rule";
import type { PostSideData } from "./post-types";
import { fitCount, hiddenCopies } from "./strip-fit";
import { PostRatioWords } from "./trade-row";

const FIT = { thumb: 40, gap: 6, fallback: 4, lines: 1 };

const STACK_COUNT = cn(QTY_BADGE, "pointer-events-none absolute start-0.5 top-0.5");

type StripItem = {
  key: string | number;
  slug: string;
  qty?: number;
  ringed?: boolean;
  near?: NearOpen;
  ratio?: number;
  reprint?: boolean;
  version?: ObjektVersion;
};

export function PostStrip({
  lead,
  label,
  tone,
  items,
  hidden = 0,
  copies,
  collections,
  onOpen,
  more,
  othersLink,
  rules,
  ratioSide,
  note,
}: {
  lead?: ReactNode;
  label: ReactNode;
  tone: string;
  items: readonly StripItem[];
  hidden?: number;
  copies?: number;
  collections: Readonly<Record<string, ValidObjekt | undefined>>;
  onOpen: OpenSideObjekt;
  more: (count: number) => ReactNode;
  othersLink?: ReactNode;
  rules?: ReactNode;
  ratioSide?: RatioSide;
  note?: ReactNode;
}) {
  const [ref, { width }] = useElementSize<HTMLUListElement>();
  const [linkRef, { width: linkWidth }] = useElementSize<HTMLLIElement>();
  const places = items.length + (hidden > 0 ? 1 : 0);
  const shown = items.slice(0, fitCount(width, places, { ...FIT, reserve: linkWidth }));
  const rest =
    copies === undefined ? items.length - shown.length + hidden : hiddenCopies(copies, shown);

  return (
    <section className="flex min-w-0 flex-col gap-1">
      <h3 className={cn("flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs", tone)}>
        {lead}
        {label}
      </h3>
      {rules}
      <ul ref={ref} className="-m-1 flex items-start gap-1.5 overflow-hidden p-1">
        {shown.map((item) => (
          <StripTile
            key={item.key}
            slug={item.slug}
            qty={item.qty ?? 1}
            ringed={item.ringed ?? false}
            near={item.near}
            collection={asReprint(collections[item.slug], item.reprint)}
            onOpen={onOpen}
            version={item.version}
            ratio={item.ratio}
            ratioSide={ratioSide}
          />
        ))}
        {rest > 0 ? <li className="@container w-10 shrink-0">{more(rest)}</li> : null}
        {othersLink ? (
          <li ref={linkRef} className="shrink-0 self-center">
            {othersLink}
          </li>
        ) : null}
      </ul>
      {note}
    </section>
  );
}

const StripTile = memo(function StripTile({
  slug,
  qty,
  ringed,
  near,
  collection,
  onOpen,
  version,
  ratio,
  ratioSide,
}: {
  version: ObjektVersion | undefined;
  slug: string;
  qty: number;
  ringed: boolean;
  near: NearOpen | undefined;
  collection: ValidObjekt | undefined;
  onOpen: OpenSideObjekt;
  ratio: number | undefined;
  ratioSide: RatioSide | undefined;
}) {
  const stacked = qty > 1;
  const description = near
    ? nearRingText(near.verb, qty)
    : stacked
      ? ringed
        ? m.trade_stack_copies_ring({ count: formatCount(qty) })
        : m.trade_stack_copies({ count: formatCount(qty) })
      : ringed
        ? m.trade_match_ring()
        : undefined;
  const ring = ringed ? RING : near ? NEAR_RING : undefined;
  const name = versionName(collectionName(slug, collection), version);
  return (
    <li
      className={cn("@container relative w-10 shrink-0", stacked && "[--reprint-top:--spacing(5)]")}
      title={
        ratio !== undefined && ratioSide
          ? ratioName(ratio, ratioSide, { owner: false, name })
          : collection && name
      }
    >
      {collection ? (
        <ObjektCard
          objekt={collection}
          image="thumbnail"
          hideLabel
          version={version}
          onOpen={(objekt) => onOpen(objekt, { near })}
          className={ring}
          description={description}
        />
      ) : (
        <SlugTile className={cn("text-xxs p-0.5", ring)}>
          {slug}
          {description ? <span className="sr-only">{description}</span> : null}
        </SlugTile>
      )}
      {stacked ? (
        <span aria-hidden className={STACK_COUNT}>
          {qty}
        </span>
      ) : null}
      {ratio !== undefined && ratioSide ? (
        <RatioChip
          ratio={ratio}
          side={ratioSide}
          owner={false}
          name={name}
          className={RATIO_ON_CARD}
        />
      ) : null}
    </li>
  );
});

function sideWording(side: PostSideData, surface: Surface) {
  const role = LIST_TYPE_LABEL[side.role]();
  if (surface === "browse") return { role, none: m.trade_strip_none_match() };
  const wanted = side.role === "want";
  return {
    role,
    none: wanted ? m.trade_strip_none_you_have() : m.trade_strip_none_you_want(),
  };
}

function notedSides(sides: readonly PostSideData[]) {
  const seen = new Set<string>();
  return sides.filter((side) => {
    const text = side.list.description?.replace(/\s+/g, " ").trim();
    if (!text || seen.has(text)) return false;
    seen.add(text);
    return true;
  });
}

export function SideNotes({ sides }: { sides: readonly PostSideData[] }) {
  const noted = notedSides(sides);
  if (noted.length === 0) return null;
  return (
    <div className="border-border flex flex-col gap-1 border-s-2 ps-2.5">
      {noted.map((side) => (
        <p
          key={side.list.id}
          className="text-muted-foreground line-clamp-8 text-xs text-pretty break-words whitespace-pre-wrap"
        >
          {noted.length > 1 ? (
            <>
              <span className={TONE_INK[LIST_TYPE_TONE[side.role]]}>
                {LIST_TYPE_LABEL[side.role]()}
              </span>{" "}
            </>
          ) : null}
          {side.list.description}
        </p>
      ))}
    </div>
  );
}

export function OfferRuleNote({
  rule,
  inStrip = false,
  ratio,
  unmet = false,
}: {
  rule: OfferRule;
  inStrip?: boolean;
  ratio?: PostRatio;
  /** the post takes only its Want, and the viewer has none of it */
  unmet?: boolean;
}) {
  return (
    <p className="text-muted-foreground text-xs text-pretty">
      {ratio ? (
        <>
          <PostRatioWords ratio={ratio} badgeClassName="-my-1 align-middle" />
          <span aria-hidden> · </span>
        </>
      ) : null}
      {inStrip ? null : (
        <>
          <span className={TONE_INK[LIST_TYPE_TONE.want]}>{LIST_TYPE_LABEL.want()}</span>
          <span aria-hidden> · </span>
        </>
      )}
      <span className={rule === "open" || unmet ? "text-foreground" : undefined}>
        {offerRuleText(rule)}
      </span>
    </p>
  );
}

export const SIDE_LINK =
  "focus-visible:ring-ring rounded-sm underline-offset-2 outline-none hover:underline focus-visible:ring-2";

export function SeeAllButton({
  side,
  label,
  onClick,
}: {
  side: PostSideData;
  label?: string;
  onClick: () => void;
}) {
  const text = side.hasRules
    ? m.trade_strip_see_all_rules()
    : m.trade_strip_see_all({ total: formatCount(side.allCount) });
  return (
    <button
      type="button"
      aria-label={`${text}, ${LIST_TYPE_LABEL[side.role]()}, ${label ?? side.list.name}`}
      className={cn(
        "text-muted-foreground hover:text-foreground cursor-pointer py-1 text-xs whitespace-nowrap underline",
        SIDE_LINK,
      )}
      onClick={onClick}
    >
      {text}
    </button>
  );
}

export function EmptySide({
  side,
  surface,
  label,
  onShowAll,
}: {
  side: PostSideData;
  surface: Surface;
  label?: string;
  onShowAll: () => void;
}) {
  const wording = sideWording(side, surface);
  const text = (
    <>
      {wording.role}
      {" · "}
      {side.others === 0 ? m.trade_strip_none_listed() : wording.none}
    </>
  );
  if (side.others > 0) {
    return (
      <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
        <span>{text}</span>
        {side.hasRules || side.allCount > 0 ? (
          <SeeAllButton side={side} label={label} onClick={onShowAll} />
        ) : null}
      </p>
    );
  }
  if (label !== undefined) {
    return <span className="text-muted-foreground w-fit text-xs">{text}</span>;
  }
  return (
    <Link
      {...getListLinkOption(side.list)}
      className={cn("text-muted-foreground hover:text-foreground w-fit text-xs", SIDE_LINK)}
    >
      {text}
    </Link>
  );
}
