import type { ObjektVersion } from "@repo/lib/reprint";

import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { ReprintChip } from "./reprint-chip";

export type PriceLine = {
  key: number;
  text: string;
  muted: boolean;
  note: string | null;
  version: ObjektVersion | null;
  onPriceClick?: () => void;
};

const LINES_SHOWN = 3;

export const PRICE_BUTTON =
  "focus-visible:ring-ring cursor-pointer rounded-xs underline-offset-2 outline-none hover:underline focus-visible:ring-2";
const cardText = "text-xxs leading-tight @[9rem]:text-xs";
const lineButton = cn(cardText, PRICE_BUTTON, "pointer-coarse:py-1.5");
const popupClass = "max-w-64 text-sm whitespace-pre-line wrap-anywhere";

function LinePrice({ line, className }: { line: PriceLine; className: string }) {
  const { text, muted, onPriceClick } = line;
  const look = cn(className, "shrink-0 font-semibold", muted && "text-muted-foreground");
  return onPriceClick ? (
    <button type="button" onClick={onPriceClick} className={look}>
      {text}
    </button>
  ) : (
    <span className={look}>{text}</span>
  );
}

export function LineVersion({
  version,
  className,
}: Pick<PriceLine, "version"> & { className?: string }) {
  if (version === "reprint") return <ReprintChip className="self-center align-middle" />;
  return version === "original" ? (
    <span className={cn(className, "text-muted-foreground shrink-0")}>{m.objekt_original()}</span>
  ) : null;
}

export function PriceLines({ lines, converted }: { lines: PriceLine[]; converted?: string }) {
  const rest = lines.slice(LINES_SHOWN);
  return (
    <div className="flex min-w-0 flex-col items-center gap-0.5">
      <ul className="flex max-w-full min-w-0 flex-col items-center gap-0.5">
        {lines.slice(0, LINES_SHOWN).map((line) => (
          <li
            key={line.key}
            className="flex max-w-full min-w-0 items-baseline justify-center gap-x-1"
          >
            <LineVersion version={line.version} className={cardText} />
            <LinePrice line={line} className={line.onPriceClick ? lineButton : cardText} />
            {line.note ? (
              <Popover>
                <PopoverTrigger
                  openOnHover
                  className={cn(lineButton, "text-muted-foreground min-w-0 truncate")}
                >
                  {line.note}
                </PopoverTrigger>
                <PopoverPopup padding="sm" aria-label={m.objekt_note()} className={popupClass}>
                  {line.note}
                </PopoverPopup>
              </Popover>
            ) : null}
          </li>
        ))}
      </ul>
      {rest.length > 0 ? (
        <Popover>
          <PopoverTrigger openOnHover className={cn(lineButton, "text-muted-foreground")}>
            {m.selection_more_count({ count: formatCount(rest.length) })}
          </PopoverTrigger>
          <PopoverPopup
            padding="sm"
            aria-label={m.list_manage_objekt_set_price_label()}
            className={popupClass}
          >
            <ul className="flex flex-col gap-1">
              {rest.map((line) => (
                <li key={line.key}>
                  <LineVersion version={line.version} />{" "}
                  <LinePrice
                    line={line}
                    className={line.onPriceClick ? cn(PRICE_BUTTON, "pointer-coarse:py-1") : ""}
                  />{" "}
                  <span className="text-muted-foreground">{line.note}</span>
                </li>
              ))}
            </ul>
          </PopoverPopup>
        </Popover>
      ) : null}
      {converted !== undefined && (
        <span className={cn(cardText, "text-muted-foreground")}>≈{converted}</span>
      )}
    </div>
  );
}
