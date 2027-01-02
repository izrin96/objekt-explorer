import type { OwnedGridObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
} from "@/components/ui/number-field";
import { useOpenAddToList } from "@/features/list/use-open-add-to-list";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { ReprintChip } from "@/features/objekt/reprint-chip";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { gridName } from "./grid-name";
import { type Grid, pickSpares, planGrid } from "./shape-grids";
import type { DraftPick } from "./use-draft-post";

const CARDS = "grid grid-cols-4 items-start gap-x-2 gap-y-3 @min-[35rem]:grid-cols-8";
const CELL = "flex min-w-0 flex-col items-center gap-0.5 text-center text-xs leading-tight";

export function OpenGrid({
  id,
  grid,
  leaveRsOut,
  ownedBySlug,
  onOpen,
  drafting,
  onDraft,
}: {
  id: string;
  grid: Grid<ValidObjekt>;
  leaveRsOut: boolean;
  ownedBySlug: ReadonlyMap<string, OwnedGridObjekt[]>;
  onOpen: (objekt: ValidObjekt) => void;
  drafting: boolean;
  onDraft: (pick: DraftPick) => void;
}) {
  const planId = useId();
  const openAddToList = useOpenAddToList();
  const [wanted, setWanted] = useState<number>();
  const { originalsReady, needsRs, plan, maxPlan, numbers } = planGrid(grid, leaveRsOut, wanted);

  const short = numbers.some((number) => number.missing > 0);
  const asks = numbers.flatMap(({ online, physical, ask }) => {
    const objekt = online ?? physical;
    return objekt && ask > 0 ? [{ objekt, ask }] : [];
  });
  const wants = asks.map(({ objekt }) => objekt);
  const wantOnly: DraftPick["wantOnly"] = {
    counts: new Map(asks.map(({ objekt, ask }) => [objekt.slug, ask])),
    version: leaveRsOut ? "original" : null,
  };
  const canDraft = asks.length > 0 && numbers.some((number) => number.spare > 0);
  const planLabel = m.grids_plan();

  return (
    <div
      id={id}
      role="region"
      aria-label={gridName(grid)}
      className="@container flex flex-col gap-3 px-1.5 pt-1 pb-3"
    >
      {needsRs && (
        <p className="text-muted-foreground text-xs text-pretty">
          {originalsReady > 0
            ? m.grids_rs_some({ count: formatCount(originalsReady) })
            : m.grids_rs_all()}
        </p>
      )}
      <div className="flex items-center justify-end gap-2">
        <Label htmlFor={planId}>{planLabel}</Label>
        <NumberField
          id={planId}
          size="sm"
          className="w-28"
          value={plan}
          min={1}
          max={maxPlan}
          onValueChange={(next) => {
            if (next !== null) setWanted(next);
          }}
        >
          <NumberFieldGroup>
            <NumberFieldDecrement aria-label={m.ratio_fewer({ name: planLabel })} />
            <NumberFieldInput className="px-0" />
            <NumberFieldIncrement aria-label={m.ratio_more({ name: planLabel })} />
          </NumberFieldGroup>
        </NumberField>
      </div>

      <ul className={CARDS}>
        {numbers.map((number) => {
          const { online, physical, missing } = number;
          const holdsOnline = online !== undefined && ownedBySlug.has(online.slug);
          const holdsPhysical = physical !== undefined && ownedBySlug.has(physical.slug);
          const objekt = (online && (holdsOnline || !holdsPhysical) ? online : physical)!;
          const physicalLabel = m.grids_physical({ count: formatCount(number.physicalCount) });
          return (
            <li key={number.number} className={CELL}>
              <ObjektCard
                objekt={objekt}
                className="w-full"
                imageClassName={
                  missing > 0
                    ? "rounded-photocard outline-muted-foreground outline-1 outline-offset-2 outline-dashed"
                    : undefined
                }
                qty={number.count}
                faded={missing > 0}
                description={
                  missing > 0 ? m.grids_needs({ count: formatCount(missing) }) : undefined
                }
                reprint={false}
                hideLabel
                hideSerial
                onOpen={onOpen}
              />
              <span className="mt-1 font-medium">{objekt.collectionNo}</span>
              {missing > 0 && (
                <span className="font-semibold">
                  {m.grids_needs({ count: formatCount(missing) })}
                </span>
              )}
              <span className="text-muted-foreground flex flex-col items-center gap-0.5">
                {number.spare > 0 && (
                  <span>{m.grids_spare({ count: formatCount(number.spare) })}</span>
                )}
                {number.reprints > 0 && (
                  <span className="flex items-center gap-1">
                    {formatCount(number.reprints)}
                    <ReprintChip />
                  </span>
                )}
                {number.inTrade > 0 && (
                  <span>{m.grids_in_trade({ count: formatCount(number.inTrade) })}</span>
                )}
                {number.coming > 0 && (
                  <span>{m.grids_on_the_way({ count: formatCount(number.coming) })}</span>
                )}
                {holdsOnline && holdsPhysical ? (
                  <Button
                    variant="link"
                    size="xs"
                    className="text-muted-foreground h-auto min-h-6 max-w-full px-0 text-xs font-normal whitespace-normal underline sm:h-auto sm:text-xs"
                    aria-label={`${physicalLabel} ${physical.collectionNo}`}
                    onClick={() => onOpen(physical)}
                  >
                    {physicalLabel}
                  </Button>
                ) : (
                  number.physicalCount > 0 && <span>{physicalLabel}</span>
                )}
              </span>
            </li>
          );
        })}
      </ul>

      {short && (
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={asks.length === 0}
            onClick={() => openAddToList(wants, { wantOnly })}
          >
            {m.grids_add_missing()}
          </Button>
          {canDraft && (
            <Button
              id={`${id}-draft`}
              variant="outline"
              size="sm"
              loading={drafting}
              onClick={() =>
                onDraft({
                  tokenIds: numbers.flatMap((number) => pickSpares(number, leaveRsOut)),
                  wants,
                  wantOnly,
                })
              }
            >
              {m.grids_draft_post()}
            </Button>
          )}
          {asks.length === 0 && (
            <span className="text-muted-foreground text-xs">{m.grids_all_on_the_way()}</span>
          )}
        </div>
      )}

      {grid.specials.length > 0 && (
        <div className="flex flex-col gap-2 border-t pt-3">
          {grid.specials.length === 2 && (
            <p className="text-muted-foreground text-xs">{m.grids_reward()}</p>
          )}
          <ul className={CARDS}>
            {grid.specials.map(({ objekt, held }) => (
              <li key={objekt.slug} className={CELL}>
                <ObjektCard
                  objekt={objekt}
                  className="w-full"
                  qty={held}
                  hideLabel
                  hideSerial
                  onOpen={onOpen}
                />
                <span className="mt-1 font-medium">{objekt.collectionNo}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
