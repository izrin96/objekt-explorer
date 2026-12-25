import { ArrowDownIcon, ArrowsLeftRightIcon, ArrowUpIcon } from "@phosphor-icons/react";

import { WithNumber } from "@/components/shared/with-number";
import { Badge } from "@/components/ui/badge";
import { toneChip } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import type { MatchBand } from "./person-row";

export function MatchChip({ band }: { band: MatchBand }) {
  if (band.kind !== "swap") return null;
  return (
    <Badge variant="outline" className={cn(toneChip("progress"), "h-5 gap-1.5 text-xs sm:h-4.5")}>
      <ArrowsLeftRightIcon aria-hidden className="size-3" />
      <span>
        <WithNumber render={(count) => m.trade_person_swap({ count })} count={band.swap} />
      </span>
    </Badge>
  );
}

export function MatchCounts({ band }: { band: MatchBand }) {
  return (
    <span className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs">
      {band.theyHave > 0 ? (
        <span className="flex items-center gap-1">
          <ArrowDownIcon aria-hidden className="size-3" />
          <span>
            <WithNumber
              render={(count) => m.trade_match_they_have({ count })}
              count={band.theyHave}
              className="text-foreground"
            />
          </span>
        </span>
      ) : null}
      {band.youHave > 0 ? (
        <span className="flex items-center gap-1">
          <ArrowUpIcon aria-hidden className="size-3" />
          <span>
            <WithNumber
              render={(count) => m.trade_match_you_have({ count })}
              count={band.youHave}
              className="text-foreground"
            />
          </span>
        </span>
      ) : null}
    </span>
  );
}
