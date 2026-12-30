import { InfoIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { TONE_EDGE, TONE_FILL } from "@/lib/tone";
import { cn } from "@/lib/utils";

export function NeutralLine({ children }: { children: ReactNode }) {
  return (
    <p
      className={cn(
        "flex items-start gap-1.5 rounded-lg border px-3 py-2 text-xs text-pretty",
        TONE_FILL.neutral,
        TONE_EDGE.neutral,
      )}
    >
      <InfoIcon aria-hidden className="mt-px size-3.5 shrink-0" />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </p>
  );
}
