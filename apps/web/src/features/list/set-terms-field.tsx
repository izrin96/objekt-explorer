import { SET_PRICE_MAX, SET_SIZE_MAX } from "@repo/api/schemas/list";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages";

import { NumberSentence } from "./number-sentence";
import { AmountField } from "./price-fields";
import type { OwnTerms } from "./set-terms";

export function SetTermsField({
  id,
  sale,
  currency,
  terms,
  onChange,
  several = false,
  children,
}: {
  id: string;
  sale: boolean;
  currency: string | null;
  terms: OwnTerms;
  onChange: (next: OwnTerms) => void;
  several?: boolean;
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
        <NumberSentence
          sentence={several ? m.ratio_form_sets : m.ratio_form_set}
          value={terms.asks}
          onChange={(asks) => onChange({ price: null, asks })}
          max={SET_SIZE_MAX}
          describedBy={describedBy}
        />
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
