import { CaretDownIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import {
  Select,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectPopup,
  SelectPrimitive,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

import { toolbarTrigger } from "./toolbar-trigger";

type SingleOption<T extends string> = {
  value: T;
  label: ReactNode;
  text?: string;
  closedLabel?: ReactNode;
  disabled?: boolean;
  hint?: string;
  group?: string;
};

type SingleSelectProps<T extends string> = {
  label: string;
  options: readonly SingleOption<T>[];
  value: T;
  onChange: (value: T) => void;
  defaultValue: T;
  showValue?: boolean;
  className?: string;
};

export function SingleSelect<T extends string>({
  label,
  options,
  value,
  onChange,
  defaultValue,
  showValue = false,
  className,
}: SingleSelectProps<T>) {
  const active = value !== defaultValue;
  const picked = options.find((o) => o.value === value);

  return (
    <Select value={value} onValueChange={(next) => onChange(next ?? defaultValue)}>
      <SelectPrimitive.Trigger
        aria-label={label}
        data-active={active || undefined}
        className={cn(toolbarTrigger, "max-w-full min-w-0 shrink", className)}
      >
        {/* whitespace-pre: a flex row drops the spaces around " · " */}
        <span
          className={cn(
            "min-w-0",
            picked?.closedLabel ? "flex items-center whitespace-pre" : "truncate",
          )}
        >
          {label}
          {(active || showValue) && (
            <span
              className={cn(
                "text-muted-foreground",
                picked?.closedLabel && "flex min-w-0 items-center",
              )}
            >
              {" · "}
              {picked?.closedLabel ?? picked?.text ?? picked?.label}
            </span>
          )}
        </span>
        <SelectPrimitive.Icon>
          <CaretDownIcon className="size-3.5 opacity-50" />
        </SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPopup alignItemWithTrigger={false} className="max-w-(--available-width) min-w-40">
        {groupRuns(options).map((run) =>
          run.group === undefined ? (
            run.options.map(optionItem)
          ) : (
            <SelectGroup key={run.group}>
              <SelectGroupLabel>{run.group}</SelectGroupLabel>
              {run.options.map(optionItem)}
            </SelectGroup>
          ),
        )}
      </SelectPopup>
    </Select>
  );
}

function groupRuns<T extends string>(options: readonly SingleOption<T>[]) {
  const runs: { group: string | undefined; options: SingleOption<T>[] }[] = [];
  for (const option of options) {
    const last = runs.at(-1);
    if (last && last.group === option.group) last.options.push(option);
    else runs.push({ group: option.group, options: [option] });
  }
  return runs;
}

function optionItem<T extends string>(o: SingleOption<T>) {
  return (
    <SelectItem key={o.value} value={o.value} label={o.text} disabled={o.disabled}>
      {o.hint ? (
        <span className="flex flex-col">
          {o.label}
          <span className="text-foreground text-xs">{o.hint}</span>
        </span>
      ) : (
        o.label
      )}
    </SelectItem>
  );
}
