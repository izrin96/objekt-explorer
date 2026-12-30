import {
  ArrowsLeftRightIcon,
  CaretDownIcon,
  CheckIcon,
  MinusIcon,
  QuestionMarkIcon,
} from "@phosphor-icons/react";
import { type ReactNode, useRef } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { LIST_TYPE_LABEL, LIST_TYPE_TONE } from "@/features/list/list-type-labels";
import { postRatioText } from "@/features/list/ratio-text";
import { TagBadge } from "@/features/list/tag-label";
import { NEAR_RING, RING } from "@/features/objekt/thumb-grid";
import { TONE_INK } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

function Mark({ number }: { number: number }) {
  return (
    <span
      aria-hidden
      className="bg-foreground text-background text-xxs grid size-4 shrink-0 place-items-center rounded-full font-semibold"
    >
      {number}
    </span>
  );
}

function Card({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("bg-muted-foreground/24 aspect-photocard w-7 rounded-xs", className)}
    />
  );
}

function PictureSide({ role, mark }: { role: "have" | "want"; mark?: number }) {
  return (
    <span className="flex flex-col items-start gap-1.5">
      <span className={TONE_INK[LIST_TYPE_TONE[role]]}>{LIST_TYPE_LABEL[role]()}</span>
      <span className="flex items-center gap-1.5">
        <span className="relative flex">
          <Card className={RING} />
          {mark ? (
            <span className="absolute -end-2 -bottom-1.5">
              <Mark number={mark} />
            </span>
          ) : null}
        </span>
        <Card />
      </span>
    </span>
  );
}

function PostPicture() {
  return (
    <div
      role="img"
      aria-label={m.trade_help_picture()}
      className="flex flex-col gap-2 rounded-md border p-2.5 text-xs"
    >
      <span className="flex items-center gap-1.5">
        <TagBadge tag="wtt" />
        <Mark number={1} />
      </span>
      <span className="flex items-center justify-between gap-2">
        <PictureSide role="have" mark={2} />
        <span className="flex flex-col items-center gap-1">
          <ArrowsLeftRightIcon className="text-muted-foreground size-4" />
          <Badge variant="outline" size="sm">
            {postRatioText({ give: 2, get: 1 })}
          </Badge>
          <Mark number={3} />
        </span>
        <PictureSide role="want" />
      </span>
    </div>
  );
}

const MARKS = [m.trade_help_mark_tags, m.trade_help_mark_ring, m.trade_help_mark_ratio];

const WHY = [
  m.trade_help_why_one_post,
  m.trade_help_why_bound,
  m.trade_help_why_owned,
  m.trade_help_why_hidden,
  m.trade_help_why_compare,
];

function Fold({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Collapsible className="border-t">
      <h3>
        <CollapsibleTrigger className="focus-visible:ring-ring group -mx-1 flex w-[calc(100%+--spacing(2))] items-center justify-between gap-2 rounded-sm px-1 py-2.5 text-start text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset">
          {label}
          <CaretDownIcon
            aria-hidden
            className="text-muted-foreground size-3.5 shrink-0 group-data-panel-open:rotate-180"
          />
        </CollapsibleTrigger>
      </h3>
      <CollapsiblePanel
        onTransitionEnd={({ target, currentTarget }) => {
          if (target !== currentTarget || !currentTarget.hasAttribute("data-open")) return;
          const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          currentTarget.parentElement?.scrollIntoView({
            block: "nearest",
            behavior: reduced ? "instant" : "smooth",
          });
        }}
      >
        <div className="flex flex-col gap-2 pb-2.5 text-xs">{children}</div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

const yes = () => (
  <span className="text-success-foreground">
    <CheckIcon aria-hidden className="inline size-3.5" weight="bold" />
    <span className="sr-only">{m.trade_help_yes()}</span>
  </span>
);
const no = () => (
  <span className="text-muted-foreground">
    <MinusIcon aria-hidden className="inline size-3.5" />
    <span className="sr-only">{m.trade_help_no()}</span>
  </span>
);

const COLUMNS = [
  m.trade_help_their_list,
  m.list_create_match_swaps_label,
  m.list_create_match_both_label,
  m.list_create_match_buying_label,
];

const ROWS = [
  { key: "have", label: m.trade_match_help_rules_have_list, cells: [yes, yes, no] },
  { key: "sale", label: m.trade_help_sale_list, cells: [no, yes, yes] },
  { key: "sale-swaps", label: m.trade_help_sale_swaps_list, cells: [yes, yes, yes] },
];

function WantTable() {
  return (
    <table className="w-full text-start leading-4">
      <caption className="text-muted-foreground pb-1 text-start">
        {m.trade_help_matches_heading()}
      </caption>
      <thead className="text-muted-foreground">
        <tr>
          {COLUMNS.map((column, index) => (
            <th key={index} scope="col" className="pe-2 pb-1 text-start font-medium last:pe-0">
              {column()}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {ROWS.map((row) => (
          <tr key={row.key} className="border-t align-top">
            <th scope="row" className="py-1.5 pe-2 text-start font-normal">
              {row.label()}
            </th>
            {row.cells.map((cell, index) => (
              <td key={index} className="py-1.5 pe-2 last:pe-0">
                {cell()}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function MatchHelp() {
  // focus the popup itself: its first button is near the end, and focusing that scrolls past the picture
  const popupRef = useRef<HTMLDivElement>(null);
  return (
    <Popover>
      <PopoverTrigger
        render={<Button variant="ghost" size="icon-sm" aria-label={m.trade_help_title()} />}
      >
        <QuestionMarkIcon />
      </PopoverTrigger>
      <PopoverPopup
        ref={popupRef}
        initialFocus={popupRef}
        align="start"
        className="max-w-[min(--spacing(96),var(--available-width))] text-sm"
      >
        <div className="flex flex-col gap-3 text-pretty">
          <PopoverTitle className="text-sm">{m.trade_help_title()}</PopoverTitle>
          <PostPicture />
          <ol className="flex flex-col gap-1.5 text-xs">
            {MARKS.map((text, index) => (
              <li key={index} className="flex items-start gap-2">
                <Mark number={index + 1} />
                <span>{text()}</span>
              </li>
            ))}
          </ol>
          <section className="flex flex-col gap-2 border-t pt-3 text-xs">
            <h3 className="font-medium">{m.trade_mutual_only()}</h3>
            <div className="flex items-center gap-2">
              <span className="flex-1 text-center">{m.trade_help_swap_they()}</span>
              <ArrowsLeftRightIcon aria-hidden className="text-muted-foreground size-4 shrink-0" />
              <span className="flex-1 text-center">{m.trade_help_swap_you()}</span>
            </div>
            <p>{m.trade_help_swap_rule()}</p>
            <p className="text-muted-foreground">{m.trade_help_swap_example()}</p>
          </section>
          <div>
            <Fold label={m.trade_help_why_heading()}>
              <ul className="flex list-disc flex-col gap-1 ps-4">
                {WHY.map((text, index) => (
                  <li key={index}>{text()}</li>
                ))}
              </ul>
            </Fold>
            <Fold label={m.trade_help_rules_all_heading()}>
              <WantTable />
              <p>{m.trade_help_both_ways()}</p>
              <p>{m.trade_help_sell_buy_only()}</p>
              <p className="flex items-start gap-2">
                <span
                  aria-hidden
                  className={cn(
                    "bg-muted aspect-photocard ms-0.5 w-3 shrink-0",
                    NEAR_RING,
                    "rounded-xs",
                  )}
                />
                <span>{m.trade_help_near()}</span>
              </p>
            </Fold>
          </div>
        </div>
      </PopoverPopup>
    </Popover>
  );
}
