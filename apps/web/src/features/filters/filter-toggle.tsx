import { ArrowsLeftRightIcon, PushPinSlashIcon, StackSimpleIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Toggle, TogglePrimitive } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import type { FilterSearch } from "./search-schema";
import { useFilters, useSetFilters } from "./use-filters";

export function FilterToggle({
  label,
  icon,
  pressed,
  onPressedChange,
  className,
}: {
  label: ReactNode;
  icon?: ReactNode;
  pressed: boolean;
  onPressedChange: (pressed: boolean) => void;
  className?: string;
}) {
  return (
    <Toggle
      variant="outline"
      size="sm"
      pressed={pressed}
      onPressedChange={onPressedChange}
      className={cn("data-pressed:border-foreground", className)}
    >
      <span className="flex items-center gap-1.5">
        {icon}
        {label}
      </span>
    </Toggle>
  );
}

type ToggleField = Extract<keyof FilterSearch, "transferable" | "grouped">;

function FieldToggle({
  field,
  label,
  icon,
  className,
}: {
  field: ToggleField;
  label: string;
  icon: ReactNode;
  className?: string;
}) {
  const on = useFilters((f) => f[field] === true);
  const setFilters = useSetFilters();

  return (
    <FilterToggle
      label={label}
      icon={icon}
      pressed={on}
      onPressedChange={(pressed) => setFilters({ [field]: pressed ? true : undefined })}
      className={className}
    />
  );
}

export function TransferableToggle({ className }: { className?: string }) {
  return (
    <FieldToggle
      field="transferable"
      label={m.filter_transferable()}
      icon={<ArrowsLeftRightIcon />}
      className={className}
    />
  );
}

export function CombineDupsToggle({ className }: { className?: string }) {
  return (
    <FieldToggle
      field="grouped"
      label={m.filter_combine()}
      icon={<StackSimpleIcon />}
      className={className}
    />
  );
}

export function DisablePinToggle() {
  const on = useFilters((f) => f.hidePin === true);
  const setFilters = useSetFilters();

  return (
    <TogglePrimitive
      pressed={on}
      onPressedChange={(pressed) => setFilters({ hidePin: pressed || undefined })}
      render={
        <Button variant="outline" size="xs" className="data-pressed:border-foreground shrink-0" />
      }
    >
      <PushPinSlashIcon />
      {m.filter_disable_pin()}
    </TogglePrimitive>
  );
}
