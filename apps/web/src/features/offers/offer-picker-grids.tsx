import type { ListType } from "@repo/api/schemas/list";
import type { CandidateItem, PartnerList } from "@repo/api/schemas/offer";
import { type PickerTag, pickerTagKey } from "@repo/api/schemas/trade";
import { useInfiniteQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { PickerFilterBar } from "@/features/filters/picker-filter-bar";
import { NO_PICKER_FILTERS } from "@/features/filters/picker-filters";
import { focusPickerSwitch, PickerSwitch } from "@/features/filters/picker-switch";
import { PickerViewControls } from "@/features/filters/picker-view-controls";
import { SingleSelect } from "@/features/filters/single-select";
import { listOption } from "@/features/list/list-option";
import { useUserLists, useUserProfiles } from "@/features/user/hooks";
import { useLoadAllPages } from "@/hooks/use-load-all-pages";
import { m } from "@/paraglide/messages";

import { giveLocked, type GiveMatch, matchOn } from "./builder/post-choice";
import { CandidateGrid } from "./candidate-grid";
import { candidateMatcher } from "./candidate-match";
import type { PickerRules } from "./offer-picker";
import { pagedGridProps } from "./paged-grid-props";
import type { Collections } from "./pick";
import { emptyReason, pickerSections, type PickerView, viewActiveCount } from "./picker-view";
import {
  myCandidatesOptions,
  type OfferAddress,
  type PickerFilters,
  theirPickerOptions,
} from "./queries";
import { PickerSetTiles } from "./set-tile";
import { visibleSets } from "./set-view";
import { turnOffHide, usePickerView } from "./use-picker-view";

type GridProps = { to: OfferAddress };

type Filters = PickerFilters & { search: string };

const NO_FILTERS: Filters = { ...NO_PICKER_FILTERS, matchOnly: false };

function narrowedEmpty(
  filters: Filters,
  view: PickerView,
  onFilters: (filters: Filters) => void,
  match: { title: string; off: string },
  matchLocked = false,
  onExtrasOff?: () => void,
) {
  const { reason, turnOff } = emptyReason(filters, view, matchLocked);
  if (reason === "plain") return null;
  if (reason === "extras") {
    return {
      title: m.offer_picker_none_extra(),
      hint: m.offer_picker_none_extra_hint(),
      action: onExtrasOff ? (
        <Button
          variant="outline"
          size="sm"
          onClick={(event) => {
            focusPickerSwitch(event.currentTarget, m.offer_picker_only_extras());
            onExtrasOff();
          }}
        >
          {m.offer_picker_match_off()}
        </Button>
      ) : undefined,
    };
  }
  if (reason === "filtered") return { title: m.offer_picker_filtered() };
  const title = reason === "hide" ? m.offer_picker_none_transferable() : match.title;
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
        {reason === "hide" ? m.offer_picker_match_off() : match.off}
      </Button>
    ) : undefined,
  };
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

const tagFor = (tags: Record<string, PickerTag>, item: CandidateItem) =>
  tags[item.collectionSlug] ?? tags[pickerTagKey(item.collectionSlug, item.objektId)];

type Pages = {
  items: CandidateItem[];
  suggested: CandidateItem[];
  collections: Collections;
  tags?: Record<string, PickerTag>;
  byRule?: string[];
};

function PickerGrid({
  query,
  filters,
  onFilters,
  source,
  sourceActive = false,
  matchLabel,
  matchLocked = false,
  matchDefault = false,
  defaultSortLabel,
  view,
  viewSwitch,
  suggestedTitle,
  allTitle,
  empty,
  above,
}: {
  query: Parameters<typeof pagedGridProps>[0] & { data?: { pages: Pages[] } };
  filters: Filters;
  onFilters: (filters: Filters) => void;
  source?: ReactNode;
  sourceActive?: boolean;
  matchLabel?: string;
  matchLocked?: boolean;
  matchDefault?: boolean;
  defaultSortLabel: string;
  view: PickerView;
  viewSwitch?: ReactNode;
  suggestedTitle?: string;
  allTitle?: string;
  empty: { title: string; hint?: string };
  above?: ReactNode;
}) {
  useLoadAllPages(filters.search.trim().length > 0, query);
  const pages = query.data?.pages ?? [];
  const collections: Collections = Object.assign({}, ...pages.map((page) => page.collections));
  const match = candidateMatcher(filters.search, collections);
  const allSuggested = pages[0]?.suggested ?? [];
  const items = pages.flatMap((page) => page.items);
  const byRule = pages[0]?.byRule && new Set(pages.flatMap((page) => page.byRule ?? []));
  const tags: Record<string, PickerTag> = Object.assign({}, ...pages.map((page) => page.tags));

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <PickerFilterBar
        filters={filters}
        onChange={onFilters}
        source={source}
        extraActive={
          (filters.matchOnly === matchDefault ? 0 : 1) +
          (sourceActive ? 1 : 0) +
          viewActiveCount(view)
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
        <PickerViewControls defaultSortLabel={defaultSortLabel} />
        {viewSwitch}
      </PickerFilterBar>
      <CandidateGrid
        // a switched read can come from the cache, and starts at the top like a fresh one
        key={String(view.onlyExtras)}
        {...pagedGridProps(query, items.length + allSuggested.length)}
        sections={pickerSections({
          items,
          suggested: allSuggested,
          byRule,
          titles: {
            suggested: suggestedTitle,
            all: allTitle,
            byName: m.offer_picker_by_name(),
            byRule: m.offer_picker_by_rule(),
          },
          match,
        })}
        collections={collections}
        empty={empty}
        above={above}
        tagOf={filters.matchOnly ? (item) => tagFor(tags, item) : undefined}
      />
    </div>
  );
}

export function MineGrid({ to, name, give }: GridProps & { name: string; give: GiveMatch }) {
  const hasSwitch = give.keep !== "none";
  const [chosen, setFilters] = useState({ ...NO_FILTERS, matchOnly: hasSwitch });
  const locked = giveLocked(give);
  const filters = { ...chosen, matchOnly: matchOn(give, chosen.matchOnly) };
  const hasProfile = useUserProfiles().length > 0;
  const [onlyExtras, setOnlyExtras] = useState(false);
  const view = usePickerView(onlyExtras);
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
      matchDefault={hasSwitch}
      defaultSortLabel={m.offer_picker_sort_newest()}
      view={view}
      viewSwitch={
        hasProfile ? (
          <PickerSwitch
            checked={onlyExtras}
            onChange={setOnlyExtras}
            label={m.offer_picker_only_extras()}
          />
        ) : null
      }
      suggestedTitle={m.offer_picker_suggested()}
      allTitle={m.offer_picker_all_mine()}
      empty={
        narrowedEmpty(
          filters,
          view,
          setFilters,
          {
            title:
              give.keep === "post"
                ? m.offer_picker_mine_none_wanted_post({ post: give.post })
                : m.offer_picker_mine_none_wanted({ name }),
            off: m.offer_picker_mine_show_all(),
          },
          locked,
          () => setOnlyExtras(false),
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
  const narrowedTitle = narrowedEmpty(filters, view, onFilters, {
    title: m.offer_picker_theirs_none_wanted({ name }),
    off: m.offer_picker_match_off(),
  });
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
  post?: PickerRules["post"];
}) {
  const [filters, setFilters] = useState(NO_FILTERS);
  const [picked, setList] = useListChoice(lists, startList);
  const fromList = post?.slug ?? picked;
  const view = usePickerView();
  const query = useInfiniteQuery(theirPickerOptions(to, filters, view, fromList));
  const listed = query.data?.pages[0]?.listed ?? true;
  const sets = post?.sets ? visibleSets(post.sets.all, filters, post.sets.collections) : [];

  return (
    <PickerGrid
      query={query}
      filters={filters}
      onFilters={setFilters}
      sourceActive={post === undefined && fromList !== undefined}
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
      view={view}
      empty={theirsEmpty(name, listed, filters, view, setFilters, fromList)}
      above={
        post?.sets && sets.length > 0 ? (
          <PickerSetTiles
            sets={sets}
            collections={post.sets.collections}
            prices={post.prices}
            wantedFirst={filters.matchOnly}
          />
        ) : null
      }
    />
  );
}
