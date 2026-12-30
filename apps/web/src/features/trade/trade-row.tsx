import { ArrowsLeftRightIcon } from "@phosphor-icons/react";
import type { PostRatio } from "@repo/api/schemas/trade-ratio";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { postRatioText } from "@/features/list/ratio-text";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

/** A post's ratio, in the look of an objekt's chip. It takes no more height than the line it is on. */
export function PostRatioBadge({ ratio, className }: { ratio: PostRatio; className?: string }) {
  const words = m.ratio_post(ratio);
  return (
    <Badge
      variant="outline"
      size="sm"
      title={words}
      className={cn("-my-0.5 tabular-nums sm:h-5 sm:text-xs", className)}
    >
      <span aria-hidden>{postRatioText(ratio)}</span>
      <span className="sr-only">{words}</span>
    </Badge>
  );
}

export function TradeSides({
  strips,
  ratio = null,
}: {
  strips: readonly ReactNode[];
  ratio?: PostRatio | null;
}) {
  const [first, second] = strips;
  if (!second) return <>{first}</>;

  return (
    <div className="grid grid-cols-1 items-start gap-2 @3xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
      {first}
      <div className="flex items-center gap-1.5 self-center justify-self-center @3xl:flex-col">
        <ArrowsLeftRightIcon
          aria-hidden
          className="text-muted-foreground size-4 shrink-0 rotate-90 @3xl:rotate-0"
        />
        {ratio ? <PostRatioBadge ratio={ratio} /> : null}
      </div>
      {second}
    </div>
  );
}
