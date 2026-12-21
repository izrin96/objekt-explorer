import type { ListType } from "@repo/api/schemas/list";
import type { CandidateItem, PartnerList } from "@repo/api/schemas/offer";
import type { PickerTag } from "@repo/api/schemas/trade";
import { useInfiniteQuery } from "@tanstack/react-query";
import { type ReactNode, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PickerFilterBar } from "@/features/filters/picker-filter-bar";
import { NO_PICKER_FILTERS } from "@/features/filters/picker-filters";
import { SingleSelect } from "@/features/filters/single-select";
import { listOption } from "@/features/list/list-option";
import { useUserLists } from "@/features/user/hooks";
import { useLoadAllPages } from "@/hooks/use-load-all-pages";
import { m } from "@/paraglide/messages";
import { useSettings } from "@/stores/settings";

import { giveLocked, type GiveMatch, matchOn } from "./builder/post-choice";
import { CandidateGrid } from "./candidate-grid";
import { candidateMatcher } from "./candidate-match";
import { pagedGridProps } from "./paged-grid-props";
import type { Collections } from "./pick";
import { emptyReason, type PickerView, viewActiveCount } from "./picker-view";
import {
  myCandidatesOptions,
  type OfferAddress,
  type PickerFilters,
  theirPickerOptions,
} from "./queries";

type GridProps = { to: OfferAddress };

type Filters = PickerFilters & { search: string };

const NO_FILTERS: Filters = { ...NO_PICKER_FILTERS, matchOnly: false };

function usePickerView(): PickerView {
  const sort = useSettings((s) => s.offerPickerSort);
  const hideUntransferable = useSettings((s) => s.offerPickerHideUntransferable);
  return { sort, hideUntransferable };
}

const turnOffHide = () => useSettings.getState().set({ offerPickerHideUntransferable: false });

function narrowedEmpty(
  filters: Filters,
  view: PickerView,
  onFilters: (filters: Filters) => void,
  matchTitle: string,
  matchLocked = false,
) {
  const { reason, turnOff } = emptyReason(filters, view, matchLocked);
  if (reason === "plain") return null;
  if (reason === "filtered") return { title: m.offer_picker_filtered() };
  const title = reason === "hide" ? m.offer_picker_none_transferable() : matchTitle;
  return {
    title,
    action: turnOff ? (
      <Button
        variant="outline"
        size="sm"
        onClick={
          reason === "hide" ? turnOffHide : () => onFilters({ ...filters, matchOnly: false })
        }
      >
        {m.offer_picker_match_off()}
      </Button>
    ) : undefined,
  };
}

function PickerSwitch({
  checked,
  onChange,
  label,
  locked = false,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  locked?: boolean;
}) {
  const id = useId();
  return (
    <span className="flex items-center gap-2">
      <Switch id={id} checked={checked} disabled={locked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="text-sm">
        {label}
      </Label>
    </span>
  );
}

const ALL = "all";

type ListChoice = { slug: string; name: string; type: ListType };

function useListChoice(lists: readonly ListChoice[], start = ALL) {
  const [picked, setList] = useState(start);
  const fromList = lists.some((list) => list.slug === picked) ? picked : undefined;
  return [fromList, setList] as const;
}

function PickerListSelect({
  lists,
  allLabel,
  value,
  onChange,
}: {
  lists: readonly ListChoice[];
  allLabel: string;
  value: string | undefined;
  onChange: (value: string) => void;
}) {
  return (
    <SingleSelect
      label={m.offer_picker_list()}
      options={[{ value: ALL, label: allLabel }, ...lists.map(listOption)]}
      value={value ?? ALL}
      defaultValue={ALL}
      onChange={onChange}
    />
  );
}

type Pages = {
  items: CandidateItem[];
  suggested: CandidateItem[];
  collections: Collections;
  tags?: Record<string, PickerTag>;
};

function PickerGrid({
  query,
  filters,
  onFilters,
  source,
  sourceActive = false,
  matchLabel,
  matchLocked = false,
  defaultSortLabel,
  suggestedTitle,
  allTitle,
  empty,
}: {
  query: Parameters<typeof pagedGridProps>[0] & { data?: { pages: Pages[] } };
  filters: Filters;
  onFilters: (filters: Filters) => void;
  source?: ReactNode;
  sourceActive?: boolean;
  matchLabel?: string;
  matchLocked?: boolean;
  defaultSortLabel: string;
  suggestedTitle?: string;
  allTitle?: string;
  empty: { title: string; hint?: string };
}) {
  const sort = useSettings((s) => s.offerPickerSort);
  const hideUntransferable = useSettings((s) => s.offerPickerHideUntransferable);
  const set = useSettings((s) => s.set);
  useLoadAllPages(filters.search.trim().length > 0, query);
  const pages = query.data?.pages ?? [];
  const collections: Collections = Object.assign({}, ...pages.map((page) => page.collections));
  const match = candidateMatcher(filters.search, collections);
  const allSuggested = pages[0]?.suggested ?? [];
  const suggested = match ? allSuggested.filter(match) : allSuggested;
  const items = pages.flatMap((page) => page.items);
  const tags: Record<string, PickerTag> = Object.assign({}, ...pages.map((page) => page.tags));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <PickerFilterBar
        filters={filters}
        onChange={onFilters}
        source={source}
        extraActive={
          (filters.matchOnly ? 1 : 0) +
          (sourceActive ? 1 : 0) +
          viewActiveCount({ sort, hideUntransferable })
        }
      >
        {matchLabel ? (
          <PickerSwitch
            checked={filters.matchOnly}
            onChange={(matchOnly) => onFilters({ ...filters, matchOnly })}
            label={matchLabel}
            locked={matchLocked}
          />
        ) : null}
        <SingleSelect
          label={m.filter_sort_by_label()}
          options={[
            { value: "default", label: defaultSortLabel },
            { value: "collectionNo", label: m.filter_sort_by_collection_no_label() },
          ]}
          value={sort}
          defaultValue="default"
          showValue
          onChange={(offerPickerSort) => set({ offerPickerSort })}
        />
        <PickerSwitch
          checked={hideUntransferable}
          onChange={(offerPickerHideUntransferable) => set({ offerPickerHideUntransferable })}
          label={m.offer_picker_hide_untransferable()}
        />
      </PickerFilterBar>
      <CandidateGrid
        {...pagedGridProps(query, items.length + allSuggested.length)}
        sections={[
          { title: suggestedTitle ?? null, items: suggested },
          {
            title: suggested.length > 0 ? (allTitle ?? null) : null,
            items: match ? items.filter(match) : items,
          },
        ]}
        collections={collections}
        empty={empty}
        tagOf={filters.matchOnly ? (item) => tags[item.collectionSlug] : undefined}
      />
    </div>
  );
}

export function MineGrid({ to, name, give }: GridProps & { name: string; give: GiveMatch }) {
  const hasSwitch = give.keep !== "none";
  const [chosen, setFilters] = useState({ ...NO_FILTERS, matchOnly: hasSwitch });
  const locked = giveLocked(give);
  const filters = { ...chosen, matchOnly: matchOn(give, chosen.matchOnly) };
  const view = usePickerView();
  const lists = useUserLists().flatMap((list) =>
    list.listType === "want" ? [] : [{ slug: list.slug, name: list.name, type: list.listType }],
  );
  const [fromList, setList] = useListChoice(lists);
  const query = useInfiniteQuery(myCandidatesOptions(to, filters, view, fromList, give));

  return (
    <PickerGrid
      query={query}
      filters={filters}
      onFilters={setFilters}
      sourceActive={fromList !== undefined}
      source={
        lists.length > 0 ? (
          <PickerListSelect
            lists={lists}
            allLabel={m.offer_picker_list_all()}
            value={fromList}
            onChange={setList}
          />
        ) : null
      }
      matchLabel={hasSwitch ? m.offer_picker_only_they_want() : undefined}
      matchLocked={locked}
      defaultSortLabel={m.offer_picker_sort_newest()}
      suggestedTitle={m.offer_picker_suggested()}
      allTitle={m.offer_picker_all_mine()}
      empty={
        narrowedEmpty(
          filters,
          view,
          setFilters,
          give.keep === "post"
            ? m.offer_picker_mine_none_wanted_post({ post: give.post })
            : m.offer_picker_mine_none_wanted({ name }),
          locked,
        ) ??
        (fromList ? { title: m.offer_picker_list_empty() } : { title: m.offer_picker_mine_empty() })
      }
    />
  );
}

function theirsEmpty(
  name: string,
  listed: boolean,
  filters: Filters,
  view: PickerView,
  onFilters: (filters: Filters) => void,
  fromList: string | undefined,
) {
  if (!listed) {
    return {
      title: m.offer_picker_theirs_none_listed({ name }),
      hint: m.offer_picker_theirs_none_listed_hint(),
    };
  }
  const narrowedTitle = narrowedEmpty(
    filters,
    view,
    onFilters,
    m.offer_picker_theirs_none_wanted({ name }),
  );
  if (narrowedTitle) return narrowedTitle;
  if (fromList) return { title: m.offer_picker_theirs_list_empty() };
  return {
    title: m.offer_picker_theirs_none_held({ name }),
    hint: m.offer_picker_theirs_none_held_hint(),
  };
}

export function TheirsGrid({
  to,
  name,
  lists,
  startList,
  post,
}: GridProps & {
  name: string;
  lists: PartnerList[];
  startList?: string;
  post?: string;
}) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [picked, setList] = useListChoice(lists, startList);
  const fromList = post ?? picked;
  const view = usePickerView();
  const query = useInfiniteQuery(theirPickerOptions(to, filters, view, fromList));
  const listed = query.data?.pages[0]?.listed ?? true;

  return (
    <PickerGrid
      query={query}
      filters={filters}
      onFilters={setFilters}
      sourceActive={fromList !== undefined}
      source={
        lists.length > 0 && post === undefined ? (
          <PickerListSelect
            lists={lists}
            allLabel={m.offer_picker_list_all_theirs()}
            value={fromList}
            onChange={setList}
          />
        ) : null
      }
      matchLabel={m.offer_picker_only_i_want()}
      defaultSortLabel={m.offer_picker_sort_list()}
      empty={theirsEmpty(name, listed, filters, view, setFilters, fromList)}
    />
  );
}
