import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export const headRowClass = "text-muted-foreground bg-secondary/60 text-xs tracking-wide uppercase";

export function ScrollTable({
  label,
  className = "min-w-96",
  clipY = true,
  children,
}: {
  label: string;
  className?: string;
  clipY?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      data-overflow-ok
      tabIndex={0}
      role="region"
      aria-label={label}
      className={cn(
        "bg-card focus-visible:ring-ring overflow-x-auto rounded-lg border outline-none focus-visible:ring-2",
        clipY && "overflow-y-hidden",
      )}
    >
      <table className={cn("w-full border-collapse text-sm", className)}>
        <caption className="sr-only">{label}</caption>
        {children}
      </table>
    </div>
  );
}
