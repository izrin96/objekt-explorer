import { SET_PRICE_MAX, SET_SIZE_MAX } from "@repo/api/schemas/list";
import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/ui/number-field";
import { m } from "@/paraglide/messages";

import { AmountField } from "./price-fields";
import type { OwnTerms } from "./set-terms";

/** The price of a set on a sale list, or the number wanted for it on a have list. */
export function SetTermsField({
  id,
  sale,
  currency,
  terms,
  onChange,
  children,
}: {
  id: string;
  sale: boolean;
  currency: string | null;
  terms: OwnTerms;
  onChange: (next: OwnTerms) => void;
  children?: ReactNode;
}) {
  const describedBy = children ? `${id}-hint` : undefined;
  const hint = children ? (
    <div id={describedBy} className="text-muted-foreground flex flex-col gap-1 text-xs text-pretty">
      {children}
    </div>
  ) : null;

  if (!sale) {
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        <Label htmlFor={id}>{m.list_set_asks_field()}</Label>
        <NumberField
          id={id}
          value={terms.asks}
          onValueChange={(asks) => onChange({ price: null, asks })}
          min={1}
          max={SET_SIZE_MAX}
          format={{ maximumFractionDigits: 0 }}
        >
          <NumberFieldGroup>
            <NumberFieldInput aria-describedby={describedBy} />
          </NumberFieldGroup>
        </NumberField>
        {hint}
      </div>
    );
  }
  if (currency === null) return null;
  return (
    <AmountField
      id={id}
      label={m.list_set_price_field()}
      currency={currency}
      value={terms.price}
      onChange={(price) => onChange({ price, asks: null })}
      max={SET_PRICE_MAX}
      describedBy={describedBy}
    >
      {hint}
    </AmountField>
  );
}
