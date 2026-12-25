import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { canHoldSets } from "@repo/api/schemas/list";
import { ruleLine } from "@repo/api/schemas/list-rule";
import type { ValidCustomSort } from "@repo/cosmo/types/common";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useDeferredValue, useMemo, useRef, useState } from "react";

import { CountBar, TotalCount } from "@/components/shared/count-bar";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { CompareBanner } from "@/features/compare/compare-banner";
import { isComparing } from "@/features/compare/search-schema";
import { useCompareQuery, useCompareSearch, useSetCompare } from "@/features/compare/use-compare";
import { GenerateDiscordButton } from "@/features/discord/generate-discord-button";
import type { ExtraFacet } from "@/features/filters/facet-keys";
import { useScopedFacets } from "@/features/filters/facets";
import { FilterBar } from "@/features/filters/filter-bar";
import { CombineDupsToggle } from "@/features/filters/filter-toggle";
import { filterObjekts } from "@/features/filters/filter-utils";
import { LONG_TAIL } from "@/features/filters/long-tail";
import { EmptyStateReset } from "@/features/filters/reset-button";
import { useCanonicalFilters, useResetFilters } from "@/features/filters/use-filters";
import { ObjektDrawer } from "@/features/objekt/drawer";
import { ObjektCard, PriceCaption } from "@/features/objekt/objekt-card";
import { ObjektCardMenu } from "@/features/objekt/objekt-card-menu";
import { ownedCopiesOf } from "@/features/objekt/objekt-utils";
import { type CardRing, ObjektVirtualGrid } from "@/features/objekt/objekt-virtual-grid";
import { SelectBar, SelectModeButton } from "@/features/objekt/select-bar";
import { CountedGridSkeleton } from "@/features/objekt/skeleton-grid";
import { useCollectionRarity } from "@/features/objekt/use-collection-rarity";
import { useCurrency } from "@/features/settings/use-currency";
import { useOpenComposer } from "@/features/trade/composer/use-open-composer";
import { LoadError } from "@/features/trade/load-error";
import { NearNote } from "@/features/trade/near-note";
import { canShowMatches } from "@/features/trade/show-matches";
import { NearMatches, ShowMyMatches } from "@/features/trade/show-my-matches";
import { useListMatches } from "@/features/trade/use-list-matches";
import { useCurrentUser, useUserLists } from "@/features/user/hooks";
import { formatCount } from "@/lib/number";
import { refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";
import { useClearSelectionOnNavigate, useSelection } from "@/stores/selection";

import { AddToListProvider } from "./add-to-list-dialog";
import { AddToListAction, AddToListMenuItem } from "./add-to-list-menu-item";
import { FixSets } from "./fix-sets-dialog";
import { EmptyList } from "./list-empty";
import { LIST_TITLE_ID } from "./list-header";
import { formatConvertedPrice, formatPrice } from "./list-price";
import { activeNearOf } from "./list-view-rules";
import { listEntriesOptions } from "./queries";
import { RatioChip } from "./ratio-chip";
import { groupRatio, ratioSideOf, ratioTargets } from "./ratio-text";
import { RemoveFromListDialog } from "./remove-from-list-dialog";
import { RemoveUntransferable } from "./remove-untransferable";
import { useListRules } from "./rules/queries";
import { RulesStrip } from "./rules/rules-strip";
import { SetCountDialog } from "./set-count-dialog";
import { SetDialog } from "./set-dialog";
import { looseOf, setMembersOf, wholeSetsOnly } from "./set-entries";
import { entrySetLabels, type SetListTerms } from "./set-label";
import { SetPriceDialog } from "./set-price-dialog";
import { SetRatioDialog } from "./set-ratio-dialog";
import { UngroupDialog } from "./ungroup-dialog";
import { isUntransferableGroup, untransferableOf, withoutUntransferable } from "./untransferable";
import { useEntryDialogs } from "./use-entry-dialogs";
import { useListEntryActions } from "./use-list-entry-actions";
import { useListOwned } from "./use-list-owned";
import { useListTarget } from "./use-list-target";
import { oldestFirst, wantTiles } from "./want-tiles";

export function ListView() {
  const list = useListTarget();

  return (
    <AddToListProvider
      address={list.isProfileBind ? (list.profileAddress ?? undefined) : undefined}
      sourceList={list.isProfileBind && list.hideSerial === true ? list.slug : undefined}
    >
      <RulesStrip />
      <ListEntries />
    </AddToListProvider>
  );
}

function ListEntries() {
  const list = useListTarget();
  const isOwner = useListOwned();
  const { data: user } = useCurrentUser();

  const search = useCompareSearch();
  const compare = isComparing(search) ? search : null;
  const ownLists = useUserLists();
  const compareName =
    compare?.cmp_type === "list"
      ? ownLists.find((owned) => owned.slug === compare.cmp_to)?.name
      : undefined;
  const setCompare = useSetCompare();
  const clearCompare = useCallback(() => setCompare(null), [setCompare]);

  const matchable = canShowMatches(list, !!user, isOwner) && compare === null;
  const [showMatches, setShowMatches] = useState(false);
  const matches = useListMatches(list, matchable && showMatches);

  const { data: rules } = useListRules(list.slug, list.listType);
  const ruleLines =
    list.listType === "want" && rules && rules.length > 0 ? rules.map(ruleLine) : undefined;

  const { selectedArtistIds } = useCosmoArtist();
  const entriesQuery = useQuery({
    ...listEntriesOptions(list.slug, selectedArtistIds),
    staleTime: 30_000,
    enabled: compare === null,
  });
  const ownerSees = isOwner && list.isProfileBind && compare === null;
  const wholeQuery = useQuery({
    ...listEntriesOptions(list.slug, []),
    staleTime: 30_000,
    enabled: ownerSees && selectedArtistIds.length > 0,
  });
  const wholeEntries = selectedArtistIds.length > 0 ? wholeQuery.data : entriesQuery.data;
  const compareQuery = useCompareQuery(list.slug, compare);
  const query = compare !== null ? compareQuery : entriesQuery;

  const objekts = useMemo(() => {
    if (compare !== null) return compareQuery.data?.objekts ?? [];
    const entries = entriesQuery.data ?? [];
    return isOwner ? entries : wholeSetsOnly(entries);
  }, [compare, compareQuery.data, entriesQuery.data, isOwner]);

  const { facets, groups } = useScopedFacets();
  const { rarityMap, isLoading: rarityLoading } = useCollectionRarity();
  const filters = useCanonicalFilters();
  const deferredFilters = useDeferredValue(filters);
  const reset = useResetFilters();
  const kept = useMemo(() => filterObjekts(deferredFilters, objekts), [deferredFilters, objekts]);
  const filtered = useMemo(() => {
    const matched = matches.slugs;
    return matched ? kept.filter((objekt) => matched.has(objekt.slug)) : kept;
  }, [kept, matches.slugs]);
  const nearObjekts = useMemo(() => {
    const near = matches.near?.slugs;
    return near ? kept.filter((o) => near.has(o.slug)) : [];
  }, [kept, matches.near]);

  const isWant = list.listType === "want";
  const grouped = isWant || filters.grouped === true;
  const gridFilters = useMemo(
    () => (isWant ? { ...deferredFilters, grouped: true } : deferredFilters),
    [isWant, deferredFilters],
  );
  const extras = useMemo<ExtraFacet[]>(
    () =>
      isWant ? [] : [{ key: "grouped", active: grouped, quick: true, Control: CombineDupsToggle }],
    [isWant, grouped],
  );

  const ids = useSelection((s) => s.ids);
  const toggle = useSelection((s) => s.toggle);
  const [activeGroup, setActiveGroup] = useState<ListObjekt[]>([]);

  useClearSelectionOnNavigate();

  const isSale = list.listType === "sale" && list.currency !== null;
  const canPrice = isOwner && isSale;
  const ratioSide = ratioSideOf(list.listType);
  const canRatio = isOwner && ratioSide !== null;
  const canCount = isOwner && isWant;
  const canSet = isOwner && canHoldSets(list.listType, list.isProfileBind);
  const listRatio = list.ratio ?? null;
  const currency = list.currency ?? "";
  const { formatConverted } = useCurrency();

  const sorts = useMemo<readonly ValidCustomSort[]>(
    () => [
      "date",
      "season",
      "collectionNo",
      "member",
      ...(list.isProfileBind && list.hideSerial !== true ? (["serial"] as const) : []),
      "duplicate",
      "rare",
      ...(list.listType === "sale" ? (["price"] as const) : []),
    ],
    [list.isProfileBind, list.hideSerial, list.listType],
  );

  const dialogs = useEntryDialogs();
  const { openPrice, openRatio, openCount, openRemove, openSet, openUngroup } = dialogs;
  const openUngroupOf = useCallback(
    (inSets: ListObjekt[]) => openUngroup(setMembersOf(wholeEntries ?? objekts, inSets)),
    [openUngroup, wholeEntries, objekts],
  );
  const openerGone = useRef(false);

  const selectable = useMemo(
    () => (isWant ? wantTiles(filtered).map(([lead]) => lead) : filtered),
    [isWant, filtered],
  );
  const selected = useMemo(
    () => selectable.filter((objekt) => ids.has(objekt.id)),
    [selectable, ids],
  );
  const targets = useMemo(
    () => ratioTargets(selected, filtered, grouped),
    [grouped, selected, filtered],
  );

  const { menuItems, ownerActions, ungroupEvents } = useListEntryActions({
    isOwner,
    canPrice,
    canRatio,
    canCount,
    canSet,
    comparing: compare !== null,
    openPrice,
    openRatio,
    openCount,
    openRemove,
    openSet,
    openUngroup: openUngroupOf,
    selected,
    targets,
  });

  const listTerms = useMemo<SetListTerms>(
    () => ({ currency, swaps: ratioSide === "have" ? { listRatio } : null }),
    [currency, ratioSide, listRatio],
  );
  const setLabels = useMemo(
    () => entrySetLabels(wholeEntries ?? objekts, listTerms),
    [wholeEntries, objekts, listTerms],
  );

  const renderObjekt = useCallback(
    (cell: { item: ListObjekt[]; rowIndex: number; ring?: CardRing }) => {
      const { rowIndex, ring } = cell;
      const item = isWant ? oldestFirst(cell.item) : cell.item;
      const objekt = item[0];
      if (!objekt) return null;
      const labels = [
        ...new Set(item.flatMap((copy) => (copy.set && setLabels.get(copy.set.id)) ?? [])),
      ];
      const priced = isSale ? looseOf(item)[0] : undefined;
      const member = item.find((copy) => copy.set);
      const unpriced = priced !== undefined && priced.price === null && !priced.isQyop;
      const ratio = ratioSide ? groupRatio(looseOf(item), listRatio) : null;

      return (
        <ObjektCard
          objekt={objekt}
          selected={ids.has(objekt.id)}
          onToggleSelect={user ? (value) => toggle(value.id) : undefined}
          onOpen={() => setActiveGroup(item)}
          qty={item.length > 1 ? item.length : undefined}
          hideSerial={grouped || list.hideSerial === true}
          untransferable={isUntransferableGroup(item)}
          price={priced ? formatPrice(currency, priced, canPrice) : undefined}
          priceMuted={unpriced}
          priceConverted={
            priced ? formatConvertedPrice(currency, priced, formatConverted) : undefined
          }
          onPriceClick={canPrice && compare === null ? () => openPrice(item) : undefined}
          note={priced?.note}
          badge={
            labels.length > 0 || ratio ? (
              <div className="flex min-w-0 flex-col items-center gap-1.5">
                {labels.map((label, i) => (
                  <PriceCaption
                    key={label}
                    price={label}
                    note={isSale && i === 0 ? member?.note : undefined}
                  />
                ))}
                {ratio && ratioSide ? (
                  <RatioChip
                    ratio={ratio.ratio}
                    side={ratioSide}
                    owner={isOwner}
                    inherited={ratio.inherited}
                  />
                ) : null}
              </div>
            ) : undefined
          }
          priority={rowIndex < 2}
          imageClassName={ring?.className}
          description={ring?.description}
        >
          {user ? <ObjektCardMenu>{menuItems(item)}</ObjektCardMenu> : null}
        </ObjektCard>
      );
    },
    [
      isWant,
      ids,
      toggle,
      user,
      currency,
      formatConverted,
      isSale,
      canPrice,
      compare,
      openPrice,
      grouped,
      list.hideSerial,
      setLabels,
      menuItems,
      ratioSide,
      listRatio,
      isOwner,
    ],
  );

  const untransferable = useMemo(
    () => (ownerSees ? untransferableOf(wholeEntries ?? []) : []),
    [ownerSees, wholeEntries],
  );
  const discordObjekts = useMemo(
    () => (list.isProfileBind ? withoutUntransferable(filtered) : filtered),
    [list.isProfileBind, filtered],
  );

  const showOwned = list.isProfileBind && list.hideSerial !== true;
  const activeObjekt = activeGroup[0] ?? null;
  // the drawer outlives a Set count, and Remove from the rows it opened with would miss the new ones
  const activeTile = useMemo(() => {
    if (!isWant) {
      const now = new Map(filtered.map((objekt) => [objekt.entryId, objekt]));
      return activeGroup.map((objekt) => now.get(objekt.entryId) ?? objekt);
    }
    const slug = activeGroup[0]?.slug;
    const now = filtered.filter((objekt) => objekt.slug === slug);
    return now.length > 0 ? now : activeGroup;
  }, [isWant, activeGroup, filtered]);
  const openComposer = useOpenComposer();
  const activeNear = activeNearOf(activeObjekt, matches.near, list);
  const ownedCopies = useMemo(
    () => (showOwned ? ownedCopiesOf(filtered, activeObjekt) : []),
    [activeObjekt, filtered, showOwned],
  );

  if (compare !== null && compareQuery.isError) {
    return (
      <CompareBanner
        compare={compare}
        targetName={compareName}
        onClear={clearCompare}
        error={refusalText(compareQuery.error)}
      />
    );
  }

  const nearSection =
    matches.near && nearObjekts.length > 0 ? (
      <NearMatches
        near={matches.near.side}
        objekts={nearObjekts}
        filters={gridFilters}
        rarityMap={rarityMap}
        renderItem={renderObjekt}
      />
    ) : null;
  return (
    <>
      <FilterBar
        facets={facets}
        groups={groups}
        sorts={sorts}
        longTail={LONG_TAIL.list}
        extras={extras}
        alwaysGrouped={isWant}
        actions={
          <>
            {matchable ? (
              <ShowMyMatches
                matching={list.listType === "want" ? "have" : "want"}
                on={showMatches}
                onChange={setShowMatches}
                count={matches.slugs?.size ?? null}
                listIds={matches.listIds}
                near={matches.near?.side}
                pending={matches.pending}
                error={matches.error}
              />
            ) : null}
            <GenerateDiscordButton objekts={discordObjekts} rules={ruleLines} />
          </>
        }
      />

      {compare !== null ? (
        <CompareBanner compare={compare} targetName={compareName} onClear={clearCompare} />
      ) : null}

      <RemoveUntransferable
        objekts={untransferable}
        slug={list.slug}
        finalFocus={() => document.getElementById(LIST_TITLE_ID)}
        className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2"
      >
        <p className="text-muted-foreground text-sm text-pretty">
          {untransferable.length === 1
            ? m.list_untransferable_one()
            : m.list_untransferable_some({ count: formatCount(untransferable.length) })}
        </p>
      </RemoveUntransferable>

      <FixSets
        entries={ownerSees ? (wholeEntries ?? []) : []}
        slug={list.slug}
        sale={list.listType === "sale"}
        currency={list.currency ?? null}
        finalFocus={() => document.getElementById(LIST_TITLE_ID)}
        className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2"
      />

      {query.isPending || rarityLoading ? (
        <CountedGridSkeleton priced={isSale} />
      ) : query.isError && !query.data ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : objekts.length === 0 ? (
        compare !== null ? (
          <EmptyState
            icon={MagnifyingGlassIcon}
            title={m.compare_view_empty_title()}
            hint={
              compare.cmp_mode === "missing"
                ? m.compare_view_empty_missing()
                : m.compare_view_empty_matches()
            }
          />
        ) : (
          <EmptyList />
        )
      ) : filtered.length === 0 && matches.slugs ? (
        <>
          <EmptyState
            icon={MagnifyingGlassIcon}
            title={m.list_matches_empty_title()}
            hint={nearSection ? undefined : m.list_matches_empty_hint()}
            action={
              <Button variant="outline" size="sm" onClick={() => setShowMatches(false)}>
                {m.list_matches_show_all()}
              </Button>
            }
          />
          {nearSection}
        </>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={MagnifyingGlassIcon}
          title={m.home_empty_title()}
          hint={m.list_filtered_empty_hint()}
          action={<EmptyStateReset onReset={reset} />}
        />
      ) : (
        <>
          <CountBar aside={user && <SelectModeButton />}>
            <TotalCount count={filtered.length} />
          </CountBar>
          <ObjektVirtualGrid
            objekts={filtered}
            filters={gridFilters}
            rarityMap={rarityMap}
            renderItem={renderObjekt}
          />
          {nearSection}
        </>
      )}

      {user && (
        <SelectBar objekts={selectable} secondary={ownerActions}>
          <AddToListAction objekts={selectable} />
        </SelectBar>
      )}

      <ObjektDrawer
        objekt={activeObjekt}
        onClose={() => setActiveGroup([])}
        owned={showOwned ? ownedCopies : undefined}
        ownedMenu={user ? (item) => <AddToListMenuItem objekts={[item]} /> : undefined}
        selectable={Boolean(user)}
        menu={user ? menuItems(activeTile) : undefined}
        note={
          activeObjekt && activeNear ? (
            <NearNote
              objekt={activeObjekt}
              near={activeNear}
              onClose={() => setActiveGroup([])}
              onCompose={openComposer}
            />
          ) : undefined
        }
      />

      {canPrice ? <SetPriceDialog {...dialogs.price} slug={list.slug} currency={currency} /> : null}
      {canRatio && ratioSide ? (
        <SetRatioDialog
          {...dialogs.ratio}
          slug={list.slug}
          side={ratioSide}
          listRatio={listRatio}
        />
      ) : null}
      {canCount ? <SetCountDialog {...dialogs.count} slug={list.slug} /> : null}
      {canSet ? (
        <SetDialog
          {...dialogs.set}
          entries={wholeEntries ?? []}
          slug={list.slug}
          listType={list.listType}
          listRatio={listRatio}
          currency={list.currency ?? null}
          onSaved={() => {
            openerGone.current = dialogs.set.mode !== "edit";
          }}
          finalFocus={() => {
            const gone = openerGone.current;
            openerGone.current = false;
            return gone ? document.getElementById(LIST_TITLE_ID) : true;
          }}
        />
      ) : null}
      {canSet ? (
        <UngroupDialog
          {...dialogs.ungroup}
          {...ungroupEvents}
          slug={list.slug}
          listTerms={listTerms}
        />
      ) : null}
      {isOwner ? <RemoveFromListDialog {...dialogs.remove} slug={list.slug} /> : null}
    </>
  );
}
