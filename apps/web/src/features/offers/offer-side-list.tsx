import { CheckIcon, type Icon, XIcon } from "@phosphor-icons/react";
import type { OfferItemView } from "@repo/api/schemas/offer";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useId, useState } from "react";

import { MoreCount } from "@/components/shared/more-count";
import { Sheet, SheetHeader, SheetPanel, SheetPopup, SheetTitle } from "@/components/ui/sheet";
import { asReprint } from "@/features/objekt/reprint";
import { formatCount } from "@/lib/number";
import { joinList } from "@/lib/text";
import { m } from "@/paraglide/messages";

import { itemLabel } from "./format";
import { ItemLabel } from "./item-label";
import { ObjektTile, type TileMark } from "./objekt-tile";
import { OfferThumb } from "./offer-item";
import { type Collections, pickKey } from "./pick";
import { groupRows } from "./quantity";

const SIDE_TILES = 12;

export function OfferSideList({
  label,
  mark: Mark,
  items,
  collections,
  showSent,
  goneLabel,
  onOpen,
}: {
  label: string;
  /** Which way the side goes, for the eye: the label says it. */
  mark: Icon;
  items: OfferItemView[];
  collections: Collections;
  showSent: boolean;
  goneLabel: string | null;
  onOpen: (objekt: ValidObjekt) => void;
}) {
  const headingId = useId();
  const [sheetOpen, setSheetOpen] = useState(false);
  const rows = groupRows(items, pickKey);
  const shown = rows.length > SIDE_TILES ? rows.slice(0, SIDE_TILES - 1) : rows;
  const more = rows.length - shown.length;
  const showAll = m.offer_side_all({
    count: formatCount(items.length),
    side: label,
  });
  const sent = (item: OfferItemView) => showSent && item.sentAt !== null;
  const gone = (item: OfferItemView) => (item.gone ? goneLabel : null);
  const markOf = (item: OfferItemView): TileMark | undefined => {
    const label = gone(item);
    if (label) return { tone: "destructive", icon: XIcon, label };
    return sent(item)
      ? { tone: "success", icon: CheckIcon, label: m.offer_item_sent() }
      : undefined;
  };
  const labelsOf = (item: OfferItemView) => (item.notWanted ? [m.offer_label_not_wanted()] : []);
  const tileLabel = (item: OfferItemView, count: number) =>
    [
      itemLabel(item, collections),
      count > 1 ? m.offer_any_copy_times({ count: formatCount(count) }) : null,
      gone(item),
      sent(item) ? m.offer_item_sent() : null,
      ...labelsOf(item),
    ]
      .filter(Boolean)
      .join(" · ");
  const labelled = (pick: (item: OfferItemView) => boolean) =>
    joinList(rows.filter(({ item }) => pick(item)).map(({ item }) => itemLabel(item, collections)));
  const notWanted = labelled((item) => item.notWanted);

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-1.5">
      <h4 id={headingId} className="flex items-center gap-1 text-xs font-medium">
        <Mark aria-hidden className="text-muted-foreground size-3.5 shrink-0" />
        {items.length > 0 ? (
          <button
            type="button"
            aria-label={showAll}
            onClick={() => setSheetOpen(true)}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring rounded-sm outline-none focus-visible:ring-2"
          >
            {label} · <span>{formatCount(items.length)}</span>
          </button>
        ) : (
          <span className="text-muted-foreground">{label}</span>
        )}
      </h4>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">{m.offer_side_nothing()}</p>
      ) : (
        <ul className="grid grid-cols-4 gap-1 @max-md:grid-cols-6">
          {shown.map(({ key, item, count }) => (
            <li key={key} className="min-w-0">
              <ObjektTile
                compact
                slug={item.collectionSlug}
                collection={asReprint(collections[item.collectionSlug], item.reprint)}
                serial={null}
                label={tileLabel(item, count)}
                times={count}
                mark={markOf(item)}
                dim={gone(item) !== null}
                onOpen={onOpen}
              />
            </li>
          ))}
          {more > 0 ? (
            <li className="min-w-0">
              <button
                type="button"
                aria-label={showAll}
                onClick={() => setSheetOpen(true)}
                className="text-foreground hover:bg-accent/60 focus-visible:ring-ring rounded-photocard aspect-photocard grid w-full place-items-center border border-dashed text-xs font-semibold outline-none focus-visible:ring-2"
              >
                <MoreCount count={more} />
              </button>
            </li>
          ) : null}
        </ul>
      )}
      {notWanted ? (
        <p className="text-warning-foreground text-xs text-pretty">
          {m.offer_label_not_wanted_line({ objekts: notWanted })}
        </p>
      ) : null}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetPopup>
          <SheetHeader>
            <SheetTitle className="text-base">
              {label} · <span>{formatCount(items.length)}</span>
            </SheetTitle>
          </SheetHeader>
          <SheetPanel>
            <ul className="flex flex-col">
              {rows.map(({ key, item, count }) => (
                <li
                  key={key}
                  className="flex min-w-0 items-center gap-3 border-b py-1.5 last:border-b-0"
                >
                  <OfferThumb
                    slug={item.collectionSlug}
                    collection={collections[item.collectionSlug]}
                    onOpen={
                      onOpen && ((objekt) => onOpen(asReprint(objekt, item.reprint) ?? objekt))
                    }
                    className="w-9"
                  />
                  <span className="min-w-0 flex-1 text-sm break-words">
                    <ItemLabel item={item} collections={collections} />
                    {count > 1 ? (
                      <span className="text-muted-foreground">
                        {" "}
                        {m.offer_any_copy_times({ count: formatCount(count) })}
                      </span>
                    ) : null}
                    {gone(item) ? (
                      <span className="text-destructive-foreground block text-xs">
                        {gone(item)}
                      </span>
                    ) : null}
                    {sent(item) ? (
                      <span className="text-success-foreground block text-xs">
                        {m.offer_item_sent()}
                      </span>
                    ) : null}
                    {labelsOf(item).map((text) => (
                      <span key={text} className="text-muted-foreground block text-xs">
                        {text}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </SheetPanel>
        </SheetPopup>
      </Sheet>
    </section>
  );
}
