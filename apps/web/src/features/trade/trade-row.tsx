import { ArrowsLeftRightIcon } from "@phosphor-icons/react";
import type { PostRatio } from "@repo/api/schemas/trade-ratio";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { postRatioText } from "@/features/list/ratio-text";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

/** A post's ratio: "2:1" to the eye alone, then its words for everyone. */
export function PostRatioWords({
  ratio,
  badgeClassName,
  className,
}: {
  ratio: PostRatio;
  badgeClassName?: string;
  className?: string;
}) {
  return (
    <>
      {/* the negative margin keeps the badge from making its line taller */}
      <Badge
        aria-hidden
        variant="outline"
        size="sm"
        className={cn("-my-0.5 sm:h-5 sm:text-xs", badgeClassName)}
      >
        {postRatioText(ratio)}
      </Badge>{" "}
      <span className={className}>{m.ratio_post(ratio)}</span>
    </>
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
      <div className="flex items-center gap-1.5 self-center justify-self-center @3xl:max-w-24 @3xl:flex-col @3xl:gap-1 @3xl:text-center">
        <ArrowsLeftRightIcon
          aria-hidden
          className="text-muted-foreground size-4 shrink-0 rotate-90 @3xl:rotate-0"
        />
        {ratio ? (
          <PostRatioWords
            ratio={ratio}
            className="text-muted-foreground text-xs text-balance in-[:lang(ko)]:break-keep"
          />
        ) : null}
      </div>
      {second}
    </div>
  );
}
