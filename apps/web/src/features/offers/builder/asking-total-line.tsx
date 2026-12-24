import type { AskingTotal } from "@repo/api/schemas/asking-total";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/features/settings/currency-format";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

export type TotalLine = {
  total: AskingTotal;
  converted: string | null;
  canTake: boolean;
  onTake: () => void;
};

export function AskingTotalLine({ line }: { line: TotalLine }) {
  const { total, converted, canTake, onTake } = line;
  const amount = formatCurrency(total.amount, total.currency);
  const partial = total.counted < total.count;
  const explainId = useId();
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <div className="flex min-w-0 flex-1 flex-col text-sm">
        <p className="text-pretty">
          {partial
            ? m.offer_price_total_partial({
                counted: formatCount(total.counted),
                count: formatCount(total.count),
                amount,
              })
            : m.offer_price_total({ amount })}
          {converted !== null ? <span className="text-muted-foreground"> ≈{converted}</span> : null}
        </p>
        {partial ? (
          <p className="text-muted-foreground text-xs text-pretty">
            {m.offer_price_total_left_out()}
          </p>
        ) : null}
      </div>
      {canTake ? (
        <>
          <Button variant="outline" size="sm" aria-describedby={explainId} onClick={onTake}>
            {m.offer_price_use_total({ amount })}
          </Button>
          <span id={explainId} hidden>
            {m.offer_price_use_total_label({ amount })}
          </span>
        </>
      ) : null}
    </div>
  );
}
