import { ArrowsLeftRightIcon } from "@phosphor-icons/react";
import type { PostRatio } from "@repo/api/schemas/trade-ratio";
import type { ReactNode } from "react";

import { m } from "@/paraglide/messages";

export function TradeSides({
  strips,
  ratio = null,
}: {
  strips: readonly ReactNode[];
  ratio?: PostRatio | null;
}) {
  const [first, second] = strips;
  if (!second) return <>{first}</>;
  const words = ratio ? m.ratio_post(ratio) : undefined;

  return (
    <div className="grid grid-cols-1 items-start gap-2 @3xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      {first}
      <div
        title={words}
        className="flex items-center gap-1.5 self-center justify-self-center text-xs/4 @3xl:gap-1"
      >
        {ratio ? <RatioNumber>{ratio.give}</RatioNumber> : null}
        <ArrowsLeftRightIcon
          aria-hidden
          className="text-muted-foreground size-4 shrink-0 rotate-90 @3xl:rotate-0"
        />
        {ratio ? <RatioNumber>{ratio.get}</RatioNumber> : null}
        {words ? <span className="@3xl:sr-only">{words}</span> : null}
      </div>
      {second}
    </div>
  );
}

function RatioNumber({ children }: { children: number }) {
  return (
    <span aria-hidden className="font-medium tabular-nums @max-3xl:hidden">
      {children}
    </span>
  );
}
