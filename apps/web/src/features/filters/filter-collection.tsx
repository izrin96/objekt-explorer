import { CaretDownIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useRef } from "react";

import {
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxPopup,
  ComboboxPrimitive,
} from "@/components/ui/combobox";
import { FOCUS_RING } from "@/lib/a11y";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { toolbarTrigger } from "./toolbar-trigger";

const squash = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

type FilterCollectionProps = {
  label: string;
  options: readonly string[];
  value: string[];
  onChange: (value: string[]) => void;
  className?: string;
};

export function FilterCollection({
  label,
  options,
  value,
  onChange,
  className,
}: FilterCollectionProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <ComboboxPrimitive.Root
      multiple
      autoHighlight
      items={options}
      filter={(no: string, query: string) => squash(no).includes(squash(query))}
      value={value}
      onValueChange={onChange}
    >
      <ComboboxPrimitive.Trigger
        ref={triggerRef}
        aria-label={label}
        data-active={value.length > 0 || undefined}
        className={cn(toolbarTrigger, className)}
      >
        <span>
          {label}
          {value.length > 0 && <span className="text-muted-foreground"> · {value.length}</span>}
        </span>
        <ComboboxPrimitive.Icon>
          <CaretDownIcon className="size-3.5 opacity-50" />
        </ComboboxPrimitive.Icon>
      </ComboboxPrimitive.Trigger>

      <ComboboxPopup anchor={triggerRef} align="start" className="w-56" initialFocus={inputRef}>
        <div className="relative border-b">
          <MagnifyingGlassIcon className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
          <ComboboxPrimitive.Input
            ref={inputRef}
            placeholder={m.filter_collection_search()}
            className="h-9 w-full bg-transparent pr-2.5 pl-8 text-base outline-none sm:text-sm"
          />
        </div>

        <ComboboxEmpty>{m.filter_collection_empty()}</ComboboxEmpty>
        <ComboboxList>
          {(no: string) => (
            <ComboboxItem key={no} value={no} className="font-mono">
              {no}
            </ComboboxItem>
          )}
        </ComboboxList>

        {value.length > 0 && (
          <div className="text-muted-foreground flex items-center justify-between border-t px-2.5 py-1.5 text-xs">
            <span>{m.filter_picked_count({ count: formatCount(value.length) })}</span>
            <button
              type="button"
              onClick={() => onChange([])}
              className={cn(FOCUS_RING, "hover:text-foreground rounded-sm px-1")}
            >
              {m.filter_clear()}
            </button>
          </div>
        )}
      </ComboboxPopup>
    </ComboboxPrimitive.Root>
  );
}
