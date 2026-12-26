import type { GridObjekt } from "@repo/lib/types/objekt";
import type { ComponentProps, ReactNode, Ref } from "react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { TogglePrimitive } from "@/components/ui/toggle";
import { ObjektStaticGrid } from "@/features/objekt/objekt-virtual-grid";
import { NEAR_RING } from "@/features/objekt/thumb-grid";
import { MatchedListsChip } from "@/features/trade/matched-lists";
import type { SideNear } from "@/features/trade/near";
import { nearCountText, nearRingText } from "@/lib/near-text";
import { formatCount } from "@/lib/number";
import { refusalText } from "@/lib/refusal";
import { toneChip } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

export function ShowMyMatches({
  toggleRef,
  matching,
  on,
  onChange,
  count,
  listIds,
  near,
  pending,
  error,
}: {
  toggleRef?: Ref<HTMLButtonElement>;
  matching: "have" | "want";
  on: boolean;
  onChange: (on: boolean) => void;
  count: number | null;
  listIds: readonly number[];
  near?: SideNear;
  pending: boolean;
  error: Error | null;
}) {
  return (
    <>
      <TogglePrimitive
        ref={toggleRef}
        pressed={on}
        onPressedChange={onChange}
        render={
          <Button
            size="sm"
            variant="outline"
            className="data-pressed:border-foreground data-pressed:bg-input/64 dark:data-pressed:bg-input scroll-mt-18 whitespace-nowrap"
          />
        }
      >
        {pending ? <Spinner className="size-3.5" /> : null}
        {m.list_show_my_matches()}
      </TogglePrimitive>
      {error ? (
        <span role="alert" className="text-destructive-foreground text-xs">
          {refusalText(error)}
        </span>
      ) : null}
      {on && count !== null && count > 0 ? (
        <MatchedListsChip
          listIds={listIds}
          near={near}
          className={cn(toneChip("success"), "h-6 shrink-0 rounded-sm border px-1.5 text-xs")}
        >
          {matching === "have"
            ? m.trade_list_count_you_have({ count: formatCount(count) })
            : m.trade_list_count_you_want({ count: formatCount(count) })}
        </MatchedListsChip>
      ) : null}
      {on && near ? (
        count !== null && count > 0 ? (
          <span className="text-muted-foreground text-xs">
            · {nearCountText(near.verb, near.count)}
          </span>
        ) : (
          <MatchedListsChip
            listIds={[]}
            near={near}
            className="text-muted-foreground h-6 shrink-0 rounded text-xs"
          >
            {nearCountText(near.verb, near.count)}
          </MatchedListsChip>
        )
      ) : null}
    </>
  );
}

const NEAR_SHOWN = 120;

export function NearMatches<T extends GridObjekt>({
  near,
  objekts,
  above,
  ...grid
}: {
  near: SideNear;
  objekts: readonly T[];
  above?: ReactNode;
} & Omit<ComponentProps<typeof ObjektStaticGrid<T>>, "objekts" | "ring">) {
  const tiles = grid.filters.grouped
    ? [...Map.groupBy(objekts, (objekt) => objekt.collectionId).values()]
    : objekts.map((objekt) => [objekt]);
  const shown = tiles.slice(0, NEAR_SHOWN).flat();
  const rest = tiles.length - NEAR_SHOWN;
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2">
      <h3 id={titleId} className="text-muted-foreground text-sm">
        {nearCountText(near.verb, near.count)}
      </h3>
      {above}
      <ObjektStaticGrid
        {...grid}
        objekts={shown}
        ring={{ className: NEAR_RING, description: nearRingText(near.verb, 1) }}
      />
      {rest > 0 ? (
        <p className="text-muted-foreground text-xs">
          {m.trade_more_count({ count: formatCount(rest) })}
        </p>
      ) : null}
    </section>
  );
}
