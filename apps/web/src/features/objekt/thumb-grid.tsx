import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const RING = "rounded-photocard outline-foreground outline-2 outline-offset-1";

export const NEAR_RING =
  "rounded-photocard outline-muted-foreground outline-2 outline-dashed outline-offset-1";

export const MATCH_CHIP = "border-foreground/33 text-foreground font-normal";

export const TILE =
  "bg-muted text-muted-foreground rounded-photocard aspect-photocard grid place-items-center";

export function SlugTile({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(TILE, "p-2 text-center font-mono text-xs leading-snug break-all", className)}
    >
      {children}
    </div>
  );
}
