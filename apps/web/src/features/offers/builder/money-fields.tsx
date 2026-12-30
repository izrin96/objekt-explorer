import { type RefObject, useId } from "react";

import { Label } from "@/components/ui/label";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/ui/number-field";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { currencyName } from "@/features/settings/currency-format";
import { useCurrency } from "@/features/settings/use-currency";
import { m } from "@/paraglide/messages";

export type MoneyFieldsProps = {
  amountRef: RefObject<HTMLInputElement | null>;
  amount: number | null;
  onAmount: (amount: number | null) => void;
  currency: string;
  onCurrency: (currency: string) => void;
  error: string | null;
  note: string | null;
};

export function MoneyFields({
  amountRef,
  amount,
  onAmount,
  currency,
  onCurrency,
  error,
  note,
}: MoneyFieldsProps) {
  const { codes } = useCurrency();
  const amountId = useId();
  const currencyId = useId();
  const errorId = useId();
  const amountNoteId = useId();
  const options = codes.includes(currency) ? codes : [...codes, currency].toSorted();
  return (
    <>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={amountId}>{m.offer_topup_amount()}</Label>
        <NumberField
          id={amountId}
          value={amount}
          onValueChange={onAmount}
          min={0}
          format={{ maximumFractionDigits: 2 }}
        >
          <NumberFieldGroup>
            <NumberFieldInput
              ref={amountRef}
              className="text-start"
              aria-invalid={error !== null || undefined}
              aria-describedby={error !== null ? errorId : note !== null ? amountNoteId : undefined}
            />
          </NumberFieldGroup>
        </NumberField>
        {error !== null ? (
          <p id={errorId} className="text-destructive-foreground text-xs text-pretty">
            {error}
          </p>
        ) : note !== null ? (
          <p id={amountNoteId} className="text-xs text-pretty">
            {note}
          </p>
        ) : null}
      </div>
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={currencyId}>{m.offer_topup_currency()}</Label>
        <Select value={currency} onValueChange={(v: string | null) => v !== null && onCurrency(v)}>
          <SelectTrigger id={currencyId} className="min-w-0">
            <SelectValue>{(v: string) => <span className="font-mono">{v}</span>}</SelectValue>
          </SelectTrigger>
          <SelectPopup alignItemWithTrigger={false} className="max-h-72">
            {options.map((code) => (
              <SelectItem key={code} value={code}>
                <span className="font-mono">{code}</span>
                <span className="text-muted-foreground ms-2">{currencyName(code)}</span>
              </SelectItem>
            ))}
          </SelectPopup>
        </Select>
      </div>
    </>
  );
}
