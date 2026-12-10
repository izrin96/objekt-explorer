import type { TopupView } from "@repo/api/schemas/offer";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { progressText, topupAmount } from "./format";

export function Mono({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("font-mono", className)} {...props} />;
}

export function Progress({ verified, total }: { verified: number; total: number }) {
  return <span className="tabular-nums">{progressText(verified, total)}</span>;
}

export function TopupText({ topup }: { topup: TopupView }) {
  const amount = topupAmount(topup);
  return (
    <span>
      {topup.payer === "you"
        ? m.offer_topup_you_pay({ amount })
        : m.offer_topup_they_pay({ amount })}
    </span>
  );
}
