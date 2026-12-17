import type { GridObjekt } from "@repo/lib/types/objekt";
import { type ReactElement, memo, useMemo } from "react";
import { WindowVirtualizer } from "virtua";

import { InfiniteSentinel } from "@/components/shared/infinite-sentinel";
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import type { FilterSearch } from "@/features/filters/search-schema";
import { useFilterData } from "@/features/filters/use-filter-data";
import { useWindowVirtualizerRestore } from "@/hooks/use-window-virtualizer-restore";
import { m } from "@/paraglide/messages";
import { useColumns } from "@/stores/columns";

import { type VirtualItem, buildVirtualData } from "./build-virtual-data";
import { ObjektGrid } from "./objekt-grid";
import { SelectionOrderContext } from "./selection-order";

// virtua's default is 200 px: a fast flick (5,000 px/s) reached ~half the cards before their image
// loaded. 400 px left none blank, at about +12% DOM nodes and a few points more frames missing the
// page's update under 4x CPU throttle; 300 px still left cards blank on desktop.
const GRID_BUFFER_PX = 400;

export type CardRing = { className: string; description: string };

type RenderItem<T extends GridObjekt> = (props: {
  item: T[];
  rowIndex: number;
  groupTitle: string;
  ring?: CardRing;
}) => ReactElement | null;

type ObjektVirtualGridProps<T extends GridObjekt> = {
  objekts: T[];
  filters: FilterSearch;
  columns?: number;
  renderItem: RenderItem<T>;
  isProfile?: boolean;
  rarityMap?: Map<string, number>;
  onLoadMore?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
};

export function ObjektVirtualGrid<T extends GridObjekt>({
  objekts,
  filters,
  columns: columnsProp,
  renderItem,
  isProfile = false,
  rarityMap,
  onLoadMore,
  hasNextPage = false,
  isFetchingNextPage = false,
}: ObjektVirtualGridProps<T>) {
  const responsiveColumns = useColumns();
  const columns = columnsProp ?? responsiveColumns;
  const { compareSeason, compareClass } = useFilterData();
  const { getArtist, compareMember } = useCosmoArtist();

  const data = useMemo(
    () =>
      buildVirtualData({
        objekts,
        filters,
        columns,
        getArtist,
        compareMember,
        compareSeason,
        compareClass,
        isProfile,
        rarityMap,
      }),
    [
      objekts,
      filters,
      columns,
      getArtist,
      compareMember,
      compareSeason,
      compareClass,
      isProfile,
      rarityMap,
    ],
  );

  const order = useMemo(
    () =>
      data.flatMap((item) =>
        item.type === "label" ? [] : item.items.flatMap((cell) => (cell[0] ? [cell[0].id] : [])),
      ),
    [data],
  );

  const { ref: virtualizerRef, cache: virtualizerCache } = useWindowVirtualizerRestore({
    count: data.length,
    layoutKey: columns,
    enabled: data.length > 0,
  });

  return (
    <SelectionOrderContext value={order}>
      {/* `key`: every row's height changes with the column count, and virtua
          keeps the measurements it already took */}
      <WindowVirtualizer
        key={columns}
        ref={virtualizerRef}
        cache={virtualizerCache}
        data={data}
        bufferSize={GRID_BUFFER_PX}
      >
        {(item) =>
          item.type === "label" ? (
            <div className="font-display pt-3 pb-3 text-base font-semibold">{item.title}</div>
          ) : (
            <GridRow row={item} columns={columns} renderItem={renderItem} />
          )
        }
      </WindowVirtualizer>

      {onLoadMore !== undefined && (
        <InfiniteSentinel
          label={m.infinite_query_load_more_aria()}
          hasNextPage={hasNextPage}
          isFetchingNextPage={isFetchingNextPage}
          fetchNextPage={onLoadMore}
        />
      )}
    </SelectionOrderContext>
  );
}

export function ObjektStaticGrid<T extends GridObjekt>({
  objekts,
  filters,
  renderItem,
  rarityMap,
  ring,
}: Pick<ObjektVirtualGridProps<T>, "objekts" | "filters" | "renderItem" | "rarityMap"> & {
  ring?: CardRing;
}) {
  const columns = useColumns();
  const { compareSeason, compareClass } = useFilterData();
  const { getArtist, compareMember } = useCosmoArtist();
  const data = buildVirtualData({
    objekts,
    filters,
    columns,
    getArtist,
    compareMember,
    compareSeason,
    compareClass,
    rarityMap,
  });
  return (
    <div>
      {data.map((item, index) =>
        item.type === "label" ? (
          <div
            key={`label:${item.title}`}
            className="font-display pt-3 pb-3 text-base font-semibold"
          >
            {item.title}
          </div>
        ) : (
          <GridRow key={index} row={item} columns={columns} renderItem={renderItem} ring={ring} />
        ),
      )}
    </div>
  );
}

/**
 * virtua calls its render function for every visible row on each scroll update, so without the
 * memo every card on screen renders again while the page scrolls.
 */
const GridRow = memo(function GridRow({
  row,
  columns,
  renderItem,
  ring,
}: {
  row: Extract<VirtualItem, { type: "row" }>;
  columns: number;
  renderItem: RenderItem<GridObjekt>;
  ring?: CardRing;
}) {
  return (
    <ObjektGrid columns={columns} className="pb-(--gutter)">
      {row.items.map((cell, index) => (
        <div key={cell[0]?.id ?? index} className="contents">
          {renderItem({ item: cell, rowIndex: row.rowIndex, groupTitle: row.groupTitle, ring })}
        </div>
      ))}
    </ObjektGrid>
  );
}) as <T extends GridObjekt>(props: {
  row: Extract<VirtualItem<T>, { type: "row" }>;
  columns: number;
  renderItem: RenderItem<T>;
  ring?: CardRing;
}) => ReactElement;
