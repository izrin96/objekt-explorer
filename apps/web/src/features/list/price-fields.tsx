import { type ReactNode, useId } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/ui/number-field";
import { Switch } from "@/components/ui/switch";
import { m } from "@/paraglide/messages";

export type PriceValue = { price: number | null; isQyop: boolean; note: string };

export function AmountField({
  id,
  label,
  currency,
  value,
  onChange,
  disabled,
  max,
  describedBy,
  children,
}: {
  id: string;
  label: string;
  currency: string;
  value: number | null;
  onChange: (next: number | null) => void;
  disabled?: boolean;
  max?: number;
  describedBy?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <NumberField
        id={id}
        value={value}
        onValueChange={onChange}
        min={0}
        max={max}
        step={1}
        largeStep={10}
        disabled={disabled}
        format={{ minimumFractionDigits: 2, maximumFractionDigits: 2 }}
      >
        <div className="flex w-full items-stretch">
          <span className="bg-secondary text-muted-foreground grid w-20 shrink-0 place-items-center rounded-s-lg border border-e-0 text-sm">
            {currency}
          </span>
          <NumberFieldGroup className="rounded-s-none before:rounded-s-none">
            <NumberFieldDecrement className="rounded-s-none" aria-label={m.list_price_decrease()} />
            <NumberFieldInput aria-describedby={describedBy} />
            <NumberFieldIncrement aria-label={m.list_price_increase()} />
          </NumberFieldGroup>
        </div>
      </NumberField>
      {children}
    </div>
  );
}

export function PriceFields({
  currency,
  value,
  onChange,
  priceHint,
  noteHint,
  notePlaceholder = m.list_manage_objekt_set_price_note_placeholder(),
}: {
  currency: string;
  value: PriceValue;
  onChange: (next: PriceValue) => void;
  priceHint?: ReactNode;
  noteHint?: ReactNode;
  notePlaceholder?: string;
}) {
  const id = useId();
  const { price, isQyop, note } = value;
  return (
    <>
      <Label htmlFor={`${id}-qyop`} className="flex items-center justify-between gap-3 font-normal">
        <span className="text-sm font-medium">{m.list_manage_objekt_set_price_qyop()}</span>
        <Switch
          id={`${id}-qyop`}
          checked={isQyop}
          onCheckedChange={(next) => onChange({ ...value, isQyop: next })}
        />
      </Label>
      <AmountField
        id={`${id}-price`}
        label={m.list_manage_objekt_set_price_label()}
        currency={currency}
        value={price}
        onChange={(next) => onChange({ ...value, price: next })}
        disabled={isQyop}
      >
        {priceHint}
      </AmountField>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={`${id}-note`}>{m.list_manage_objekt_set_price_note()}</Label>
        <Input
          id={`${id}-note`}
          maxLength={255}
          placeholder={notePlaceholder}
          value={note}
          onChange={(event) => onChange({ ...value, note: event.target.value })}
        />
        {noteHint}
      </div>
    </>
  );
}
