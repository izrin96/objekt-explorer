import type { Outputs } from "@repo/api";
import { singlePrice } from "@repo/api/schemas/asking-total";
import { wantKey } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, type RefObject, use } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPanel,
  SheetPopup,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { getListLinkOption } from "@/features/list/list-link";
import { stackPriceText } from "@/features/list/list-price";
import { LIST_TYPE_LABEL } from "@/features/list/list-type-labels";
import { RatioChip } from "@/features/list/ratio-chip";
import { type RatioSide, ratioName, ratioSideOf } from "@/features/list/ratio-text";
import type { SetTileView } from "@/features/list/set-tile-view";
import { CardGridSkeleton } from "@/features/objekt/card-grid";
import { collectionName } from "@/features/objekt/collection-name";
import { ObjektCard, RATIO_ON_CARD } from "@/features/objekt/objekt-card";
import { asReprint, versionName } from "@/features/objekt/reprint";
import { NEAR_RING, RING, SlugTile } from "@/features/objekt/thumb-grid";
import { PanelCardGrid } from "@/features/objekt/virtual-card-grid";
import { formatCurrency } from "@/features/settings/currency-format";
import { nearCountText, nearRingText } from "@/lib/near-text";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { type NearOpen, type OpenSideObjekt, type SideNear } from "./near";
import { sideItemsOptions } from "./queries";
import { RuleTiles } from "./rule-tile";
import { offerActions } from "./set-offer-actions";
import { SetTiles } from "./set-tile";
import { feedSetViews, hasMoreMatches } from "./set-tiles";
import { SideCompareContext } from "./side-compare-context";
import type { SideProps } from "./side-props";

type SideItem = Outputs["trade"]["sideItems"]["items"][number];

function SideCard({
  item,
  collection: found,
  near,
  onOpen,
  ratioSide,
  currency,
}: {
  item: SideItem;
  collection: ValidObjekt | undefined;
  near: NearOpen | undefined;
  onOpen: OpenSideObjekt;
  ratioSide: RatioSide | null;
  currency: string | null;
}) {
  const description = near
    ? nearRingText(near.verb, item.qty)
    : item.ringed
      ? m.trade_match_ring()
      : undefined;
  const ring = item.ringed ? RING : near ? NEAR_RING : undefined;
  const collection = asReprint(found, item.reprint);
  if (!collection) return <SlugTile className={ring}>{item.slug}</SlugTile>;
  const price =
    currency !== null
      ? stackPriceText(item, (amount) => formatCurrency(amount, currency))
      : undefined;
  const amount = singlePrice(item);
  const salePrice = currency && amount !== null ? { amount, currency } : null;
  const ratio = item.ratio !== undefined && ratioSide ? item.ratio : undefined;
  const name = versionName(collectionName(item.slug, collection), item.version);
  return (
    <div
      className="min-w-0"
      title={
        ratio !== undefined && ratioSide
          ? ratioName(ratio, ratioSide, { owner: false, name })
          : undefined
      }
    >
      <ObjektCard
        objekt={collection}
        image="thumbnail"
        version={item.version}
        qty={item.qty > 1 ? item.qty : undefined}
        onOpen={(objekt) => onOpen(objekt, { near, price: salePrice })}
        imageClassName={ring}
        description={description}
        price={price?.text}
        priceMuted={price?.muted}
        note={currency !== null ? item.notes?.join("\n") : undefined}
        cornerBadge={
          ratio !== undefined && ratioSide ? (
            <RatioChip
              ratio={ratio}
              side={ratioSide}
              owner={false}
              name={name}
              className={RATIO_ON_CARD}
            />
          ) : undefined
        }
      />
    </div>
  );
}

const KEY_SWATCH = "bg-muted inline-block h-3.5 w-2.5 shrink-0 rounded-xs outline-offset-1";

function RingKey({ near }: { near: SideNear }) {
  return (
    <p className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
      <span className="flex items-center gap-2">
        <span aria-hidden className={`${KEY_SWATCH} outline-foreground outline-2`} />
        {m.trade_match_ring()}
      </span>
      <span className="flex items-center gap-2">
        <span
          aria-hidden
          className={`${KEY_SWATCH} outline-muted-foreground outline-2 outline-dashed`}
        />
        {nearCountText(near.verb, near.count)}
      </span>
    </p>
  );
}

export function SideItemsSheet({
  side,
  narrowed,
  open,
  onOpenChange,
  onOpen,
  finalFocus,
  actions,
  label,
  onOfferSet,
  ratio,
  seeAll,
  startOnAll,
}: SideProps & {
  onOfferSet?: (set: SetTileView) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocus?: RefObject<HTMLElement | null>;
  actions?: ReactNode;
  ratio?: string;
  seeAll: boolean;
  startOnAll: boolean;
}) {
  const compare = use(SideCompareContext);
  const ratioSide = ratioSideOf(side.role);
  const currency = side.role === "sale" ? (side.list.currency ?? "") : null;
  const queryClient = useQueryClient();
  const options = sideItemsOptions(side.list.id, compare, open);
  const query = useInfiniteQuery(options);
  const first = query.data?.pages[0];

  const seen = new Set<string>();
  const items: SideItem[] = [];
  const collections: Record<string, ValidObjekt | undefined> = {};
  for (const page of query.data?.pages ?? []) {
    Object.assign(collections, page.collections);
    for (const item of page.items) {
      const key = wantKey(item.slug, item.version);
      if (seen.has(key)) continue;
      seen.add(key);
      items.push(item);
    }
  }
  const ringed = items.filter((item) => item.ringed);
  const sets = feedSetViews(first?.sets ?? [], {
    collections,
    currency: side.list.currency,
    near: first?.near?.verb,
  });
  const ringedSets = sets.filter((set) => set.ringed);
  const startTab = !startOnAll && first && first.matched > 0 ? "matched" : "all";

  const openObjekt: OpenSideObjekt = (objekt, from) => {
    onOpenChange(false);
    onOpen(objekt, from);
  };
  const nearOf = (myListIds: readonly number[]): NearOpen | undefined =>
    first?.near
      ? { verb: first.near.verb, role: side.role, theirList: side.list.name, myListIds }
      : undefined;
  const matchLabel = (count: number) =>
    side.role === "want"
      ? m.trade_list_count_you_have({ count: formatCount(count) })
      : m.trade_list_count_you_want({ count: formatCount(count) });
  const more = (has: boolean) => ({
    has,
    loading: query.isFetchingNextPage,
    failed: query.isFetchNextPageError,
    load: () => void query.fetchNextPage({ cancelRefetch: false }),
  });

  const grid = (shown: readonly SideItem[], has: boolean) => (
    <PanelCardGrid
      sections={[{ title: null, items: shown }]}
      getKey={(item) => wantKey(item.slug, item.version)}
      more={more(has)}
      renderItem={(item) => (
        <SideCard
          item={item}
          collection={collections[item.slug]}
          near={item.near ? nearOf(item.near) : undefined}
          onOpen={openObjekt}
          ratioSide={ratioSide}
          currency={currency}
        />
      )}
    />
  );

  const setTiles = (shown: readonly SetTileView[]) =>
    shown.length > 0 ? (
      <SetTiles
        sets={shown}
        onOpen={(objekt, set) => openObjekt(objekt, { set })}
        actions={offerActions(side.role, shown, side.list.currency, onOfferSet)}
      />
    ) : null;

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(next) => {
        if (!next) queryClient.removeQueries({ queryKey: options.queryKey, exact: true });
      }}
    >
      <SheetPopup side="right" className="sm:max-w-3xl" finalFocus={finalFocus}>
        <SheetHeader>
          {label !== undefined ? (
            <SheetTitle className="font-display truncate">
              {LIST_TYPE_LABEL[side.role]()} · {label}
            </SheetTitle>
          ) : (
            <>
              <SheetTitle className="font-display truncate">{side.list.name}</SheetTitle>
              <SheetDescription>{LIST_TYPE_LABEL[side.role]()}</SheetDescription>
            </>
          )}
          {ratio ? <p className="text-sm text-pretty">{ratio}</p> : null}
        </SheetHeader>
        <SheetPanel className="flex flex-col gap-3">
          {side.list.description ? (
            <p className="text-muted-foreground text-sm text-pretty break-words whitespace-pre-wrap">
              {side.list.description}
            </p>
          ) : null}
          {narrowed && !seeAll && first?.matched === 0 ? (
            <p className="text-muted-foreground text-xs">{m.trade_side_unfiltered()}</p>
          ) : null}
          {first?.rules ? (
            <RuleTiles tiles={first.rules} collections={collections} onOpen={openObjekt} />
          ) : null}
          {!first ? (
            query.isError ? (
              <div className="flex flex-col items-center gap-2 py-6 text-sm">
                <p className="text-muted-foreground">{m.common_error_loading_data()}</p>
                <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
                  {m.common_error_retry()}
                </Button>
              </div>
            ) : (
              <CardGridSkeleton />
            )
          ) : (
            <Tabs key={startTab} defaultValue={startTab}>
              {first.matched > 0 ? (
                <TabsList aria-label={m.trade_side_tabs_label()}>
                  <TabsTab value="matched">{matchLabel(first.matched)}</TabsTab>
                  <TabsTab value="all">
                    {m.trade_side_all({
                      count: formatCount(first.items.length + first.more + sets.length),
                    })}
                  </TabsTab>
                </TabsList>
              ) : null}
              <TabsPanel value="matched" className="flex flex-col gap-3">
                {setTiles(ringedSets)}
                {grid(
                  ringed,
                  hasMoreMatches({
                    hasNextPage: query.hasNextPage,
                    ringedItems: ringed.length,
                    ringedSets: ringedSets.length,
                    matched: first.matched,
                  }),
                )}
              </TabsPanel>
              <TabsPanel value="all" className="flex flex-col gap-3">
                {first.near && first.near.count > 0 ? <RingKey near={first.near} /> : null}
                {setTiles(sets)}
                {grid(items, query.hasNextPage)}
              </TabsPanel>
            </Tabs>
          )}
        </SheetPanel>
        <SheetFooter className="flex-row flex-wrap py-3 *:flex-1 sm:*:flex-none">
          {actions}
          {label === undefined ? (
            <Button variant="outline" render={<Link {...getListLinkOption(side.list)} />}>
              {m.trade_side_open_list()}
            </Button>
          ) : null}
        </SheetFooter>
      </SheetPopup>
    </Sheet>
  );
}
