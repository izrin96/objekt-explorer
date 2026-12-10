import { CheckIcon } from "@phosphor-icons/react";

export function SelectedMark({ count }: { count?: number }) {
  return (
    <span className="rounded-photocard border-foreground aspect-photocard pointer-events-none absolute inset-x-0 top-0 grid place-items-start justify-end border-2 p-1">
      <span className="bg-foreground text-background grid size-5 place-items-center rounded-full text-xs font-medium">
        {count === undefined ? <CheckIcon weight="bold" className="size-3" /> : count}
      </span>
    </span>
  );
}
