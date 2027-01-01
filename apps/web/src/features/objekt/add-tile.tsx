import { PlusIcon } from "@phosphor-icons/react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { TILE } from "./thumb-grid";

export function AddTile({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        TILE,
        "hover:text-foreground hover:border-foreground/40 hover:bg-muted focus-visible:ring-ring w-full border border-dashed bg-transparent outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-64",
        className,
      )}
      {...props}
    >
      <PlusIcon aria-hidden className="size-5" />
    </button>
  );
}
