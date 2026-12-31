import { PlusIcon, XIcon } from "@phosphor-icons/react";
import type { PartnerSet } from "@repo/api/schemas/offer";
import { useId, useRef } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { RatioChip } from "@/features/list/ratio-chip";
import { AddTile } from "@/features/objekt/add-tile";
import { SerialNo } from "@/features/objekt/objekt-label";
import { asReprint } from "@/features/objekt/reprint";
import { itemLabel, itemName, offerNo, sideCount } from "@/features/offers/format";
import { type GetSource, addLabel } from "@/features/offers/get-source";
import { ObjektTile, type TileNote } from "@/features/offers/objekt-tile";
import type { Collections, OfferPick, OfferSide } from "@/features/offers/pick";
import { byCollection, countOf, totalOf } from "@/features/offers/quantity";
import { objektsIn } from "@/features/offers/set-picks";
import { pickedSetView } from "@/features/offers/set-view";
import { AnySerial } from "@/features/offers/wrong-copy";
import { formatCount } from "@/lib/number";
import { joinList } from "@/lib/text";
import { TONE_EDGE, TONE_FILL } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { AskingTotalLine, type TotalLine } from "./asking-total-line";
import { NeutralLine } from "./neutral-line";
import { SetCard } from "./set-card";

function notesOf(side: OfferSide, pick: OfferPick, flags: OfferPick["flags"], left: number | null) {
  const notes: TileNote[] = [];
  const copies = side === "get" ? (left ?? flags?.copies) : flags?.copies;
  if (pick.objektId === null && copies != null) {
    const count = formatCount(copies);
    notes.push({
      text:
        side === "get" ? m.offer_any_copy_ask_count({ count }) : m.offer_any_copy_count({ count }),
    });
  }
  if (flags && flags.inOpenOffer.length > 0) {
    const offers = joinList(flags.inOpenOffer.map(offerNo), "compact");
    notes.push({ text: m.offer_flag_in_open_offer({ offers }), warning: true });
  }
  return notes;
}

function withWarning(notes: TileNote[], warning: string | null | undefined): TileNote[] {
  return warning ? [{ text: warning, warning: true }, ...notes] : notes;
}

function withPrice(notes: TileNote[], price: PriceCaption | null): TileNote[] {
  return price ? [{ text: price.text, price: !price.muted }, ...notes] : notes;
}

type PriceCaption = { text: string; muted: boolean };

function setCardsOf(
  picks: readonly OfferPick[],
  sets: ReadonlyMap<number, PartnerSet> | undefined,
) {
  const cards = new Map<PartnerSet, OfferPick[]>();
  const loose: OfferPick[] = [];
  for (const pick of picks) {
    const set = pick.setId === undefined ? undefined : sets?.get(pick.setId);
    if (set) cards.set(set, [...(cards.get(set) ?? []), pick]);
    else loose.push(pick);
  }
  return { cards: [...cards].map(([set, own]) => ({ set, own })), loose };
}

function RemoveButton({ name, onRemove }: { name: string; onRemove: () => void }) {
  return (
    <Button
      variant="outline"
      size="icon-xs"
      aria-label={m.offer_remove_item({ name })}
      data-pick-remove
      onClick={onRemove}
      className="bg-background dark:bg-background rounded-full shadow-xs"
    >
      <XIcon />
    </Button>
  );
}

export function SideColumn({
  side,
  name,
  picks,
  collections,
  flagsOf,
  anyLeft,
  estimatedOf,
  reprintOf,
  reasonOf,
  warnOf,
  sets,
  setLabelOf,
  refused,
  refusedLabel,
  rule,
  post,
  closed = false,
  leaveEmpty,
  emptyInFix,
  loading,
  source,
  onAdd,
  onRemove,
  onRemoveMany,
  priceOf,
  total,
  askLine,
  giveRatios,
}: {
  side: OfferSide;
  name: string;
  picks: OfferPick[];
  collections: Collections;
  flagsOf: (pick: OfferPick) => OfferPick["flags"];
  anyLeft: (pick: OfferPick) => number | null;
  estimatedOf: (pick: OfferPick) => boolean;
  reprintOf: (pick: OfferPick) => true | undefined;
  reasonOf: (pick: OfferPick) => string | null;
  warnOf?: (pick: OfferPick) => string | null;
  sets?: ReadonlyMap<number, PartnerSet>;
  setLabelOf: (set: PartnerSet) => string;
  refused: ReadonlySet<string>;
  refusedLabel?: string | null;
  rule?: string | null;
  post?: string | null;
  closed?: boolean;
  leaveEmpty: boolean;
  /** leave out unless in a fix: the announcing region has to be there before its text */
  emptyInFix?: string | null;
  loading?: ReadonlySet<string>;
  source: GetSource | undefined;
  onAdd: () => void;
  onRemove: (pick: OfferPick) => void;
  onRemoveMany: (picks: OfferPick[]) => void;
  priceOf?: (pick: OfferPick) => PriceCaption | null;
  total?: TotalLine | null;
  askLine?: string | null;
  giveRatios?: ReadonlyMap<string, number>;
}) {
  const headingId = useId();
  const emptyTextId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const problemOf = (pick: OfferPick) =>
    loading?.has(pick.key)
      ? null
      : (reasonOf(pick) ??
        (refused.has(pick.key) ? (refusedLabel ?? m.offer_flag_refused()) : null));
  const { cards, loose } = setCardsOf(picks, sets);
  const ordered = byCollection(loose);
  const problems = new Map(loose.map((pick) => [pick.key, problemOf(pick)]));
  for (const { own } of cards) {
    const problem = own.map(problemOf).find((found) => found !== null) ?? null;
    for (const pick of own) problems.set(pick.key, problem);
  }
  const blockedPicks = picks.filter((pick) => problems.get(pick.key) !== null);
  const blockedReasons = [...new Set(blockedPicks.flatMap((pick) => problems.get(pick.key) ?? []))];
  const focusPick = (index: number) => {
    const xs = listRef.current?.querySelectorAll<HTMLButtonElement>("[data-pick-remove]");
    (xs?.[Math.min(index, xs.length - 1)] ?? addRef.current ?? headingRef.current)?.focus();
  };
  const addName = addLabel(side, source, name, post);
  const hint =
    !closed && picks.length === 0 && leaveEmpty && !emptyInFix
      ? side === "give"
        ? m.offer_side_give_empty()
        : m.offer_side_get_empty()
      : null;
  return (
    <section aria-labelledby={headingId} className="@container flex min-w-0 flex-col gap-2">
      <h2
        ref={headingRef}
        id={headingId}
        tabIndex={-1}
        className="focus-visible:ring-ring flex w-fit items-baseline gap-2 rounded-sm text-sm font-medium outline-none focus-visible:ring-2"
      >
        {side === "give" ? m.offer_side_give() : m.offer_side_get()}
        {closed && picks.length === 0 ? null : (
          <span className="text-muted-foreground text-xs font-normal">
            {sideCount(totalOf(picks))}
          </span>
        )}
      </h2>
      {rule ? <NeutralLine>{rule}</NeutralLine> : null}
      <div role="status" className="empty:sr-only">
        {blockedPicks.length > 0 ? (
          <div
            className={cn(
              "flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border px-3 py-2",
              TONE_FILL.destructive,
              TONE_EDGE.destructive,
            )}
          >
            <p className="min-w-0 flex-1 text-xs text-pretty">
              <span className="text-destructive-foreground font-medium">
                {m.offer_blocked_banner({ count: formatCount(objektsIn(blockedPicks)) })}
              </span>
              {blockedReasons.map((reason) => (
                <span key={reason} className="text-muted-foreground block">
                  {reason}
                </span>
              ))}
            </p>
            <Button
              variant="outline"
              size="xs"
              onClick={() => {
                flushSync(() => onRemoveMany(blockedPicks));
                focusPick(0);
              }}
            >
              {m.offer_remove_them()}
            </Button>
          </div>
        ) : null}
      </div>
      {picks.length > 0 ? (
        <ul ref={listRef} className="grid grid-cols-4 gap-1 p-0.5 @sm:grid-cols-6">
          {cards.map(({ set, own }, i) => {
            const { name, label, items } = pickedSetView(set, own, collections, setLabelOf);
            return (
              <li key={`set:${set.id}`} className="col-span-full min-w-0">
                <SetCard
                  name={name}
                  label={label}
                  items={items}
                  picks={own}
                  collections={collections}
                  problem={problems.get(own[0]!.key) ?? null}
                  slot={
                    <RemoveButton
                      name={name}
                      onRemove={() => {
                        flushSync(() => onRemoveMany(own));
                        focusPick(i);
                      }}
                    />
                  }
                />
              </li>
            );
          })}
          {closed ? null : (
            <li className="@container min-w-0 p-1">
              <AddTile
                ref={addRef}
                data-add-spot={side}
                aria-label={addName}
                title={addName}
                disabled={source === undefined}
                onClick={onAdd}
              />
            </li>
          )}
          {ordered.map((pick, i) => {
            const estimated = estimatedOf(pick);
            const reprint = reprintOf(pick);
            const label = itemLabel({ ...pick, serialEstimated: estimated, reprint }, collections);
            const problem = problems.get(pick.key) ?? null;
            const giveRatio = giveRatios?.get(pick.key);
            return (
              <li key={pick.key} className="min-w-0">
                <ObjektTile
                  slug={pick.collectionSlug}
                  collection={asReprint(collections[pick.collectionSlug], reprint)}
                  serial={
                    pick.objektId === null ? (
                      <AnySerial />
                    ) : pick.serial === null ? null : (
                      <SerialNo serial={pick.serial} estimated={estimated} />
                    )
                  }
                  label={label}
                  times={countOf(pick)}
                  problem={problem}
                  notes={withPrice(
                    problem
                      ? []
                      : withWarning(
                          notesOf(side, pick, flagsOf(pick), anyLeft(pick)),
                          warnOf?.(pick),
                        ),
                    priceOf?.(pick) ?? null,
                  )}
                  badge={
                    side === "get" ? (
                      pick.ratio !== undefined && (
                        <RatioChip ratio={pick.ratio} side="have" owner={false} />
                      )
                    ) : giveRatio !== undefined ? (
                      <RatioChip
                        ratio={giveRatio}
                        side="want"
                        owner={false}
                        name={itemName(pick, collections)}
                        offer
                      />
                    ) : undefined
                  }
                  slot={
                    <RemoveButton
                      name={label}
                      onRemove={() => {
                        flushSync(() => onRemove(pick));
                        focusPick(cards.length + i);
                      }}
                    />
                  }
                />
              </li>
            );
          })}
        </ul>
      ) : closed ? null : (
        <button
          ref={addRef}
          type="button"
          data-add-spot={side}
          aria-describedby={hint || emptyInFix ? emptyTextId : undefined}
          disabled={source === undefined}
          onClick={onAdd}
          className="hover:border-foreground/40 hover:bg-muted focus-visible:ring-ring flex min-h-20 w-full items-center justify-center rounded-lg border border-dashed px-3 py-4 text-sm font-medium outline-none focus-visible:ring-2 disabled:pointer-events-none disabled:opacity-64"
        >
          <span className="min-w-0 text-center text-pretty wrap-anywhere">
            <PlusIcon aria-hidden className="me-1.5 inline size-4 align-[-0.2em]" />
            {addName}
          </span>
        </button>
      )}
      {hint ? (
        <p id={emptyTextId} className="text-muted-foreground text-xs text-pretty">
          {hint}
        </p>
      ) : null}
      {emptyInFix !== undefined ? (
        <div role="status" className="empty:sr-only">
          {picks.length === 0 && emptyInFix ? (
            <p id={emptyTextId} className="text-muted-foreground text-sm text-pretty">
              {emptyInFix}
            </p>
          ) : null}
        </div>
      ) : null}
      {askLine ? <p className="text-sm text-pretty">{askLine}</p> : null}
      {total ? <AskingTotalLine line={total} /> : null}
    </section>
  );
}
