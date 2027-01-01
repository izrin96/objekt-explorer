import { useId } from "react";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

export function PickerSwitch({
  checked,
  onChange,
  label,
  locked = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  locked?: boolean;
}) {
  const id = useId();
  return (
    <span className="me-2 flex items-center gap-2 last:me-0">
      <Switch id={id} checked={checked} disabled={locked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="text-sm">
        {label}
      </Label>
    </span>
  );
}

/**
 * For an empty state's button that goes away with it: focus on the switch labelled `label`, or on
 * Filters while the switch is folded away.
 */
export function focusPickerSwitch(from: Element, label: string) {
  const sheet = from.closest('[data-slot="sheet-popup"]');
  const toggle = [...(sheet?.querySelectorAll("label") ?? [])]
    .find((element) => element.textContent === label)
    ?.parentElement?.querySelector<HTMLElement>('[role="switch"]');
  (toggle?.offsetParent
    ? toggle
    : sheet?.querySelector<HTMLElement>("[data-picker-filters]")
  )?.focus();
}
