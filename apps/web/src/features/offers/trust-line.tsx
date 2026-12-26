import type { Reputation } from "@repo/api/schemas/reputation";

import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { sinceLabel } from "./since-label";

export function TrustLine({
  reputation,
  variant = "full",
  className,
}: {
  reputation: Reputation | null | undefined;
  variant?: "full" | "compact";
  className?: string;
}) {
  if (!reputation) return null;
  const { unfinished } = reputation;
  if (variant === "compact" && reputation.verified === 0 && unfinished === 0) {
    return (
      <span
        className={cn("bg-secondary text-muted-foreground rounded-sm px-1.5 text-xs", className)}
      >
        <span aria-hidden>{m.trust_new()}</span>
        <span className="sr-only">{m.trust_new_aria()}</span>
      </span>
    );
  }
  const count = formatCount(unfinished);
  const hint = m.trust_unfinished_hint();
  return (
    <span className={cn("text-muted-foreground block text-xs", className)}>
      <span className="sr-only">{m.trust_label()} </span>
      {reputation.verified === 0 ? (
        unfinished > 0 ? (
          <span title={hint} className="text-warning-foreground">
            <span className="inline-block">{m.trust_none_short()}</span>
            {" · "}
            <span className="inline-block">{m.trust_unfinished({ count })}</span>
            <span className="sr-only"> ({hint})</span>
          </span>
        ) : (
          m.trust_none()
        )
      ) : (
        <>
          <span className="whitespace-nowrap">
            {m.trust_verified({ count: formatCount(reputation.verified) })}
          </span>
          {unfinished > 0 ? (
            <>
              {" · "}
              <span title={hint} className="text-warning-foreground whitespace-nowrap">
                {m.trust_unfinished({ count })}
                <span className="sr-only"> ({hint})</span>
              </span>
            </>
          ) : null}
          {reputation.positive !== null ? (
            <>
              {" · "}
              <span aria-hidden>{`${reputation.positive}%`}</span>
              <span className="sr-only">{m.trust_positive({ percent: reputation.positive })}</span>
            </>
          ) : null}
          {variant === "full" ? (
            <>
              {" · "}
              <span className="whitespace-nowrap">
                {m.trust_since({ month: sinceLabel(reputation.since) })}
              </span>
            </>
          ) : null}
        </>
      )}
    </span>
  );
}
