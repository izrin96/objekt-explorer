import { CardsThreeIcon } from "@phosphor-icons/react";
import type { CandidateCursor } from "@repo/api/schemas/common/cursor";
import { reprintField } from "@repo/lib/reprint";
import type { IndexedObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { type ReactNode, useRef, useState, useEffect } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { FadeScrollArea } from "@/components/shared/fade-scroll-area";
import { Button } from "@/components/ui/button";
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { LoadError } from "@/features/chat/attach/attach-picker-parts";
import { toSlugSet } from "@/features/compare/slug-set";
import { filterObjekts } from "@/features/filters/filter-utils";
import {
  type PickerFacetFilters,
  pickerFiltered,
  toFilterSearch,
} from "@/features/filters/picker-filters";
import { focusPickerSwitch } from "@/features/filters/picker-switch";
import { listEntriesOptions } from "@/features/list/queries";
import { CardGridSkeleton } from "@/features/objekt/card-grid";
import { collectionName } from "@/features/objekt/collection-name";
import { collectionOptions } from "@/features/objekt/queries";
import { asReprint, reprintName } from "@/features/objekt/reprint";
import { VirtualCardGrid } from "@/features/objekt/virtual-card-grid";
import { PICKER_EMPTY_CLASS } from "@/features/offers/candidate-grid";
import { candidateMatcher } from "@/features/offers/candidate-match";
import { emptyReason, type PickerView, viewInput } from "@/features/offers/picker-view";
import { turnOffHide } from "@/features/offers/use-picker-view";
import { useLoadAllPages } from "@/hooks/use-load-all-pages";
import { orpc } from "@/lib/orpc";
import { retryUnlessRefused } from "@/lib/orpc-error";
import { m } from "@/paraglide/messages";
import { useSettings } from "@/stores/settings";

import { withoutHeld } from "./add-objekts-request";
import { type CopyStack, type StackCopy, applyStack, stacksOf, tileOf } from "./copy-stacks";
import { BlockText, CopySerial, StackDialog } from "./stack-dialog";
import { blockText, labelOf, lineText, serialText } from "./stack-text";
import { TickTile } from "./tick-tile";
import type { Ticked } from "./ticked-tray";
import { wantRows } from "./want-rows";

export type GridProps = {
  slug: string;
  filters: PickerFacetFilters;
  ticked: Ticked;
  onToggle: (key: string, objekt: ValidObjekt) => void;
};

const addCandidatesOptions = (slug: string, filters: PickerFacetFilters, view: PickerView) =>
  orpc.list.addCandidates.infiniteOptions({
    input: (cursor: CandidateCursor | undefined) => ({
      slug,
      cursor,
      filters: {
        artist: filters.artist,
        member: filters.member,
        season: filters.season,
        class: filters.class,
        on_offline: filters.on_offline,
        collection: filters.collection,
      },
      ...viewInput(view),
    }),
    initialPageParam: undefined as CandidateCursor | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    staleTime: 30_000,
    retry: retryUnlessRefused,
  });

const tickValue = (collection: IndexedObjekt, copy: StackCopy): ValidObjekt => ({
  ...collection,
  id: copy.objektId,
  ...(copy.serial !== null && { serial: copy.serial }),
  ...reprintField(copy.reprint),
});

export function StackGrid({
  slug,
  filters,
  ticked,
  onToggle,
  onApply,
  view,
  onExtrasOff,
}: GridProps & {
  onApply: (apply: (ticked: Ticked) => Ticked) => void;
  view: PickerView;
  onExtrasOff: () => void;
}) {
  const query = useInfiniteQuery(addCandidatesOptions(slug, filters, view));
  useLoadAllPages(filters.search.trim().length > 0, query);
  const [dialog, setDialog] = useState<{
    stack: CopyStack;
    collection: IndexedObjekt;
    open: boolean;
  } | null>(null);
  const [opens, setOpens] = useState(0);
  const opener = useRef<HTMLElement | null>(null);
  // a list that hides serials names no copy in its entries, so a ticked one it now holds is
  // only told here
  const onList = (query.data?.pages ?? []).flatMap((page) =>
    page.items.flatMap((copy) => (copy.onList && ticked.has(copy.objektId) ? [copy.objektId] : [])),
  );
  useEffect(() => {
    if (onList.length > 0) onApply((current) => withoutHeld(current, onList));
  });

  if (query.isPending) return <CardGridSkeleton />;
  const pages = query.data?.pages ?? [];
  const items = pages.flatMap((page) => page.items);
  if (items.length === 0 && query.isError) {
    return <LoadError onRetry={() => void query.refetch()} />;
  }
  const collections: Record<string, IndexedObjekt | undefined> = Object.assign(
    {},
    ...pages.map((page) => page.collections),
  );
  const match = candidateMatcher(filters.search, collections);
  const tiles = stacksOf(match ? items.filter(match) : items).flatMap((stack) => {
    const collection = collections[stack.slug];
    return collection ? [{ stack, collection }] : [];
  });
  if (tiles.length === 0 && !query.hasNextPage) {
    const { reason } = emptyReason({ ...filters, matchOnly: false }, view, false);
    return (
      <FadeScrollArea className="flex-1">
        <EmptyState
          icon={CardsThreeIcon}
          bordered={false}
          className={PICKER_EMPTY_CLASS}
          title={
            reason === "extras"
              ? m.offer_picker_none_extra()
              : reason === "hide"
                ? m.offer_picker_none_transferable()
                : reason === "plain"
                  ? m.trade_composer_add_no_objekts()
                  : m.trade_composer_add_no_match()
          }
          hint={reason === "extras" ? m.offer_picker_none_extra_hint() : undefined}
          action={
            reason === "extras" || reason === "hide" ? (
              <Button
                variant="outline"
                size="sm"
                onClick={
                  reason === "extras"
                    ? (event) => {
                        focusPickerSwitch(event.currentTarget, m.offer_picker_only_extras());
                        onExtrasOff();
                      }
                    : turnOffHide
                }
              >
                {m.offer_picker_match_off()}
              </Button>
            ) : undefined
          }
        />
      </FadeScrollArea>
    );
  }

  return (
    <>
      <VirtualCardGrid
        key={String(view.onlyExtras)}
        sections={[{ title: null, items: tiles }]}
        getKey={({ stack }) => stack.slug}
        more={{
          has: query.hasNextPage,
          loading: query.isFetchingNextPage,
          failed: query.isFetchNextPageError,
          load: () => void query.fetchNextPage({ cancelRefetch: false }),
        }}
        renderItem={({ stack, collection }) => (
          <StackTile
            stack={stack}
            collection={collection}
            ticked={ticked}
            onToggle={onToggle}
            onOpen={(tile) => {
              opener.current = tile;
              setOpens((count) => count + 1);
              setDialog({ stack, collection, open: true });
            }}
          />
        )}
      />
      {dialog ? (
        <StackDialog
          open={dialog.open}
          stack={dialog.stack}
          collection={dialog.collection}
          ticked={ticked}
          opens={opens}
          finalFocus={() => (opener.current?.isConnected ? opener.current : true)}
          onOpenChange={(next) => setDialog((current) => current && { ...current, open: next })}
          onClosed={() => setDialog(null)}
          onConfirm={(draft) =>
            onApply((current) =>
              applyStack(current, dialog.stack, draft, (copy) =>
                tickValue(dialog.collection, copy),
              ),
            )
          }
        />
      ) : null}
    </>
  );
}

function VisualCaption({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="text-xxs flex min-w-0 flex-col text-center leading-tight @[9rem]:text-xs"
    >
      {children}
    </span>
  );
}

function StackTile({
  stack,
  collection,
  ticked,
  onToggle,
  onOpen,
}: {
  stack: CopyStack;
  collection: IndexedObjekt;
  ticked: Ticked;
  onToggle: GridProps["onToggle"];
  onOpen: (tile: HTMLElement) => void;
}) {
  const tile = tileOf(stack, ticked);
  const reprint = stack.copies.every((copy) => copy.reprint);
  const objekt = asReprint(collection, reprint)!;
  const name = reprintName(collectionName(stack.slug, collection), reprint);

  if (tile.kind === "toggle") {
    const { copy, block } = tile;
    return (
      <TickTile
        objekt={objekt}
        ticked={tile.ticked}
        disabled={block !== null}
        label={labelOf(
          m.offer_picker_tile_name_single({ name, line: serialText(copy) }),
          block ? [blockText(block)] : [],
        )}
        onToggle={() => onToggle(copy.objektId, tickValue(collection, copy))}
        caption={
          <VisualCaption>
            <span className="text-muted-foreground">
              <CopySerial copy={copy} />
            </span>
            {block ? <BlockText block={block} /> : null}
          </VisualCaption>
        }
      />
    );
  }

  return (
    <TickTile
      objekt={objekt}
      ticked={tile.kind === "dialog" && tile.picked > 0}
      mark={tile.kind === "dialog" ? tile.picked : undefined}
      dialog={tile.kind === "dialog"}
      disabled={tile.kind === "blocked"}
      label={labelOf(name, tile.lines.map(lineText))}
      onToggle={onOpen}
      caption={
        <VisualCaption>
          {tile.lines.map((line) =>
            line.kind === "block" ? (
              <BlockText key={line.kind} block={line.block} />
            ) : (
              <span
                key={line.kind}
                className={
                  line.kind === "untransferable"
                    ? "text-destructive-foreground"
                    : "text-muted-foreground"
                }
              >
                {lineText(line)}
              </span>
            ),
          )}
        </VisualCaption>
      }
    />
  );
}

const NONE_HELD: ReadonlySet<string> = new Set();

export function CollectionGrid({
  slug,
  filters,
  ticked,
  onToggle,
  hideHeld,
}: GridProps & { hideHeld: boolean }) {
  const { selectedArtistIds } = useCosmoArtist();
  const query = useQuery({
    ...collectionOptions({ artist: selectedArtistIds }),
    throwOnError: false,
  });
  const entries = useQuery(listEntriesOptions(slug, []));
  const onList = new Set(entries.data?.map((entry) => entry.slug));
  const held = useQuery(
    orpc.compare.linkedHeldSlugs.queryOptions({
      enabled: hideHeld,
      select: toSlugSet,
      staleTime: 30_000,
    }),
  );

  if (query.isPending || entries.isPending || (hideHeld && held.isPending)) {
    return <CardGridSkeleton />;
  }
  if (query.isError) return <LoadError onRetry={() => void query.refetch()} />;
  if (hideHeld && held.isLoadingError) {
    return <LoadError onRetry={() => void held.refetch()} />;
  }
  const all = query.data;
  if (all.length === 0) {
    return (
      <EmptyState
        icon={CardsThreeIcon}
        bordered={false}
        className={PICKER_EMPTY_CLASS}
        title={m.trade_composer_add_no_collections()}
      />
    );
  }
  const found = pickerFiltered(filters) ? filterObjekts(toFilterSearch(filters), all) : all;
  const { rows, allHeld } = wantRows(found, hideHeld ? (held.data ?? NONE_HELD) : NONE_HELD);
  if (allHeld) {
    return (
      <EmptyState
        icon={CardsThreeIcon}
        bordered={false}
        className={PICKER_EMPTY_CLASS}
        title={m.trade_composer_add_all_held()}
        action={
          <Button
            variant="outline"
            size="sm"
            onClick={() => useSettings.getState().set({ pickerHideHeld: false })}
          >
            {m.offer_picker_match_off()}
          </Button>
        }
      />
    );
  }
  if (rows.length === 0) return <NoMatch />;

  return (
    <VirtualCardGrid
      sections={[{ title: null, items: rows }]}
      getKey={(objekt) => objekt.slug}
      renderItem={(objekt) => {
        const marked = onList.has(objekt.slug);
        return (
          <TickTile
            objekt={objekt}
            ticked={ticked.has(objekt.slug)}
            disabled={marked}
            label={
              marked
                ? labelOf(collectionName(objekt.slug, objekt), [blockText("onList")])
                : undefined
            }
            onToggle={() => onToggle(objekt.slug, objekt)}
            caption={
              marked ? (
                <VisualCaption>
                  <BlockText block="onList" />
                </VisualCaption>
              ) : undefined
            }
          />
        );
      }}
    />
  );
}

function NoMatch() {
  return (
    <EmptyState
      icon={CardsThreeIcon}
      bordered={false}
      className={PICKER_EMPTY_CLASS}
      title={m.trade_composer_add_no_match()}
    />
  );
}
