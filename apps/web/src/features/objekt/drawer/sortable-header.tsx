import { SortAscendingIcon, SortDescendingIcon } from "@phosphor-icons/react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

import type { SortState } from "./sort-state";

export type { SortState };

type SortButtonProps<Key extends string> = {
  sort: SortState<Key>;
  column: Key;
  onToggle: (key: Key) => void;
  /** says it sorts where its own header, and so `aria-sort`, is hidden */
  pressable?: boolean;
  children: ReactNode;
};

export function SortButton<Key extends string>({
  sort,
  column,
  onToggle,
  pressable = false,
  children,
}: SortButtonProps<Key>) {
  const active = sort.key === column;

  return (
    <button
      type="button"
      aria-pressed={pressable ? active : undefined}
      onClick={() => onToggle(column)}
      className={cn(
        "focus-visible:ring-ring inline-flex cursor-pointer items-center gap-1 rounded-sm uppercase outline-none focus-visible:ring-2 pointer-coarse:py-1",
        active && "text-foreground",
      )}
    >
      {children}
      {active &&
        (sort.dir === "desc" ? (
          <SortAscendingIcon className="size-3.5" aria-hidden />
        ) : (
          <SortDescendingIcon className="size-3.5" aria-hidden />
        ))}
    </button>
  );
}

export function SortableHeader<Key extends string>({
  className,
  extra,
  ...button
}: SortButtonProps<Key> & { className?: string; extra?: ReactNode }) {
  const { sort, column } = button;

  return (
    <th
      scope="col"
      aria-sort={sort.key === column ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={cn("px-3 py-2 text-left font-medium", className)}
    >
      <SortButton {...button} />
      {extra}
    </th>
  );
}
