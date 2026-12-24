import { PlusIcon, WarningIcon, XIcon } from "@phosphor-icons/react";
import type { TopupPayer } from "@repo/api/schemas/offer";
import { useId, useRef } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { SegmentedChoice } from "@/features/offers/segmented-choice";
import { formatCurrency } from "@/features/settings/currency-format";
import { m } from "@/paraglide/messages";

import { MoneyFields, type MoneyFieldsProps } from "./money-fields";

export function Topup({
  on,
  onToggle,
  payer,
  onPayer,
  name,
  reason,
  ...fields
}: MoneyFieldsProps & {
  on: boolean;
  onToggle: (on: boolean) => void;
  payer: TopupPayer;
  onPayer: (payer: TopupPayer) => void;
  name: string;
  reason?: string;
}) {
  const { amountRef, amount, currency } = fields;
  const headingId = useId();
  const addRef = useRef<HTMLButtonElement>(null);

  if (!on) {
    return (
      <Button
        ref={addRef}
        variant="ghost"
        size="sm"
        className="-ms-2 self-start"
        onClick={() => {
          flushSync(() => onToggle(true));
          amountRef.current?.focus();
        }}
      >
        <PlusIcon />
        {m.offer_topup_add()}
      </Button>
    );
  }

  return (
    <section aria-labelledby={headingId} className="@container flex min-w-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-sm font-medium">
          {m.offer_topup_title()}
        </h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            flushSync(() => onToggle(false));
            addRef.current?.focus();
          }}
        >
          <XIcon />
          {m.offer_topup_remove()}
        </Button>
      </div>
      {reason ? <p className="text-muted-foreground text-sm text-pretty">{reason}</p> : null}
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,7rem)] gap-3 @2xl:grid-cols-[minmax(0,12rem)_minmax(0,8rem)_auto]">
        <MoneyFields {...fields} />
        <SegmentedChoice
          label={m.offer_topup_payer()}
          options={[
            { value: "from", label: m.offer_topup_payer_you() },
            { value: "to", label: m.offer_topup_payer_them({ name }) },
          ]}
          value={payer}
          onChange={onPayer}
          className="col-span-full grid auto-cols-[minmax(0,max-content)] grid-flow-col @2xl:col-span-1 @2xl:self-end"
        />
      </div>
      <p className="text-warning-foreground flex items-start gap-1.5 text-sm text-pretty">
        <WarningIcon aria-hidden weight="fill" className="mt-0.5 size-4 shrink-0" />
        <span>
          {amount !== null && amount > 0
            ? payer === "from"
              ? m.offer_topup_you_pay({ amount: formatCurrency(amount, currency) })
              : m.offer_topup_they_pay({ amount: formatCurrency(amount, currency) })
            : m.offer_topup_unverified()}
        </span>
      </p>
    </section>
  );
}
