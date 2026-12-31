import {
  CaretUpIcon,
  CheckSquareIcon,
  DotsThreeIcon,
  SelectionAllIcon,
  SelectionSlashIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useRef, useState, type ReactNode, type RefObject } from "react";

import { FadeScrollArea } from "@/components/shared/fade-scroll-area";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import { ToolbarButton, ToolbarPrimitive } from "@/components/ui/toolbar";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { selectIsSelecting, useSelection } from "@/stores/selection";

import { getCollectionShortNo, isObjektOwned } from "./objekt-utils";
import { entryVersion, isReprint } from "./reprint";
import { VersionChip } from "./reprint-chip";
import { thumbnailProps } from "./thumbnail-props";

const SELECTED_PREVIEW_MAX = 200;

/**
 * The bar is `bg-foreground`, so it is dark in the light theme and light in
 * the dark one — the inverse of the page. Both classes therefore restate every
 * hover and pressed surface under `dark:`, or the registry's own
 * `dark:hover:bg-input/64` paints a dark wash onto the light bar.
 */

export const selectBarFillClass =
  "bg-background text-foreground border-background hover:bg-background/90 dark:hover:bg-background/90 dark:data-pressed:bg-background/90 h-7 max-sm:h-8";
export const selectBarIconOnlyClass = "max-sm:w-8 max-sm:px-0";
const selectBarActionClass =
  "border-background/25 text-background hover:bg-background/10 hover:text-background data-pressed:bg-background/10 dark:hover:bg-background/10 dark:data-pressed:bg-background/10 h-7 bg-transparent max-sm:h-8 dark:bg-transparent";

export type SelectBarAction = {
  label: string;
  icon: ReactNode;
  onClick: () => void;
};

type SelectBarProps = {
  objekts: ValidObjekt[];
  children?: ReactNode;
  secondary?: SelectBarAction[];
  tickedWith?: (objekt: ValidObjekt) => readonly string[] | undefined;
  wants?: boolean;
};

const NO_SECONDARY: SelectBarAction[] = [];

export function SelectBar({
  objekts,
  children,
  secondary = NO_SECONDARY,
  tickedWith,
  wants = false,
}: SelectBarProps) {
  const ids = useSelection((s) => s.ids);
  const barRef = useRef<HTMLDivElement>(null);
  const selecting = useSelection(selectIsSelecting);
  const selectAll = useSelection((s) => s.selectAll);
  const clear = useSelection((s) => s.clear);

  if (!selecting) return null;

  const selected = objekts.filter((objekt) => ids.has(objekt.id));
  const empty = ids.size === 0;
  const allSelected = objekts.length > 0 && selected.length === objekts.length;
  const overflowsBelowLg = secondary.length > 2;

  return (
    <ToolbarPrimitive.Root
      ref={barRef}
      aria-label={m.selection_toolbar_aria()}
      className="bg-foreground text-background sticky bottom-4 z-5 mx-auto mt-auto flex w-max max-w-full min-w-0 items-center gap-1.5 rounded-xl py-1.5 pr-1.5 pl-3.5 text-base shadow-lg sm:text-sm"
    >
      <SelectedPopover
        objekts={selected}
        count={ids.size}
        anchor={barRef}
        tickedWith={tickedWith}
        wants={wants}
      />
      <span className="bg-background/25 mx-1 h-5 w-px shrink-0 max-sm:hidden" />
      {children}

      {secondary.map((action) => (
        <ToolbarButton
          key={action.label}
          disabled={empty}
          focusableWhenDisabled={false}
          onClick={action.onClick}
          render={
            <Button
              size="sm"
              variant="outline"
              className={cn(
                selectBarActionClass,
                overflowsBelowLg ? "max-lg:hidden" : "max-sm:hidden",
              )}
            />
          }
        >
          {action.icon}
          {action.label}
        </ToolbarButton>
      ))}

      <ToolbarButton
        disabled={objekts.length === 0}
        focusableWhenDisabled={false}
        onClick={() => selectAll(allSelected ? [] : objekts.map((objekt) => objekt.id))}
        render={
          <Button
            size="sm"
            variant="outline"
            className={cn(selectBarActionClass, selectBarIconOnlyClass, "shrink-0")}
          />
        }
      >
        {allSelected ? <SelectionSlashIcon /> : <SelectionAllIcon />}
        <span className="max-sm:sr-only">
          {allSelected ? m.selection_deselect_all() : m.filter_select_all()}
        </span>
      </ToolbarButton>

      {secondary.length > 0 && (
        <Menu>
          <ToolbarButton
            disabled={empty}
            focusableWhenDisabled={false}
            render={
              <MenuTrigger
                render={
                  <Button
                    size="icon-sm"
                    variant="outline"
                    aria-label={m.selection_more_actions()}
                    className={cn(
                      selectBarActionClass,
                      "shrink-0 max-sm:size-8",
                      overflowsBelowLg ? "lg:hidden" : "sm:hidden",
                    )}
                  />
                }
              />
            }
          >
            <DotsThreeIcon weight="bold" />
          </ToolbarButton>
          <MenuPopup align="end" side="top">
            {secondary.map((action) => (
              <MenuItem key={action.label} onClick={action.onClick}>
                {action.icon}
                {action.label}
              </MenuItem>
            ))}
          </MenuPopup>
        </Menu>
      )}

      <ToolbarButton
        onClick={clear}
        render={
          <Button
            size="icon-sm"
            variant="outline"
            aria-label={m.selection_clear()}
            className={cn(selectBarActionClass, "size-7 shrink-0 max-sm:size-8")}
          />
        }
      >
        <XIcon />
      </ToolbarButton>
    </ToolbarPrimitive.Root>
  );
}

function SelectedPopover({
  objekts,
  count,
  anchor,
  tickedWith,
  wants,
}: {
  wants: boolean;
  objekts: ValidObjekt[];
  count: number;
  anchor: RefObject<HTMLDivElement | null>;
  tickedWith: SelectBarProps["tickedWith"];
}) {
  const toggle = useSelection((s) => s.toggle);
  const drop = useSelection((s) => s.drop);
  const [open, setOpen] = useState(false);
  const shown = objekts.slice(0, SELECTED_PREVIEW_MAX);
  const rest = count - shown.length;

  return (
    <Popover open={open && count > 0} onOpenChange={setOpen}>
      <ToolbarButton
        disabled={count === 0}
        focusableWhenDisabled={false}
        render={<PopoverTrigger />}
        className={cn(
          "focus-visible:ring-background flex min-w-0 cursor-pointer items-center gap-1 rounded-sm whitespace-nowrap outline-none focus-visible:ring-2 max-sm:text-xs",
          "underline-offset-2 hover:underline disabled:cursor-default disabled:no-underline",
          "relative pointer-coarse:after:absolute pointer-coarse:after:size-full pointer-coarse:after:min-h-11",
        )}
      >
        <span className="truncate">{m.filter_selected_count({ count: formatCount(count) })}</span>
        <CaretUpIcon className="size-3 shrink-0 opacity-70" aria-hidden />
      </ToolbarButton>
      <PopoverPopup
        anchor={anchor}
        side="top"
        sideOffset={6}
        padding="none"
        aria-label={m.selection_list_aria()}
        className="w-72 max-w-[calc(100vw-2rem)]"
      >
        <FadeScrollArea className="max-h-72">
          <ul className="divide-y overflow-x-clip">
            {shown.map((objekt) => (
              <li key={objekt.id} className="flex items-center gap-2 py-1.5 pr-1.5 pl-2.5">
                <img
                  {...thumbnailProps(objekt.thumbnailImage)}
                  alt=""
                  decoding="async"
                  className="bg-secondary aspect-photocard h-7 shrink-0 rounded-sm object-cover"
                />
                <span className="min-w-0 flex-1 truncate text-sm">
                  {objekt.member}
                  <span className="text-muted-foreground ml-1.5 text-xs">
                    {getCollectionShortNo(objekt)}
                    {isObjektOwned(objekt) && (
                      <b className="ml-1 font-mono font-semibold">#{objekt.serial}</b>
                    )}
                  </span>
                </span>
                <VersionChip
                  version={isReprint(objekt) ? "reprint" : wants ? entryVersion(objekt) : undefined}
                />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={m.objekt_deselect_aria()}
                  onClick={() => {
                    const together = tickedWith?.(objekt);
                    if (count === (together?.length ?? 1)) setOpen(false);
                    if (together) drop(together);
                    else toggle(objekt.id);
                  }}
                  className="size-7 shrink-0"
                >
                  <XIcon />
                </Button>
              </li>
            ))}
            {rest > 0 && (
              <li className="text-muted-foreground px-2.5 py-2 text-xs">
                {m.selection_more_count({ count: formatCount(rest) })}
              </li>
            )}
          </ul>
        </FadeScrollArea>
      </PopoverPopup>
    </Popover>
  );
}

export function SelectModeButton() {
  const selecting = useSelection(selectIsSelecting);
  const enter = useSelection((s) => s.enter);
  const clear = useSelection((s) => s.clear);

  return (
    <Button size="xs" variant="outline" onClick={selecting ? clear : enter} className="shrink-0">
      {selecting ? <XIcon /> : <CheckSquareIcon />}
      {selecting ? m.common_modal_cancel() : m.selection_start()}
    </Button>
  );
}
