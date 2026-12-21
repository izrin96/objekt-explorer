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
    <span className="flex items-center gap-2">
      <Switch id={id} checked={checked} disabled={locked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="text-sm">
        {label}
      </Label>
    </span>
  );
}
