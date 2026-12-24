import { WarningIcon } from "@phosphor-icons/react";
import { normalizeCurrency } from "@repo/lib/currency";
import { useId, useRef } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { AskingTotalLine, type TotalLine } from "./asking-total-line";
import type { PayHint } from "./money";
import { MoneyFields, type MoneyFieldsProps } from "./money-fields";

export function Pay({
  name,
  reason,
  loading,
  asked,
  onAsk,
  onName,
  sendableCopies,
  saleCurrency,
  hint,
  total,
  ...fields
}: MoneyFieldsProps & {
  name: string;
  reason?: string;
  loading: boolean;
  asked: boolean;
  onAsk: () => void;
  onName: () => void;
  sendableCopies: number;
  saleCurrency: string | null;
  hint: PayHint | null;
  total: TotalLine | null;
}) {
  const headingId = useId();
  const askingId = useId();
  const nameRef = useRef<HTMLButtonElement>(null);
  const blank = !loading && !asked && fields.amount === null;
  return (
    <section aria-labelledby={headingId} className="@container flex min-w-0 flex-col gap-3">
      <h2 id={headingId} className="text-sm font-medium">
        {m.offer_topup_payer_you()}
      </h2>
      {reason ? <p className="text-muted-foreground text-sm text-pretty">{reason}</p> : null}
      {asked && !loading ? (
        <>
          <p id={askingId} className="text-sm text-pretty">
            {m.offer_pay_asking({ name })}
          </p>
          <Button
            ref={nameRef}
            variant="outline"
            size="sm"
            className="self-start"
            aria-describedby={askingId}
            onClick={() => {
              flushSync(onName);
              fields.amountRef.current?.focus();
            }}
          >
            {m.offer_pay_name()}
          </Button>
        </>
      ) : (
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(0,7rem)] gap-3 @2xl:grid-cols-[minmax(0,12rem)_minmax(0,8rem)]">
          {loading ? <FieldsSkeleton /> : <MoneyFields {...fields} />}
        </div>
      )}
      <div role="status" className="flex flex-col gap-1.5 empty:sr-only">
        {total ? <AskingTotalLine line={total} /> : null}
        {blank && hint ? (
          <p className="text-muted-foreground text-sm text-pretty">
            {hintText(hint, { name, sendableCopies, saleCurrency })}
          </p>
        ) : null}
      </div>
      {blank && sendableCopies > 0 ? (
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => {
            flushSync(onAsk);
            nameRef.current?.focus();
          }}
        >
          {m.offer_pay_ask()}
        </Button>
      ) : null}
      <p className="text-warning-foreground flex items-start gap-1.5 text-sm text-pretty">
        <WarningIcon aria-hidden weight="fill" className="mt-0.5 size-4 shrink-0" />
        <span>{m.offer_topup_unverified()}</span>
      </p>
    </section>
  );
}

function FieldsSkeleton() {
  return [0, 1].map((field) => (
    <div key={field} className="flex min-w-0 flex-col gap-1.5">
      <Skeleton className="h-4 w-16" />
      <Skeleton className="h-9 rounded-lg sm:h-8" />
    </div>
  ));
}

function hintText(
  hint: PayHint,
  {
    name,
    sendableCopies,
    saleCurrency,
  }: { name: string; sendableCopies: number; saleCurrency: string | null },
) {
  switch (hint) {
    case "rates_failed":
      return m.offer_pay_rates_failed();
    case "no_rate":
      return m.offer_pay_no_rate({ currency: normalizeCurrency(saleCurrency ?? "") });
    case "unpriced":
      return m.offer_pay_unpriced({ name });
    case "partial":
      return m.offer_pay_partial({ count: formatCount(sendableCopies) });
    case "plain":
      return m.offer_pay_hint();
  }
}
