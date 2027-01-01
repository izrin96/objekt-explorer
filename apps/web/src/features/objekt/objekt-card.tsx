import { CheckIcon, LockSimpleIcon, PushPinIcon } from "@phosphor-icons/react";
import type { ObjektVersion } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, use } from "react";

import { Badge } from "@/components/ui/badge";
import { useLongPress } from "@/hooks/use-long-press";
import { activateOnKey } from "@/lib/a11y";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { selectIsSelecting, useSelection } from "@/stores/selection";
import { useSettings } from "@/stores/settings";

import { ObjektArtwork } from "./objekt-artwork";
import { ObjektNote } from "./objekt-note";
import { getCollectionShortNo, isObjektOwned } from "./objekt-utils";
import { PRICE_BUTTON, type PriceLine, PriceLines } from "./price-lines";
import { isReprint, versionName } from "./reprint";
import { VersionChip } from "./reprint-chip";
import { ReprintRimWithStars } from "./reprint-glow";
import { SelectionOrderContext } from "./selection-order";

export const QTY_BADGE =
  "border-input bg-background text-foreground grid h-4 min-w-4 place-items-center rounded-full border px-1 text-xxs leading-none font-medium shadow-xs @[9rem]:h-5 @[9rem]:min-w-5 @[9rem]:px-1.5 @[9rem]:text-xs";
export const RATIO_ON_CARD =
  "text-xxs sm:text-xxs bg-background dark:bg-background pointer-events-none absolute end-0.5 bottom-0.5 h-4 px-0.5 shadow-xs sm:h-4 @[9rem]:end-1 @[9rem]:bottom-1 @[9rem]:h-5 @[9rem]:px-1 @[9rem]:text-xs";

const priceClass = "text-xxs text-center leading-tight font-semibold text-balance @[9rem]:text-xs";

type ObjektCardProps<T extends ValidObjekt> = {
  objekt: T;
  selected?: boolean;
  onToggleSelect?: (objekt: T) => void;
  longPressSelect?: boolean;
  onOpen?: (objekt: T) => void;
  pin?: boolean;
  lock?: boolean;
  qty?: number;
  price?: string;
  priceMuted?: boolean;
  priceConverted?: string;
  onPriceClick?: (objekt: T) => void;
  priceLines?: PriceLine[];
  note?: string | null;
  badge?: ReactNode;
  cornerBadge?: ReactNode;
  hideLabel?: boolean;
  unobtainable?: boolean;
  untransferable?: boolean;
  reprint?: boolean;
  reprintDecorative?: boolean;
  version?: ObjektVersion | null;
  faded?: boolean;
  hideSerial?: boolean;
  image?: "thumbnail" | "front";
  priority?: boolean;
  fetchPriority?: "high";
  description?: string;
  children?: ReactNode;
  className?: string;
  imageClassName?: string;
};

export const objektControlClass =
  "bg-background/85 text-foreground grid size-[16cqi] min-h-6 min-w-6 cursor-pointer place-items-center p-[max(4cqi,4px)] outline-none focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-inset [&>svg]:size-full";

const hoverOnlyClass =
  "opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100";

export function ObjektCard<T extends ValidObjekt>({
  objekt,
  selected = false,
  onToggleSelect,
  longPressSelect = true,
  onOpen,
  pin,
  lock,
  qty,
  price,
  priceMuted,
  priceConverted,
  onPriceClick,
  priceLines,
  note,
  badge,
  cornerBadge,
  hideLabel,
  unobtainable = false,
  untransferable = false,
  reprint = isReprint(objekt),
  reprintDecorative,
  version,
  faded = false,
  hideSerial = false,
  image = "thumbnail",
  priority = false,
  fetchPriority,
  description,
  children,
  className,
  imageClassName,
}: ObjektCardProps<T>) {
  const hideLabelSetting = useSettings((s) => s.hideLabel);
  const selecting = useSelection(selectIsSelecting);
  const order = use(SelectionOrderContext);

  const labelHidden = hideLabel ?? hideLabelSetting;
  const openable = onOpen !== undefined;
  const selectMode = onToggleSelect !== undefined && selecting;
  const shortNo = getCollectionShortNo(objekt);
  const shownVersion = reprint ? "reprint" : version;
  const serialHidden = hideSerial || (qty !== undefined && qty > 1);
  const serial = !serialHidden && isObjektOwned(objekt) ? objekt.serial : undefined;
  // with a price, the note sits in the price caption
  const loneNote = price === undefined && !priceLines ? note : null;
  const caption =
    !labelHidden ||
    unobtainable ||
    untransferable ||
    price !== undefined ||
    badge != null ||
    !!loneNote;

  const { handlers, consumeClick } = useLongPress({
    disabled: onToggleSelect === undefined || !longPressSelect,
    onLongPress: () => onToggleSelect?.(objekt),
  });

  const interactive = openable || onToggleSelect !== undefined;

  const select = (range: boolean) => {
    if (range && order !== null) useSelection.getState().selectRange(order, objekt.id);
    else onToggleSelect?.(objekt);
  };

  const activate = (range: boolean) => {
    if (selectMode) select(range);
    else if (openable) onOpen(objekt);
  };

  return (
    <div className={cn("group @container isolate flex min-w-0 flex-col gap-1.5", className)}>
      {/* the corner controls sit beside the card body, not in it: a button's
          children are presentational, so a nested control loses its name */}
      <div className={cn("relative", imageClassName)}>
        <div
          role={interactive ? "button" : undefined}
          tabIndex={interactive ? 0 : undefined}
          aria-pressed={selectMode ? selected : undefined}
          {...handlers}
          onClick={
            interactive
              ? (event) => {
                  if (consumeClick()) return;
                  activate(event.shiftKey);
                }
              : undefined
          }
          // a shift-click would otherwise extend the page's text selection
          onMouseDown={
            interactive
              ? (event) => {
                  if (event.shiftKey) event.preventDefault();
                }
              : undefined
          }
          onKeyDown={
            interactive
              ? (event) => activateOnKey(event, () => activate(event.shiftKey))
              : undefined
          }
          className={cn(
            "rounded-photocard bg-secondary aspect-photocard relative w-full overflow-hidden outline-none select-none",
            "touch-manipulation [-webkit-touch-callout:none]",
            interactive && "cursor-pointer",
            interactive && !selected && "focus-visible:ring-ring focus-visible:ring-2",
            selected &&
              "ring-accent-solid ring-[3cqw] focus-visible:outline-2 focus-visible:outline-offset-[calc(1.5cqw-1px)] focus-visible:outline-white focus-visible:outline-solid",
          )}
        >
          <ObjektArtwork
            objekt={objekt}
            image={image}
            hideSerial={serialHidden}
            priority={priority}
            fetchPriority={fetchPriority}
            alt={version ? versionName(`${objekt.member} ${shortNo}`, version) : undefined}
          />

          {(pin || lock) && (
            <div
              aria-hidden="true"
              className="rounded-br-photocard pointer-events-none absolute top-0 left-0 flex items-start gap-x-[3cqi] overflow-hidden p-[4cqi]"
              style={{ backgroundColor: objekt.backgroundColor, color: objekt.textColor }}
            >
              {pin && <PushPinIcon weight="bold" className="size-[8cqi]" />}
              {lock && <LockSimpleIcon weight="bold" className="size-[8cqi]" />}
            </div>
          )}

          {shownVersion === "reprint" && <ReprintRimWithStars />}

          {shownVersion && (
            <VersionChip
              version={shownVersion}
              // the artwork's name already says a wanted version
              decorative={reprintDecorative || !!version}
              className={cn(
                "pointer-events-none absolute start-0.5 top-(--reprint-top,--spacing(0.5)) shadow-xs @[9rem]:start-1 @[9rem]:top-(--reprint-top,--spacing(1)) @[9rem]:h-5 @[9rem]:px-1 @[9rem]:text-xs",
                (pin || lock) && "[--reprint-top:calc(16cqi+--spacing(0.5))]",
              )}
            />
          )}

          {faded && (
            <div
              aria-hidden="true"
              className="bg-background/65 pointer-events-none absolute inset-0"
            />
          )}

          {qty !== undefined && (
            <div
              className={cn(
                QTY_BADGE,
                "pointer-events-none absolute start-0.5 bottom-0.5 @[9rem]:start-1 @[9rem]:bottom-1",
              )}
            >
              {qty}
            </div>
          )}

          {/* last, so the name reads the count before it */}
          {description !== undefined && <span className="sr-only">{description}</span>}
        </div>
        {cornerBadge}

        {(onToggleSelect || children) && (
          <div
            className={cn(
              "rounded-bl-photocard rounded-tr-photocard absolute top-0 right-0 z-10 flex items-center overflow-hidden",
              // the clip would cut the corners off a square focus ring
              "[&_button:last-child]:rounded-tr-photocard not-has-[>button]:[&_button]:rounded-bl-photocard [&>button]:rounded-bl-photocard",
              !selected && !selectMode && hoverOnlyClass,
            )}
          >
            {onToggleSelect && (
              <button
                type="button"
                aria-label={selected ? m.objekt_deselect_aria() : m.objekt_select_aria()}
                aria-pressed={selected}
                onClick={(event) => {
                  event.stopPropagation();
                  select(event.shiftKey);
                }}
                onKeyDown={(event) => event.stopPropagation()}
                className={cn(
                  objektControlClass,
                  selected && "bg-accent-solid text-white focus-visible:ring-white",
                )}
              >
                <CheckIcon weight="bold" />
              </button>
            )}
            {children}
          </div>
        )}
      </div>

      {caption && (
        <div className={cn("flex min-w-0 flex-col gap-1.5", faded && "opacity-60")}>
          {!labelHidden && (
            <p className="text-xxs text-center leading-tight text-balance @[9rem]:text-xs">
              <span className="font-medium">{objekt.member}</span>{" "}
              <span className="font-medium whitespace-nowrap">{shortNo}</span>
              {serial !== undefined && (
                <>
                  {" "}
                  <span className="font-medium whitespace-nowrap">#{serial}</span>
                </>
              )}
            </p>
          )}

          {unobtainable && (
            <Badge variant="error" size="sm" className="self-center">
              {m.objekt_unobtainable()}
            </Badge>
          )}

          {untransferable && (
            <Badge variant="error" size="sm" className="self-center">
              {m.offer_flag_not_transferable()}
            </Badge>
          )}

          {(badge != null || loneNote) && (
            <div className="flex flex-wrap items-center justify-center gap-x-1">
              {badge}
              {loneNote ? <ObjektNote note={loneNote} /> : null}
            </div>
          )}

          {priceLines ? (
            <PriceLines lines={priceLines} converted={priceConverted} />
          ) : price !== undefined ? (
            <PriceCaption
              price={price}
              priceMuted={priceMuted}
              priceConverted={priceConverted}
              note={note}
              onPriceClick={onPriceClick ? () => onPriceClick(objekt) : undefined}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}

export function PriceCaption({
  price,
  priceMuted,
  priceConverted,
  note,
  onPriceClick,
}: {
  price: string;
  priceMuted?: boolean;
  priceConverted?: string;
  note?: string | null;
  onPriceClick?: () => void;
}) {
  const tone = priceMuted ? "text-muted-foreground" : "text-foreground";
  return (
    <div className="flex min-w-0 flex-col items-center">
      <div className="flex min-w-0 flex-wrap items-center justify-center gap-x-1">
        {onPriceClick ? (
          <button
            type="button"
            onClick={onPriceClick}
            className={cn(priceClass, PRICE_BUTTON, tone)}
          >
            {price}
          </button>
        ) : (
          <span className={cn(priceClass, tone)}>{price}</span>
        )}
        {note ? <ObjektNote note={note} /> : null}
      </div>
      {priceConverted !== undefined && (
        <span className={cn(priceClass, "text-muted-foreground font-normal")}>
          ≈{priceConverted}
        </span>
      )}
    </div>
  );
}
