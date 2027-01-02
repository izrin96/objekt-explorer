import {
  ArrowsClockwiseIcon,
  CardsThreeIcon,
  CaretUpIcon,
  CurrencyDollarIcon,
  DotsThreeIcon,
  LinkBreakIcon,
  NoteIcon,
  PencilSimpleIcon,
  PlusIcon,
  ScalesIcon,
  StackIcon,
  StackPlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { takesNote } from "@repo/api/schemas/list";
import type { FollowedRatio } from "@repo/api/schemas/trade-ratio";
import { canBeReprint } from "@repo/lib/reprint";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { memo, type ReactNode, useMemo, useRef, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import { SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { filterObjekts } from "@/features/filters/filter-utils";
import { PickerFilterBar } from "@/features/filters/picker-filter-bar";
import {
  NO_PICKER_FILTERS,
  pickerFiltered,
  toFilterSearch,
} from "@/features/filters/picker-filters";
import { joinedNotes } from "@/features/list/entry-note";
import type { StoredList } from "@/features/list/list-draft";
import { askText, entriesAsk } from "@/features/list/list-price";
import { listEntriesOptions, listFindOptions } from "@/features/list/queries";
import { RatioChip } from "@/features/list/ratio-chip";
import { highestOwn, type RatioSide, ratioName } from "@/features/list/ratio-text";
import { partlyTicked, splitSets } from "@/features/list/set-entries";
import { type SetListTerms, setListTerms } from "@/features/list/set-label";
import { setNameOf } from "@/features/list/set-name";
import { entrySetView } from "@/features/list/set-tile-view";
import { SET_ITEM, SET_TOGGLES, SetToggle } from "@/features/list/set-toggle";
import { useOpenAddToList } from "@/features/list/use-open-add-to-list";
import { entryTiles, firstPerSlug, type Tile } from "@/features/list/want-tiles";
import { CardGridSkeleton } from "@/features/objekt/card-grid";
import { collectionName, copyName } from "@/features/objekt/collection-name";
import { PriceCaption, RATIO_ON_CARD } from "@/features/objekt/objekt-card";
import { ObjektNote } from "@/features/objekt/objekt-note";
import { versionName } from "@/features/objekt/reprint";
import { VirtualCardGrid } from "@/features/objekt/virtual-card-grid";
import { LoadError } from "@/features/trade/load-error";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { SideAddToList } from "./preview-entries";
import { tickActions } from "./tick-actions";
import { TickTile } from "./tick-tile";
import { TickedTray } from "./ticked-tray";
import { tileName } from "./tile-name";
import { useSideDialogs } from "./use-side-dialogs";

type Props = {
  slug: string;
  name: string;
  ratio: RatioSide | null;
  follows: FollowedRatio;
  onAdd: () => void;
  initialTicked?: readonly number[];
};

export function AllObjektsSheet(props: Props) {
  const { data: stored } = useQuery(listFindOptions(props.slug, true));
  return (
    <SideAddToList stored={stored}>
      <AllObjektsBody {...props} stored={stored} />
    </SideAddToList>
  );
}

const NO_ENTRIES: never[] = [];

type Action = { label: string; icon: ReactNode; run: (from: HTMLElement | null) => void };

function AllObjektsBody({
  slug,
  name,
  ratio,
  follows,
  onAdd,
  initialTicked,
  stored,
}: Props & { stored: StoredList | undefined }) {
  const entriesQuery = useQuery(listEntriesOptions(slug, []));
  const title = useRef<HTMLHeadingElement>(null);
  const change = useRef<HTMLButtonElement>(null);
  const [ticked, setTicked] = useState<ReadonlySet<number>>(() => new Set(initialTicked));
  const { bulkActions, dialogs, currency, takesSets } = useSideDialogs({
    slug,
    entries: entriesQuery.data ?? [],
    stored,
    side: ratio,
    follows,
    fallback: title,
    onGrouped: () => setTicked(new Set()),
  });
  const openAddToList = useOpenAddToList();
  const [filters, setFilters] = useState(NO_PICKER_FILTERS);

  const entries = entriesQuery.data ?? NO_ENTRIES;
  const partly = partlyTicked(entries, ({ entryId }) => ticked.has(entryId));
  if (partly.length > 0) {
    const cut = new Set(partly.map(({ entryId }) => entryId));
    setTicked(new Set([...ticked].filter((entryId) => !cut.has(entryId))));
  }
  const filtered = pickerFiltered(filters);
  const isWant = stored?.listType === "want";
  // by hand: the compiler would put this in one block with the ticks, and draw every set on each
  const { sets, loose } = useMemo(() => {
    const passing = new Set(
      (filtered ? filterObjekts(toFilterSearch(filters), entries) : entries).map(
        ({ entryId }) => entryId,
      ),
    );
    return splitSets(entries, ({ entryId }) => passing.has(entryId));
  }, [entries, filtered, filters]);
  const rows = entryTiles(loose, isWant);
  const selectedTiles = entryTiles(entries, isWant).filter(([lead]) => ticked.has(lead.entryId));
  const selected = selectedTiles.flat();
  const count = selected.length;
  const none = count === 0;
  const listTerms = setListTerms({ side: ratio, currency, follows });

  const tickedAll = (tiles: readonly ListObjekt[]) =>
    tiles.length > 0 && tiles.every(({ entryId }) => ticked.has(entryId));
  const toggle = (tiles: readonly ListObjekt[]) =>
    setTicked((prev) => {
      const next = new Set(prev);
      const on = tiles.some(({ entryId }) => !prev.has(entryId));
      for (const { entryId } of tiles) {
        if (on) next.add(entryId);
        else next.delete(entryId);
      }
      return next;
    });
  const shown = [...sets.flatMap(({ members }) => members), ...rows.map(([lead]) => lead)];
  const allTicked = tickedAll(shown);

  const {
    price,
    ratio: setRatio,
    note: setNote,
    count: setCount,
    version: setVersion,
    remove,
  } = bulkActions;
  const takes = tickActions(selected, takesSets);
  const setAction = (
    label: string,
    icon: ReactNode,
    act: (objekts: typeof selected, from: HTMLElement | null) => void,
  ): Action => ({ label, icon, run: (from) => act(selected, from) });
  const priceAction: Action | null =
    price && takes.priceOrRatio
      ? setAction(m.filter_set_price(), <CurrencyDollarIcon />, price)
      : null;
  const actions: Action[] = [
    ...(setRatio && takes.priceOrRatio
      ? [
          {
            label: m.filter_set_ratio(),
            icon: <ScalesIcon />,
            run: (from: HTMLElement | null) => setRatio(selected, from),
          },
        ]
      : []),
    ...(setCount
      ? [
          {
            label: m.want_count_set(),
            icon: <StackPlusIcon />,
            run: (from: HTMLElement | null) => setCount(selected, from),
          },
        ]
      : []),
    ...(setVersion && (none || selected.some(canBeReprint))
      ? [
          {
            label: m.want_version_set(),
            icon: <ArrowsClockwiseIcon />,
            run: (from: HTMLElement | null) => setVersion(selected, from),
          },
        ]
      : []),
    ...(priceAction ? [priceAction] : []),
    ...(setNote ? [setAction(m.note_set(), <NoteIcon />, setNote)] : []),
    ...(takes.group ? [setAction(m.list_set_make(), <StackIcon />, bulkActions.make)] : []),
    ...(takes.edit ? [setAction(m.list_set_edit(), <PencilSimpleIcon />, bulkActions.edit)] : []),
    ...(takes.ungroup
      ? [setAction(m.list_set_ungroup(), <LinkBreakIcon />, bulkActions.ungroup)]
      : []),
    {
      label: m.trade_composer_all_add_to_list(),
      icon: <PlusIcon />,
      run: () => {
        const leads = selectedTiles.map(([lead]) => lead);
        openAddToList(isWant ? firstPerSlug(leads) : leads);
      },
    },
  ];
  // opened by Set price, the phone bar leads with it: behind Change it is out of sight
  const lead = initialTicked ? priceAction : null;
  const removeLabel = none
    ? m.trade_composer_all_remove_none()
    : m.trade_composer_all_remove({ count: formatCount(count) });

  const tickedSets = new Map(
    splitSets(selected, () => true).sets.flatMap(({ id, members }) => {
      const set = { id, name: setNameOf(members) };
      return members.map(({ entryId }) => [String(entryId), set] as const);
    }),
  );
  const tray = {
    ticked: new Map(selected.map((entry) => [String(entry.entryId), entry])),
    onUntick: (key: string) =>
      setTicked((prev) => {
        const next = new Set(prev);
        next.delete(Number(key));
        return next;
      }),
    onClear: () => setTicked(new Set()),
    stacked: isWant,
    sets: tickedSets,
    action: (
      <Button variant="ghost" size="xs" disabled={shown.length === 0} onClick={() => toggle(shown)}>
        {filtered
          ? allTicked
            ? m.trade_composer_all_untick_shown()
            : m.trade_composer_all_tick_shown()
          : allTicked
            ? m.trade_composer_all_untick_all()
            : m.trade_composer_all_tick_all()}
      </Button>
    ),
  };

  return (
    <>
      <div className="flex min-h-0 flex-1 flex-col gap-3 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3 pe-8">
          <div className="flex min-w-0 flex-col gap-1">
            <SheetTitle ref={title} tabIndex={-1} className="font-display text-lg outline-none">
              {m.trade_composer_all_title({ list: name })}
            </SheetTitle>
            {entriesQuery.data ? (
              <SheetDescription className="text-pretty max-md:sr-only">
                {m.trade_composer_all_desc({ count: formatCount(entries.length) })}
              </SheetDescription>
            ) : null}
          </div>
          <Button size="sm" variant="outline" className="shrink-0" onClick={onAdd}>
            <PlusIcon />
            {m.trade_composer_all_add()}
          </Button>
        </div>
        <p aria-live="polite" className="sr-only">
          {m.trade_composer_all_ticked_live({ count: formatCount(count) })}
        </p>
        <PickerFilterBar filters={filters} onChange={setFilters} />
        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-3 md:grid-cols-[minmax(0,1fr)_16rem] md:grid-rows-1 md:gap-4">
          <div className="flex min-h-0 flex-col" data-entry-grid="">
            {entriesQuery.isError ? (
              <LoadError
                bordered={false}
                error={entriesQuery.error}
                onRetry={() => void entriesQuery.refetch()}
              />
            ) : entriesQuery.isPending ? (
              <CardGridSkeleton />
            ) : shown.length === 0 ? (
              <EmptyState
                icon={CardsThreeIcon}
                bordered={false}
                title={
                  entries.length === 0
                    ? m.trade_composer_all_empty()
                    : m.trade_composer_add_no_match()
                }
              />
            ) : (
              <VirtualCardGrid
                above={
                  sets.length > 0 ? (
                    <ul role="presentation" className={cn(SET_TOGGLES, "pb-3")}>
                      {sets.map(({ id, members }) => (
                        <SetTick
                          key={id}
                          members={members}
                          terms={listTerms}
                          ticked={tickedAll(members)}
                          onToggle={toggle}
                        />
                      ))}
                    </ul>
                  ) : null
                }
                sections={[{ title: null, items: rows }]}
                getKey={([lead]) => String(lead.entryId)}
                renderItem={(tile) => (
                  <EntryTile
                    tile={tile}
                    ticked={ticked.has(tile[0].entryId)}
                    onToggle={() => toggle([tile[0]])}
                    side={ratio}
                    follows={follows}
                    currency={currency}
                    isWant={isWant}
                    noted={stored !== undefined && takesNote(stored.listType)}
                  />
                )}
              />
            )}
          </div>
          <aside className="flex min-h-0 flex-col gap-3 border-s ps-4 max-md:hidden">
            <TickedTray {...tray} scrollClassName="flex-1" listClassName="grid-cols-3" />
            <div className="flex flex-col gap-2">
              {actions.map((action) => (
                <Button
                  key={action.label}
                  variant="outline"
                  disabled={none}
                  onClick={(event) => action.run(event.currentTarget)}
                >
                  {action.icon}
                  {action.label}
                </Button>
              ))}
              <Button
                variant="destructive-outline"
                disabled={none}
                onClick={(event) => remove(selected, event.currentTarget)}
              >
                <TrashIcon />
                {removeLabel}
              </Button>
            </div>
          </aside>
          <div className="flex min-w-0 items-center gap-2 border-t pt-3 md:hidden">
            <Popover>
              <PopoverTrigger
                render={
                  <Button
                    variant="outline"
                    className={cn("shrink-0 tabular-nums", !lead && "min-w-26")}
                  />
                }
              >
                <CardsThreeIcon aria-hidden />
                <span className="sr-only">{m.trade_composer_add_ticked()}</span>
                <span>{formatCount(count)}</span>
                <CaretUpIcon aria-hidden className="size-3.5 opacity-60" />
              </PopoverTrigger>
              <PopoverPopup side="top" align="start" className="w-80 max-w-full">
                <div className="flex flex-col gap-3">
                  <TickedTray {...tray} scrollClassName="max-h-64" listClassName="grid-cols-4" />
                </div>
              </PopoverPopup>
            </Popover>
            {lead ? (
              <Button
                variant="outline"
                className="min-w-0 flex-1"
                disabled={none}
                onClick={(event) => lead.run(event.currentTarget)}
              >
                <span className="truncate">{lead.label}</span>
              </Button>
            ) : null}
            <Menu>
              <MenuTrigger
                ref={change}
                disabled={none}
                aria-label={lead ? m.trade_composer_all_change() : undefined}
                render={
                  <Button
                    variant="outline"
                    size={lead ? "icon" : "default"}
                    className={lead ? undefined : "min-w-0 flex-1"}
                  />
                }
              >
                <DotsThreeIcon weight="bold" />
                {lead ? null : <span className="truncate">{m.trade_composer_all_change()}</span>}
              </MenuTrigger>
              <MenuPopup side="top" align="end" className="min-w-44">
                {actions
                  .filter((action) => action !== lead)
                  .map((action) => (
                    <MenuItem key={action.label} onClick={() => action.run(change.current)}>
                      {action.icon}
                      {action.label}
                    </MenuItem>
                  ))}
              </MenuPopup>
            </Menu>
            <Button
              variant="destructive-outline"
              size={lead ? "icon" : "default"}
              className={lead ? undefined : "min-w-0 flex-1"}
              disabled={none}
              aria-label={removeLabel}
              onClick={(event) => remove(selected, event.currentTarget)}
            >
              <TrashIcon />
              {lead ? null : <span className="truncate">{m.trade_composer_all_remove_none()}</span>}
            </Button>
          </div>
        </div>
      </div>
      {dialogs}
    </>
  );
}

const SetTick = memo(function SetTick({
  members,
  terms,
  ticked,
  onToggle,
}: {
  members: readonly ListObjekt[];
  terms: SetListTerms;
  ticked: boolean;
  onToggle: (members: readonly ListObjekt[]) => void;
}) {
  const { name, label, objekts } = entrySetView(members, terms);
  return (
    <li role="presentation" className={SET_ITEM}>
      <SetToggle
        name={name}
        label={label}
        objekts={objekts.flatMap(({ objekt }) => objekt ?? [])}
        pressed={ticked}
        onToggle={() => onToggle(members)}
      />
    </li>
  );
});

function EntryTile({
  tile,
  ticked,
  onToggle,
  side,
  follows,
  currency,
  isWant,
  noted,
}: {
  isWant: boolean;
  noted: boolean;
  tile: Tile<ListObjekt>;
  ticked: boolean;
  onToggle: () => void;
  side: RatioSide | null;
  follows: FollowedRatio;
  currency: string | null;
}) {
  const [entry] = tile;
  const own = side && highestOwn(tile, follows);
  const version = isWant ? entry.version : undefined;
  const price = currency === null ? null : askText(entriesAsk([entry]), currency, false);
  const note = noted ? joinedNotes(tile) : null;
  return (
    <TickTile
      objekt={entry}
      qty={tile.length > 1 ? tile.length : undefined}
      version={version}
      label={tileName(
        version ? versionName(collectionName(entry.slug, entry), version) : copyName(entry),
        tile,
      )}
      ticked={ticked}
      onToggle={onToggle}
      showLabel
      title={own && side ? ratioName(own, side, { owner: true }) : undefined}
      overlay={
        own && side ? (
          <RatioChip ratio={own} side={side} owner className={RATIO_ON_CARD} />
        ) : undefined
      }
      caption={
        price !== null ? (
          <PriceCaption price={price.text} priceMuted={price.muted} note={entry.note} />
        ) : note ? (
          <div className="flex justify-center">
            <ObjektNote note={note} />
          </div>
        ) : undefined
      }
    />
  );
}
