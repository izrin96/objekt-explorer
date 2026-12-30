import { SET_PRICE_MAX, SET_SIZE_MAX } from "@repo/api/schemas/list";

import { m } from "@/paraglide/messages";

import { NumberSentence } from "./number-sentence";
import { AmountField } from "./price-fields";
import { RatioFieldBadge } from "./ratio-chip";
import { asksHint, dealText, type OwnTerms, type SetDeal } from "./set-terms";

export function SetTermsField({
  id,
  sale,
  currency,
  terms,
  onChange,
  deals,
  priceHint,
}: {
  id: string;
  sale: boolean;
  currency: string | null;
  terms: OwnTerms;
  onChange: (next: OwnTerms) => void;
  deals: readonly SetDeal[];
  priceHint?: string;
}) {
  const hint = sale ? priceHint : asksHint(deals, terms.asks);
  const describedBy = hint === undefined ? undefined : `${id}-hint`;
  const hintLine =
    hint === undefined ? null : (
      <p id={describedBy} className="text-muted-foreground text-xs text-pretty">
        {hint}
      </p>
    );

  if (!sale) {
    return (
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2">
          <NumberSentence
            sentence={deals.length > 1 ? m.ratio_form_sets : m.ratio_form_set}
            value={terms.asks}
            onChange={(asks) => onChange({ price: null, asks })}
            max={SET_SIZE_MAX}
            describedBy={describedBy}
          />
          {deals.length === 1 ? (
            <RatioFieldBadge
              text={dealText(deals[0]!, terms.asks)}
              followed={terms.asks === null}
            />
          ) : null}
        </div>
        {hintLine}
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
      {hintLine}
    </AmountField>
  );
}
