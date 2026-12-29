import { CaretDownIcon, CaretUpIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { UNDECIDED_MS } from "@repo/lib/reprint";
import type { GridObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { CountBar } from "@/components/shared/count-bar";
import { EmptyState } from "@/components/shared/empty-state";
import { MessageMarkup } from "@/components/shared/message-markup";
import { countMarkup } from "@/components/shared/rich-message";
import { Button } from "@/components/ui/button";
import { MenuItem, MenuSeparator } from "@/components/ui/menu";
import { GenerateDiscordButton } from "@/features/discord/generate-discord-button";
import type { ExtraFacet } from "@/features/filters/facet-keys";
import {
  CombineDupsToggle,
  DisablePinToggle,
  TransferableToggle,
} from "@/features/filters/filter-toggle";
import { LONG_TAIL } from "@/features/filters/long-tail";
import { isFiltering } from "@/features/filters/search-schema";
import { useFilters } from "@/features/filters/use-filters";
import { VersionFilter } from "@/features/filters/version-filter";
import { AddToListProvider } from "@/features/list/add-to-list-dialog";
import { AddToListAction, AddToListMenuItem } from "@/features/list/add-to-list-menu-item";
import { ObjektDrawer } from "@/features/objekt/drawer";
import type { OwnedRowMenu } from "@/features/objekt/drawer/owned";
import { useObjektLink } from "@/features/objekt/drawer/use-objekt-link";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { ObjektCardMenu } from "@/features/objekt/objekt-card-menu";
import { copiesIn, isObjektOwned, ownedCopiesOf } from "@/features/objekt/objekt-utils";
import { ObjektVirtualGrid } from "@/features/objekt/objekt-virtual-grid";
import { allReprints } from "@/features/objekt/reprint";
import { SelectBar, SelectModeButton } from "@/features/objekt/select-bar";
import { CountedGridSkeleton, SkeletonGrid } from "@/features/objekt/skeleton-grid";
import { wantedListIds } from "@/features/profile/wanted-list-ids";
import { profileMatchesOptions } from "@/features/trade/queries";
import { ShowMyMatches } from "@/features/trade/show-my-matches";
import { useCurrentUser } from "@/features/user/hooks";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";
import { selectIsSelecting, useClearSelectionOnNavigate, useSelection } from "@/stores/selection";

import { CheckpointPopover } from "./checkpoint-popover";
import { CollectionEmpty, CollectionNotices } from "./collection-states";
import { LockMenuItem, PinMenuItem } from "./owner-actions";
import { ProfileToolbar } from "./profile-toolbar";
import { useOwnerActions } from "./use-owner-actions";
import { usePinOrder } from "./use-pin-order";
import { useProfileColumns, useProfileAuthed, useProfile } from "./use-profile";
import { isSpinAddress, useProfileObjekts } from "./use-profile-objekts";

const loadPinDnd = () => import("./pin-dnd");
type PinDndModule = Awaited<ReturnType<typeof loadPinDnd>>;

function usePinDnd(wanted: boolean) {
  const [loaded, setLoaded] = useState<PinDndModule | null>(null);
  useEffect(() => {
    if (!wanted || loaded) return;
    let live = true;
    void loadPinDnd().then(
      (mod) => {
        if (live) setLoaded(mod);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [wanted, loaded]);
  return loaded;
}

function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

export function CollectionView() {
  const profile = useProfile();
  const address = profile.address;
  const { data: user } = useCurrentUser();
  const isProfileAuthed = useProfileAuthed();
  const columns = useProfileColumns();
  const transferable = useFilters((f) => f.transferable);
  const grouped = useFilters((f) => f.grouped);
  const version = useFilters((f) => f.version);
  const selected = useSelection((s) => s.ids);
  const selecting = useSelection(selectIsSelecting);
  const toggleSelect = useSelection((s) => s.toggle);

  const {
    filtered: allFiltered,
    allOwned,
    catalogue,
    filters,
    rarityMap,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
    isPending,
  } = useProfileObjekts();

  const canMatch =
    Boolean(user) && !isProfileAuthed && filters.at === undefined && !isSpinAddress(address);
  const [showMatches, setShowMatches] = useState(false);
  const matchesOn = canMatch && showMatches;
  const matchesQuery = useQuery(profileMatchesOptions(matchesOn));
  const wanted = matchesOn ? matchesQuery.data?.want : undefined;
  const matchesAt = matchesQuery.dataUpdatedAt;
  const { filtered, matchedListIds } = useMemo(() => {
    if (!wanted) return { filtered: allFiltered, matchedListIds: [] };
    // as of the answer: a render may not read the clock
    const undecidedSince = matchesAt - UNDECIDED_MS;
    const listIds = new Set<number>();
    const matching = allFiltered.filter((objekt) => {
      if (!isObjektOwned(objekt) || !objekt.transferable) return false;
      const found = wantedListIds(wanted, objekt, undecidedSince);
      for (const id of found) listIds.add(id);
      return found.length > 0;
    });
    return { filtered: matching, matchedListIds: [...listIds] };
  }, [allFiltered, wanted, matchesAt]);
  const matchesPending = matchesOn && matchesQuery.isPending;
  const matchesFailed = matchesOn && matchesQuery.isError;

  const { togglePin, toggleLock, selectActions } = useOwnerActions(address);
  const { objekts, pinned, pinnedIds, reorder } = usePinOrder(
    address,
    filtered,
    filters.hidePin === true,
  );

  useClearSelectionOnNavigate();

  const { active, open, close } = useObjektLink<GridObjekt>(
    [objekts, allOwned, catalogue ?? []],
    !isPending && !hasNextPage,
  );

  const extras = useMemo<ExtraFacet[]>(
    () => [
      {
        key: "transferable",
        active: transferable === true,
        quick: true,
        Control: TransferableToggle,
      },
      { key: "grouped", active: grouped === true, quick: true, Control: CombineDupsToggle },
      ...(isSpinAddress(address)
        ? []
        : [{ key: "version", active: version !== undefined, Control: VersionFilter }]),
    ],
    [address, transferable, grouped, version],
  );

  const showActions = Boolean(user) && filters.at === undefined;

  const pinDnd = usePinDnd(isProfileAuthed);
  const dndEnabled =
    pinDnd !== null &&
    isProfileAuthed &&
    showActions &&
    !isFiltering(filters) &&
    filters.hidePin !== true &&
    pinnedIds.length > 1;

  const objektMenuItems = useCallback(
    (objekt: GridObjekt) => {
      const owned = isObjektOwned(objekt) ? objekt : null;
      const canEdit = isProfileAuthed && owned !== null;
      const pinIndex =
        owned?.isPin === true && !isFiltering(filters) ? pinnedIds.indexOf(owned.tokenId) : -1;
      const move = (to: number) => reorder(moveItem(pinnedIds, pinIndex, to), true);
      return (
        <>
          {canEdit && owned && (
            <>
              <PinMenuItem objekt={owned} onToggle={togglePin} />
              {pinIndex !== -1 && (
                <>
                  <MenuItem disabled={pinIndex === 0} onClick={() => move(pinIndex - 1)}>
                    <CaretUpIcon />
                    {m.objekt_menu_move_up()}
                  </MenuItem>
                  <MenuItem
                    disabled={pinIndex === pinnedIds.length - 1}
                    onClick={() => move(pinIndex + 1)}
                  >
                    <CaretDownIcon />
                    {m.objekt_menu_move_down()}
                  </MenuItem>
                </>
              )}
              <LockMenuItem objekt={owned} onToggle={toggleLock} />
            </>
          )}
          <AddToListMenuItem objekts={[objekt]} combined={grouped === true} />
        </>
      );
    },
    [filters, grouped, reorder, isProfileAuthed, pinnedIds, togglePin, toggleLock],
  );

  const renderCard = useCallback(
    (item: GridObjekt[], objekt: GridObjekt, priority = false, sortable = false) => {
      const qty = copiesIn(item);
      const owned = isObjektOwned(objekt) ? objekt : null;
      return (
        <ObjektCard
          objekt={objekt}
          selected={selected.has(objekt.id)}
          onToggleSelect={showActions ? (item) => toggleSelect(item.id) : undefined}
          longPressSelect={!sortable}
          onOpen={open}
          pin={owned?.isPin === true}
          lock={owned?.isLocked === true}
          faded={owned === null && objekt.copies === undefined}
          qty={qty > 1 ? qty : undefined}
          reprint={allReprints(item)}
          hideSerial={grouped === true}
          priority={priority}
        >
          {showActions && <ObjektCardMenu>{objektMenuItems(objekt)}</ObjektCardMenu>}
        </ObjektCard>
      );
    },
    [objektMenuItems, selected, showActions, toggleSelect, grouped, open],
  );

  const renderItem = useCallback(
    ({ item, rowIndex }: { item: GridObjekt[]; rowIndex: number }) => {
      const objekt = item[0];
      if (!objekt) return null;
      const sortable = dndEnabled && isObjektOwned(objekt) && objekt.isPin === true;
      const card = renderCard(item, objekt, rowIndex < 2, sortable && !selecting);
      // only the grid cell is sortable: the drag overlay renders the same card
      // and a second `useSortable` on its id would own the droppable instead.
      return sortable && pinDnd ? (
        <pinDnd.SortablePin id={objekt.tokenId} disabled={selecting}>
          {card}
        </pinDnd.SortablePin>
      ) : (
        card
      );
    },
    [dndEnabled, pinDnd, renderCard, selecting],
  );

  const renderOverlay = useCallback(
    (id: string) => {
      const objekt = pinned.find((item) => item.tokenId === id);
      return objekt ? (
        <div className="@container">
          <ObjektCard objekt={objekt} pin hideLabel className="rounded-photocard shadow-xl" />
        </div>
      ) : null;
    },
    [pinned],
  );

  const ownedCopies = useMemo(() => ownedCopiesOf(filtered, active), [active, filtered]);

  const ownedMenu = useCallback<OwnedRowMenu>(
    (item) => (
      <>
        {isProfileAuthed && (
          <>
            <PinMenuItem objekt={item} onToggle={togglePin} />
            <LockMenuItem objekt={item} onToggle={toggleLock} />
            <MenuSeparator />
          </>
        )}
        <AddToListMenuItem objekts={[item]} />
      </>
    ),
    [isProfileAuthed, togglePin, toggleLock],
  );

  const ownedTokens = useMemo(
    () => (grouped === true ? filtered.filter(isObjektOwned) : undefined),
    [filtered, grouped],
  );

  const hasPins = useMemo(
    () => allOwned.some((objekt) => isObjektOwned(objekt) && objekt.isPin === true),
    [allOwned],
  );

  const uniqueCount = new Set(filtered.map((objekt) => objekt.collectionId)).size;
  const ownerActions = isProfileAuthed
    ? selectActions(filtered.filter((objekt) => selected.has(objekt.id)))
    : [];

  return (
    <AddToListProvider
      address={address}
      copies={ownedTokens}
      copiesPartial={hasNextPage}
      oneVersion={filters.version !== undefined}
    >
      <ProfileToolbar
        longTail={LONG_TAIL.collection}
        extras={extras}
        extra={isSpinAddress(address) ? undefined : <CheckpointPopover />}
        actions={
          <>
            {canMatch && (
              <ShowMyMatches
                matching="want"
                on={showMatches}
                onChange={setShowMatches}
                count={wanted ? uniqueCount : null}
                listIds={matchedListIds}
                pending={matchesPending}
                error={matchesOn ? matchesQuery.error : null}
              />
            )}
            <GenerateDiscordButton objekts={filtered} />
          </>
        }
      />

      <CollectionNotices at={filters.at} />

      {matchesFailed ? null : isPending || matchesPending ? (
        <CountedGridSkeleton />
      ) : (
        <>
          <CountBar
            aside={
              <div className="flex shrink-0 items-center gap-1.5">
                {hasPins && (filters.hidePin === true || !isFiltering(filters)) && (
                  <DisablePinToggle />
                )}
                {showActions && filtered.length > 0 && <SelectModeButton />}
              </div>
            }
          >
            <MessageMarkup
              parts={m.profile_count_summary.parts({
                shown: `${formatCount(copiesIn(filtered))}${hasNextPage ? "+" : ""}`,
                unique: formatCount(uniqueCount),
              })}
              markup={countMarkup}
            />
          </CountBar>

          {wanted && filtered.length === 0 && hasNextPage ? (
            <>
              <PendingStatus />
              <SkeletonGrid />
            </>
          ) : wanted && filtered.length === 0 ? (
            <EmptyState
              icon={MagnifyingGlassIcon}
              title={m.list_matches_empty_title()}
              hint={m.profile_matches_empty_hint()}
              action={
                <Button variant="outline" size="sm" onClick={() => setShowMatches(false)}>
                  {m.list_matches_show_all()}
                </Button>
              }
            />
          ) : filtered.length === 0 ? (
            <CollectionEmpty filtering={isFiltering(filters)} />
          ) : (
            <PinDndOrPlain
              module={pinDnd}
              ids={pinnedIds}
              onReorder={reorder}
              renderOverlay={renderOverlay}
              disabled={!dndEnabled}
            >
              <ObjektVirtualGrid
                objekts={objekts}
                filters={filters}
                columns={columns}
                rarityMap={rarityMap}
                isProfile
                renderItem={renderItem}
                onLoadMore={fetchNextPage}
                hasNextPage={hasNextPage}
                isFetchingNextPage={isFetchingNextPage}
              />
            </PinDndOrPlain>
          )}
        </>
      )}

      {showActions && (
        <SelectBar objekts={filtered} secondary={ownerActions}>
          <AddToListAction objekts={filtered} combined={grouped === true} />
        </SelectBar>
      )}

      <ObjektDrawer
        objekt={active}
        onClose={close}
        owned={isSpinAddress(address) ? undefined : ownedCopies}
        ownedMenu={showActions ? ownedMenu : undefined}
        selectable={showActions}
        menu={showActions && active !== null ? objektMenuItems(active) : undefined}
      />
    </AddToListProvider>
  );
}

function PinDndOrPlain({
  module,
  ...props
}: { module: PinDndModule | null } & Parameters<PinDndModule["PinDnd"]>[0]) {
  if (!module) return props.children;
  return <module.PinDnd {...props} />;
}
