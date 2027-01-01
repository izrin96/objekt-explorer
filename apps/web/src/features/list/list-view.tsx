import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { canHoldSets, holdsVersion, takesVersion } from "@repo/api/schemas/list";
import { ruleLine } from "@repo/api/schemas/list-rule";
import type { ValidCustomSort } from "@repo/cosmo/types/common";
import type { ListObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { useQueryClient } from "@tanstack/react-query";
import {
  type ReactNode,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { CountBar, TotalCount } from "@/components/shared/count-bar";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { useArtistScopeNarrowed } from "@/features/artist/use-cosmo-artist";
import { CompareBanner } from "@/features/compare/compare-banner";
import { isComparing } from "@/features/compare/search-schema";
import { useCompareSearch, useSetCompare } from "@/features/compare/use-compare";
import { GenerateDiscordButton } from "@/features/discord/generate-discord-button";
import type { ExtraFacet } from "@/features/filters/facet-keys";
import { useScopedFacets } from "@/features/filters/facets";
import { FilterBar } from "@/features/filters/filter-bar";
import { CombineDupsToggle } from "@/features/filters/filter-toggle";
import { filterObjekts } from "@/features/filters/filter-utils";
import { LONG_TAIL } from "@/features/filters/long-tail";
import { EmptyStateReset } from "@/features/filters/reset-button";
import { useCanonicalFilters, useResetFilters } from "@/features/filters/use-filters";
import { VersionFilter } from "@/features/filters/version-filter";
import { collectionName } from "@/features/objekt/collection-name";
import { ObjektDrawer } from "@/features/objekt/drawer";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { ObjektCardMenu } from "@/features/objekt/objekt-card-menu";
import { ownedCopiesOf } from "@/features/objekt/objekt-utils";
import { type CardRing, ObjektVirtualGrid } from "@/features/objekt/objekt-virtual-grid";
import { allReprints, sameVersion, stackFront } from "@/features/objekt/reprint";
import { SelectBar, SelectModeButton } from "@/features/objekt/select-bar";
import { CountedGridSkeleton } from "@/features/objekt/skeleton-grid";
import { useCollectionRarity } from "@/features/objekt/use-collection-rarity";
import { useCurrency } from "@/features/settings/use-currency";
import { useOpenComposer } from "@/features/trade/composer/use-open-composer";
import { LoadError } from "@/features/trade/load-error";
import { NearNote } from "@/features/trade/near-note";
import { RuleTiles } from "@/features/trade/rule-tile";
import { canShowMatches } from "@/features/trade/show-matches";
import { NearMatches, ShowMyMatches } from "@/features/trade/show-my-matches";
import { useListMatches } from "@/features/trade/use-list-matches";
import { useCurrentUser, useUserLists } from "@/features/user/hooks";
import { refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";
import { allTicked, useClearSelectionOnNavigate, useSelection } from "@/stores/selection";

import { AddToListProvider } from "./add-to-list-dialog";
import { AddToListAction, AddToListMenuItem } from "./add-to-list-menu-item";
import { idsOfCard, partlyTickedCards } from "./card-ticks";
import { joinedNotes } from "./entry-note";
import { FixSets } from "./fix-sets-dialog";
import { keepsVersion } from "./keeps-version";
import { EmptyList } from "./list-empty";
import { LIST_TITLE_ID } from "./list-header";
import {
  askText,
  convertedAskText,
  entriesAsk,
  notedPrices,
  pricedEntries,
  sharedNote,
} from "./list-price";
import { ListPartHeading, ListSets } from "./list-sets";
import {
  activeNearOf,
  matchedRules,
  matchesBody,
  offersVersion,
  rulesOnly,
} from "./list-view-rules";
import { everyCopyOf, refreshOpened } from "./opened-entries";
import { refetchStaleList } from "./queries";
import { RatioChip } from "./ratio-chip";
import { groupRatio, ratioSideOf, ratioTargets } from "./ratio-text";
import { RemoveFromListDialog } from "./remove-from-list-dialog";
import { RemoveUntransferable } from "./remove-untransferable";
import { useListRules } from "./rules/queries";
import { RulesStrip } from "./rules/rules-strip";
import { SetCountDialog } from "./set-count-dialog";
import { SetDialog } from "./set-dialog";
import { looseOf, partlyTicked, setsOf, splitSets } from "./set-entries";
import { entrySetLabel, setListTerms } from "./set-label";
import { SetMemberActions } from "./set-member-actions";
import { setNameOf } from "./set-name";
import { SetNoteDialog } from "./set-note-dialog";
import { SetPartNote } from "./set-part-note";
import { SetPriceDialog } from "./set-price-dialog";
import { SetRatioDialog } from "./set-ratio-dialog";
import type { SetActions } from "./set-tile";
import { SetVersionDialog } from "./set-version-dialog";
import { UngroupDialog } from "./ungroup-dialog";
import { isUntransferableGroup, untransferableOf, withoutUntransferable } from "./untransferable";
import { useEntryDialogs } from "./use-entry-dialogs";
import { useListEntries } from "./use-list-entries";
import { useListEntryActions } from "./use-list-entry-actions";
import { useListOwned } from "./use-list-owned";
import { useListTarget } from "./use-list-target";
import { oldestFirst, wantCellKey, wantTiles } from "./want-tiles";

export function ListView() {
  const list = useListTarget();

  return (
    <AddToListProvider
      address={list.isProfileBind ? (list.profileAddress ?? undefined) : undefined}
      sourceList={list.isProfileBind && list.hideSerial === true ? list.slug : undefined}
    >
      <ListEntries />
    </AddToListProvider>
  );
}

function ListEntries() {
  const list = useListTarget();
  const isWant = list.listType === "want";
  const isOwner = useListOwned();
  const { data: user } = useCurrentUser();
  const queryClient = useQueryClient();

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
  const matchesToggle = useRef<HTMLButtonElement>(null);

  const rulesQuery = useListRules(list.slug, list.listType);
  const rules = isWant ? rulesQuery.data : undefined;
  const scopeNarrowed = useArtistScopeNarrowed();
  const ruleLines = rules && rules.length > 0 ? rules.map(ruleLine) : undefined;

  const ownerSees = isOwner && list.isProfileBind && compare === null;
  const { query, listed, objekts, wholeList, setEntries } = useListEntries({
    slug: list.slug,
    compare,
    isOwner,
    needsWhole: ownerSees,
  });
  const onlyRules = rulesOnly({
    rules,
    entries: query.data ? objekts : undefined,
    comparing: compare !== null,
    scopeNarrowed,
  });
  const rulesFailed = isWant && rulesQuery.isError && !rules;
  const rulesUnread = isWant && !rules && !scopeNarrowed;

  const { facets, groups } = useScopedFacets();
  const { rarityMap, isLoading: rarityLoading } = useCollectionRarity();
  const filters = useCanonicalFilters();
  const deferredFilters = useDeferredValue(filters);
  const reset = useResetFilters();
  const entriesHoldVersion = holdsVersion(list.listType, list.isProfileBind);
  const chosen = entriesHoldVersion ? deferredFilters.version : undefined;
  const ofVersion = useMemo(
    () =>
      chosen === undefined
        ? objekts
        : objekts.filter((objekt) => keepsVersion(objekt, chosen, isWant)),
    [objekts, chosen, isWant],
  );
  const kept = useMemo(
    () =>
      filterObjekts(
        // it reads the version off a copy, and these entries name none
        entriesHoldVersion ? { ...deferredFilters, version: undefined } : deferredFilters,
        ofVersion,
      ),
    [entriesHoldVersion, deferredFilters, ofVersion],
  );
  const filtered = useMemo(() => {
    const matched = matches.slugs;
    return matched
      ? kept.filter((objekt) => matched.has(objekt.slug) && !matches.skip.has(objekt.entryId!))
      : kept;
  }, [kept, matches.slugs, matches.skip]);
  const { sets, loose } = useMemo(() => {
    if (!setEntries) return { sets: [], loose: filtered };
    const passing = new Set(filtered.map((objekt) => objekt.entryId));
    return splitSets(setEntries, (entry) => passing.has(entry.entryId));
  }, [setEntries, filtered]);
  const shown = useMemo(
    () => (sets.length > 0 ? [...sets.flatMap(({ members }) => members), ...loose] : loose),
    [sets, loose],
  );
  const near = useMemo(() => {
    const found = matches.near;
    const objektsNear = found
      ? kept.filter((o) => found.slugs.has(o.slug) && !found.skip.has(o.entryId!))
      : [];
    if (!setEntries) return { sets: [], loose: objektsNear };
    const passing = new Set(objektsNear.map((objekt) => objekt.entryId));
    const split = splitSets(setEntries, (entry) => passing.has(entry.entryId));
    const matched = new Set(sets.map(({ id }) => id));
    return { sets: split.sets.filter(({ id }) => !matched.has(id)), loose: split.loose };
  }, [kept, matches.near, setEntries, sets]);

  const grouped = isWant || filters.grouped === true;
  const gridFilters = useMemo(
    () => (isWant ? { ...deferredFilters, grouped: true } : deferredFilters),
    [isWant, deferredFilters],
  );
  // kept for the visit: a control that leaves as its choice is cleared takes the focus with it
  const [linked] = useState(filters.version !== undefined);
  const versionOffered =
    offersVersion(list, listed) ||
    (entriesHoldVersion && (linked || filters.version !== undefined));
  const extras = useMemo<ExtraFacet[]>(
    () => [
      ...(isWant
        ? []
        : [{ key: "grouped", active: grouped, quick: true, Control: CombineDupsToggle }]),
      ...(versionOffered
        ? [{ key: "version", active: filters.version !== undefined, Control: VersionFilter }]
        : []),
    ],
    [isWant, grouped, versionOffered, filters.version],
  );

  const ids = useSelection((s) => s.ids);
  const toggle = useSelection((s) => s.toggle);
  const [openedEntries, setOpenedEntries] = useState<ListObjekt[]>([]);
  const openedFrom = useRef<Element | null>(null);
  const [ruleObjekt, setRuleObjekt] = useState<ValidObjekt | null>(null);

  useClearSelectionOnNavigate();
  useEffect(() => {
    const { ids: ticked, drop } = useSelection.getState();
    const partly = partlyTicked(setEntries ?? [], ({ id }) => ticked.has(id));
    if (partly.length > 0) drop(partly.map(({ id }) => id));
  }, [setEntries]);
  const ticksCopies = grouped && !isWant;
  const cardCopies = useMemo(
    () => (ticksCopies ? [...loose, ...near.loose] : []),
    [ticksCopies, loose, near.loose],
  );
  useEffect(() => {
    const { ids: ticked, drop } = useSelection.getState();
    const partly = partlyTickedCards(cardCopies, ticked);
    if (partly.length > 0) drop(partly);
  }, [cardCopies]);

  const isSale = list.listType === "sale" && list.currency !== null;
  const canPrice = isOwner && isSale;
  const versioned = takesVersion(list.listType, list.isProfileBind);
  const ratioSide = ratioSideOf(list.listType);
  const canRatio = isOwner && ratioSide !== null;
  const canCount = isOwner && isWant;
  const canSet = isOwner && canHoldSets(list.listType, list.isProfileBind);
  // a sale list keeps its note in Set price
  const canNote = isOwner && list.listType !== "sale";
  const follows = list.postRatio ?? list.ratio ?? null;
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

  const cellKey = isWant ? wantCellKey : undefined;
  // two tiles of a collection can become one, and only its lead's tick stands for it
  useEffect(() => {
    if (!isWant) return;
    const { ids: ticked, drop } = useSelection.getState();
    const merged = wantTiles(objekts).flatMap(([, ...rest]) => rest.map(({ id }) => id));
    const stale = merged.filter((id) => ticked.has(id));
    if (stale.length > 0) drop(stale);
  }, [isWant, objekts]);

  const dialogs = useEntryDialogs();
  const {
    openPrice,
    openRatio,
    openNote,
    openCount,
    openRemove,
    openVersion,
    openSet,
    openUngroup,
  } = dialogs;
  const openPriceFor = useCallback(
    (pressed: ListObjekt[]) => openPrice(versioned ? pricedEntries(pressed, objekts) : pressed),
    [openPrice, versioned, objekts],
  );
  const openUngroupOf = useCallback(
    (inSets: ListObjekt[]) => openUngroup(setsOf(setEntries ?? [], inSets)),
    [openUngroup, setEntries],
  );

  const selectable = useMemo(
    () => (isWant ? wantTiles(loose).map(([lead]) => lead) : shown),
    [isWant, loose, shown],
  );
  const selected = useMemo(
    () => selectable.filter((objekt) => ids.has(objekt.id)),
    [selectable, ids],
  );
  const addable = useMemo(
    () => [...selectable, ...near.sets.flatMap(({ members }) => members), ...near.loose],
    [selectable, near],
  );
  const targets = useMemo(
    () => [
      ...selected.filter((objekt) => objekt.set),
      ...ratioTargets(looseOf(selected), loose, isWant),
    ],
    [isWant, selected, loose],
  );

  const {
    editPrice,
    menuItems,
    ownerActions,
    setTileActions,
    setDialog,
    ungroupDialog,
    versionFocus,
  } = useListEntryActions({
    isOwner,
    canPrice,
    canRatio,
    canCount,
    canSet,
    canNote,
    comparing: compare !== null,
    openPrice: openPriceFor,
    openRatio,
    openNote,
    openCount,
    openRemove,
    openVersion,
    openSet,
    openUngroup: openUngroupOf,
    targets,
  });

  const listTerms = useMemo(
    () => setListTerms({ side: ratioSide, currency, follows }),
    [currency, ratioSide, follows],
  );
  const renderObjekt = useCallback(
    (cell: { item: ListObjekt[]; ring?: CardRing }) => {
      const { ring } = cell;
      const item = isWant ? oldestFirst(cell.item) : cell.item;
      const objekt = item[0];
      if (!objekt) return null;
      const tickIds = isWant ? [objekt.id] : item.map(({ id }) => id);
      const ask = isSale ? entriesAsk(item) : null;
      const price = ask && askText(ask, currency, canPrice);
      const pressPrice = canPrice && compare === null ? editPrice : undefined;
      const priceLines = (isSale ? notedPrices(item) : null)?.map(({ note, version, entries }) => {
        const { text, muted } = askText(entriesAsk(entries), currency, canPrice);
        const onPriceClick = pressPrice && (() => pressPrice(entries));
        return { key: entries[0]!.entryId, text, muted, note, version, onPriceClick };
      });
      const ratio = ratioSide ? groupRatio(item, follows) : null;

      return (
        <ObjektCard
          objekt={objekt}
          selected={allTicked(ids, tickIds)}
          onToggleSelect={user ? () => toggle(...tickIds) : undefined}
          onOpen={() => {
            openedFrom.current = document.activeElement;
            setOpenedEntries(item);
          }}
          qty={item.length > 1 ? item.length : undefined}
          reprint={allReprints(item)}
          version={isWant ? objekt.version : undefined}
          hideSerial={grouped || list.hideSerial === true}
          untransferable={isUntransferableGroup(item)}
          price={price?.text}
          priceMuted={price?.muted}
          priceConverted={ask ? convertedAskText(ask, currency, formatConverted) : undefined}
          onPriceClick={pressPrice && (() => pressPrice(item))}
          priceLines={priceLines}
          note={
            list.listType !== "sale" ? joinedNotes(item) : isSale ? sharedNote(item) : undefined
          }
          badge={
            ratio && ratioSide ? (
              <RatioChip
                ratio={ratio.ratio}
                side={ratioSide}
                owner={isOwner}
                inherited={ratio.inherited}
                name={collectionName(objekt.slug, objekt)}
              />
            ) : undefined
          }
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
      list.listType,
      canPrice,
      compare,
      editPrice,
      grouped,
      list.hideSerial,
      menuItems,
      ratioSide,
      follows,
      isOwner,
    ],
  );

  const untransferable = useMemo(
    () => (ownerSees ? untransferableOf(wholeList ?? []) : []),
    [ownerSees, wholeList],
  );
  const discordObjekts = useMemo(
    () => (list.isProfileBind ? withoutUntransferable(filtered) : filtered),
    [list.isProfileBind, filtered],
  );

  const showOwned = list.isProfileBind && list.hideSerial !== true;
  const gainsCopies = isWant || (grouped && !list.isProfileBind);
  const currentEntries = useMemo(() => {
    const onPage = [...shown, ...near.sets.flatMap(({ members }) => members)];
    // setting a version can take the opened tile off the page
    const opened = refreshOpened(openedEntries, objekts);
    if (!gainsCopies) return refreshOpened(opened, onPage);
    return everyCopyOf(opened, onPage, isWant ? wantCellKey : undefined);
  }, [gainsCopies, isWant, objekts, openedEntries, shown, near.sets]);
  const activeObjekt = useMemo(
    () => (showOwned ? currentEntries[0] : stackFront(currentEntries)) ?? null,
    [currentEntries, showOwned],
  );
  const activeSet =
    activeObjekt &&
    [...sets, ...near.sets].find(({ members }) =>
      members.some((member) => member.entryId === activeObjekt.entryId),
    );
  const tickIdsOf = (objekt: ValidObjekt) => {
    const onPage = idsOfCard(cardCopies, objekt.collectionId);
    return onPage.length > 0 ? onPage : [objekt.id];
  };
  const openComposer = useOpenComposer();
  const activeNear = activeNearOf(activeObjekt, matches.near, list);
  const ownedCopies = useMemo(() => {
    if (!showOwned || !activeObjekt) return [];
    const copies = ownedCopiesOf(shown, activeObjekt);
    return filters.version === undefined ? copies : sameVersion(copies, activeObjekt);
  }, [activeObjekt, shown, showOwned, filters.version]);

  const actions = (
    <>
      {matchable ? (
        <ShowMyMatches
          toggleRef={matchesToggle}
          matching={isWant ? "have" : "want"}
          on={showMatches}
          onChange={(on) => {
            setShowMatches(on);
            if (on) refetchStaleList(queryClient, list.slug);
          }}
          count={matches.count}
          listIds={matches.listIds}
          near={matches.near?.side}
          pending={matches.pending}
          error={matches.error}
        />
      ) : null}
      <GenerateDiscordButton objekts={discordObjekts} rules={ruleLines} />
    </>
  );
  const ruleTiles = matches.rules && rules ? matchedRules(matches.rules, rules) : null;
  const body = matchesBody({
    matched: matches.slugs,
    rulesMatched: matches.rules?.length ?? 0,
    objekts,
    shown: shown.length,
    hasRules: (rules?.length ?? 0) > 0,
    scopeNarrowed,
  });
  const listBehind = body === "list-behind" && query.data !== undefined;
  const { refetch } = query;
  useEffect(() => {
    if (listBehind) void refetch({ cancelRefetch: false });
  }, [listBehind, refetch]);
  const showAll = (
    <Button variant="outline" size="sm" onClick={() => setShowMatches(false)}>
      {m.list_matches_show_all()}
    </Button>
  );
  const withRules = (below: ReactNode) => (
    <>
      {onlyRules ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      {rulesFailed ? (
        <LoadError error={rulesQuery.error} onRetry={() => void rulesQuery.refetch()} />
      ) : (
        <RulesStrip
          rules={rules}
          opensSingle={query.data ? onlyRules : undefined}
          matchesToggle={matchesToggle}
          matched={
            ruleTiles && {
              count: ruleTiles.length,
              tiles: (
                <RuleTiles
                  tiles={ruleTiles}
                  collections={matches.collections}
                  onOpen={(objekt) => {
                    openedFrom.current = null;
                    setRuleObjekt(objekt);
                  }}
                />
              ),
            }
          }
        />
      )}
      {below}
    </>
  );

  if (compare !== null && query.isError) {
    return withRules(
      <CompareBanner
        compare={compare}
        targetName={compareName}
        onClear={clearCompare}
        error={refusalText(query.error)}
      />,
    );
  }

  const setTileProps = {
    terms: listTerms,
    onOpen: (objekt: ListObjekt) => {
      openedFrom.current = document.activeElement;
      setOpenedEntries([objekt]);
    },
    actions: setTileActions
      ? (setId: number, from: Parameters<SetActions>[1]) => (
          <SetMemberActions
            members={sets.find(({ id }) => id === setId)?.members ?? []}
            from={from}
            actions={setTileActions}
          />
        )
      : undefined,
  };
  const nearSection =
    matches.near && near.sets.length + near.loose.length > 0 ? (
      <NearMatches
        near={matches.near.side}
        objekts={near.loose}
        filters={gridFilters}
        rarityMap={rarityMap}
        renderItem={renderObjekt}
        cellKey={cellKey}
        above={
          near.sets.length > 0 ? (
            <ListSets
              {...setTileProps}
              sets={near.sets}
              matches={matches.near.slugs}
              near={matches.near.side.verb}
            />
          ) : null
        }
      />
    ) : null;
  return withRules(
    <>
      {onlyRules ? null : (
        <FilterBar
          facets={facets}
          groups={groups}
          sorts={sorts}
          longTail={LONG_TAIL.list}
          extras={extras}
          alwaysGrouped={isWant}
          actions={actions}
        />
      )}

      {compare !== null ? (
        <CompareBanner compare={compare} targetName={compareName} onClear={clearCompare} />
      ) : null}

      <RemoveUntransferable
        objekts={untransferable}
        slug={list.slug}
        finalFocus={() => document.getElementById(LIST_TITLE_ID)}
        className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm"
      />

      <FixSets
        entries={ownerSees ? (wholeList ?? []) : []}
        slug={list.slug}
        sale={list.listType === "sale"}
        listTerms={listTerms}
        finalFocus={() => document.getElementById(LIST_TITLE_ID)}
        className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2"
      />

      {onlyRules && body === null ? null : query.isPending || rarityLoading ? (
        <CountedGridSkeleton priced={isSale} />
      ) : query.isError && !query.data ? (
        <LoadError error={query.error} onRetry={() => void query.refetch()} />
      ) : body === "nothing-matches" ? (
        <>
          <EmptyState
            icon={MagnifyingGlassIcon}
            title={m.list_matches_empty_title()}
            hint={matches.near || onlyRules ? undefined : m.list_matches_empty_hint()}
            action={showAll}
          />
          {nearSection}
        </>
      ) : body === "rules-match" ? (
        nearSection
      ) : listBehind && query.isFetching ? (
        <CountedGridSkeleton priced={isSale} />
      ) : body !== null ? (
        <>
          <EmptyState
            icon={MagnifyingGlassIcon}
            title={listBehind ? m.home_empty_title() : m.list_matches_hidden_title()}
            hint={listBehind ? undefined : m.list_matches_hidden_hint()}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {body === "filters-hide" ? <EmptyStateReset onReset={reset} /> : null}
                {showAll}
              </div>
            }
          />
          {nearSection}
        </>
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
        ) : rulesUnread ? (
          rulesQuery.isPending ? (
            <CountedGridSkeleton />
          ) : null
        ) : (
          <EmptyList />
        )
      ) : shown.length === 0 ? (
        <EmptyState
          icon={MagnifyingGlassIcon}
          title={m.home_empty_title()}
          hint={m.list_filtered_empty_hint()}
          action={<EmptyStateReset onReset={reset} />}
        />
      ) : (
        <>
          <CountBar aside={user && <SelectModeButton />}>
            <TotalCount count={shown.length} />
          </CountBar>
          {sets.length > 0 ? (
            <>
              <ListPartHeading title={m.list_set_heading()} count={sets.length} />
              <ListSets {...setTileProps} sets={sets} matches={matches.slugs ?? undefined} />
              {loose.length > 0 ? (
                <ListPartHeading title={m.list_set_heading_loose()} count={loose.length} />
              ) : null}
            </>
          ) : null}
          <ObjektVirtualGrid
            objekts={loose}
            filters={gridFilters}
            rarityMap={rarityMap}
            renderItem={renderObjekt}
            ticksCopies={ticksCopies}
            cellKey={cellKey}
          />
          {nearSection}
        </>
      )}

      {user && (
        <SelectBar
          objekts={selectable}
          secondary={ownerActions}
          wants={isWant}
          tickedWith={(objekt) =>
            [...sets, ...near.sets]
              .find(({ members }) => members.some(({ id }) => id === objekt.id))
              ?.members.map(({ id }) => id) ?? (ticksCopies ? tickIdsOf(objekt) : undefined)
          }
        >
          <AddToListAction objekts={addable} onePerSlug={isWant} />
        </SelectBar>
      )}

      <ObjektDrawer
        objekt={activeObjekt ?? ruleObjekt}
        onClose={() => {
          setOpenedEntries([]);
          setRuleObjekt(null);
        }}
        owned={showOwned ? ownedCopies : undefined}
        ownedMenu={user ? (item) => <AddToListMenuItem objekts={[item]} /> : undefined}
        selectable={Boolean(user) && !activeSet && !ruleObjekt}
        tickIds={ticksCopies && activeObjekt ? tickIdsOf(activeObjekt) : undefined}
        finalFocus={() =>
          openedFrom.current?.isConnected === false ? document.getElementById(LIST_TITLE_ID) : true
        }
        menu={user && !ruleObjekt ? menuItems(currentEntries) : undefined}
        note={
          activeObjekt && (activeSet || activeNear) ? (
            <>
              {activeSet ? (
                <SetPartNote
                  name={setNameOf(activeSet.members)}
                  label={entrySetLabel(activeSet.members, listTerms)}
                />
              ) : null}
              {activeNear ? (
                <NearNote
                  objekt={activeObjekt}
                  near={activeNear}
                  onClose={() => setOpenedEntries([])}
                  onCompose={openComposer}
                />
              ) : null}
            </>
          ) : undefined
        }
      />

      {canPrice ? (
        <SetPriceDialog
          {...dialogs.price}
          slug={list.slug}
          currency={currency}
          versioned={versioned}
          isProfileBind={list.isProfileBind}
          finalFocus={setDialog.finalFocus}
        />
      ) : null}
      {canRatio && ratioSide ? (
        <SetRatioDialog {...dialogs.ratio} slug={list.slug} side={ratioSide} follows={follows} />
      ) : null}
      {canNote ? <SetNoteDialog {...dialogs.note} slug={list.slug} /> : null}
      {canCount ? <SetCountDialog {...dialogs.count} slug={list.slug} /> : null}
      {canCount ? (
        <SetVersionDialog
          {...dialogs.version}
          entries={objekts}
          slug={list.slug}
          finalFocus={versionFocus}
        />
      ) : null}
      {canSet ? (
        <SetDialog
          {...dialogs.set}
          wholeList={wholeList}
          slug={list.slug}
          listType={list.listType}
          follows={follows}
          currency={list.currency ?? null}
          {...setDialog}
        />
      ) : null}
      {canSet ? (
        <UngroupDialog
          {...dialogs.ungroup}
          {...ungroupDialog}
          slug={list.slug}
          listTerms={listTerms}
        />
      ) : null}
      {isOwner ? <RemoveFromListDialog {...dialogs.remove} slug={list.slug} /> : null}
    </>,
  );
}
