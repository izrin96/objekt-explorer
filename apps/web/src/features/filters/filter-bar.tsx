import {
  ArrowsDownUpIcon,
  ColumnsIcon,
  SortAscendingIcon,
  SortDescendingIcon,
} from "@phosphor-icons/react";
import type { ValidCustomSort, ValidGroupBy } from "@repo/cosmo/types/common";
import { validGroupBy } from "@repo/cosmo/types/common";
import { type ReactNode, useMemo } from "react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectItem,
  SelectPopup,
  SelectPrimitive,
  SelectValue,
} from "@/components/ui/select";
import { cn, validColumns } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { useColumns, useColumnStore } from "@/stores/columns";

import { ActiveChips } from "./active-chips";
import { ExtraFacetControls, FacetControls } from "./facet-controls";
import { type ExtraFacet, FACET_KEYS, type FacetKey, facetValues, NO_EXTRAS } from "./facet-keys";
import { useDeclaredFacets, useFacetParity } from "./facet-parity";
import type { Facets, MemberGroup } from "./facets";
import { FilterSearchField } from "./filter-search";
import { FilterSheet } from "./filter-sheet";
import { GROUP_BY_LABEL, SORT_OPTION_LABEL } from "./labels";
import { LONG_TAIL, longTailCount, type LongTailField } from "./long-tail";
import { LongTailFields, LongTailToolbar } from "./long-tail-fields";
import { ResetButton } from "./reset-button";
import { canReset } from "./search-schema";
import {
  currentSortOption,
  parseSortOptionValue,
  type SortOptionValue,
  sortMenu,
  sortOptionValue,
} from "./sort-options";
import { toolbarTrigger } from "./toolbar-trigger";
import { useActiveChips } from "./use-active-chips";
import {
  useCanonicalFilters,
  useFilters,
  useResetFilters,
  useSetFacet,
  useSetFilters,
} from "./use-filters";

const HOME_SORTS: readonly ValidCustomSort[] = ["date", "season", "collectionNo", "member", "rare"];

const NO_GROUP = "none";

function ColumnsSelect() {
  const columns = useColumns();
  const setColumns = useColumnStore((s) => s.setColumns);

  return (
    <Select value={columns} onValueChange={(value: number | null) => value && setColumns(value)}>
      <SelectPrimitive.Trigger aria-label={m.filter_column()} className={toolbarTrigger}>
        <ColumnsIcon />
        <SelectValue />
      </SelectPrimitive.Trigger>
      <SelectPopup alignItemWithTrigger={false} align="end" className="min-w-20">
        {validColumns.map((count) => (
          <SelectItem key={count} value={count} className="tabular-nums">
            {count}
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  );
}

function SortSelect({ sorts }: { sorts: readonly ValidCustomSort[] }) {
  const sort = useFilters((f) => f.sort);
  const sortDir = useFilters((f) => f.sort_dir);
  const setFilters = useSetFilters();

  const current = currentSortOption(sorts, sort, sortDir);

  return (
    <Select
      value={sortOptionValue(current)}
      onValueChange={(value: SortOptionValue | null) => {
        if (!value) return;
        const next = parseSortOptionValue(value);
        setFilters({
          sort: next.sort,
          sort_dir: next.dir,
          ...(next.sort === "duplicate"
            ? { grouped: true }
            : next.sort === "serial"
              ? { grouped: undefined }
              : {}),
        });
      }}
    >
      <SelectPrimitive.Trigger aria-label={m.filter_sort_by_label()} className={toolbarTrigger}>
        <ArrowsDownUpIcon />
        <SelectValue>
          {(value: SortOptionValue) => {
            const option = parseSortOptionValue(value);
            return SORT_OPTION_LABEL[option.sort][option.dir]();
          }}
        </SelectValue>
      </SelectPrimitive.Trigger>
      <SelectPopup alignItemWithTrigger={false} align="end">
        {sortMenu(sorts, current).map((option) => (
          <SelectItem key={sortOptionValue(option)} value={sortOptionValue(option)}>
            {SORT_OPTION_LABEL[option.sort][option.dir]()}
          </SelectItem>
        ))}
      </SelectPopup>
    </Select>
  );
}

function GroupBySelect({ className, stacked = false }: { className?: string; stacked?: boolean }) {
  const groupBy = useFilters((f) => f.group_by);
  const groupDir = useFilters((f) => f.group_dir);
  const setFilters = useSetFilters();

  const ascending = groupDir === "asc";

  return (
    <div className={cn("flex items-center gap-1.5", stacked && "w-full", className)}>
      <Select
        value={groupBy ?? NO_GROUP}
        onValueChange={(value: string | null) =>
          setFilters({
            group_by: value === null || value === NO_GROUP ? undefined : (value as ValidGroupBy),
            group_dir: value === "member" || value === "class" ? "asc" : undefined,
          })
        }
      >
        <SelectPrimitive.Trigger
          aria-label={m.filter_group_by_label()}
          data-active={groupBy !== undefined || undefined}
          className={cn(toolbarTrigger, stacked && "min-w-0 flex-1 justify-between")}
        >
          <span>
            {m.filter_group_by_label()}
            {groupBy !== undefined && (
              <span className="text-muted-foreground"> · {GROUP_BY_LABEL[groupBy]()}</span>
            )}
          </span>
        </SelectPrimitive.Trigger>
        <SelectPopup alignItemWithTrigger={false} align="end" className="min-w-44">
          <SelectItem value={NO_GROUP}>{m.common_form_none()}</SelectItem>
          {validGroupBy.map((option) => (
            <SelectItem key={option} value={option}>
              {GROUP_BY_LABEL[option]()}
            </SelectItem>
          ))}
        </SelectPopup>
      </Select>
      {groupBy !== undefined && (
        <Button
          variant="outline"
          size="icon-sm"
          aria-label={ascending ? m.filter_asc() : m.filter_desc()}
          onClick={() => setFilters({ group_dir: ascending ? undefined : "asc" })}
        >
          {ascending ? <SortDescendingIcon /> : <SortAscendingIcon />}
        </Button>
      )}
    </div>
  );
}

function StackedToolbarFields({ showGroupBy = false }: { showGroupBy?: boolean }) {
  if (!showGroupBy) return null;

  return (
    <div className="flex flex-col gap-4 md:hidden">
      <div className="my-1 border-t" />
      <GroupBySelect stacked />
    </div>
  );
}

type FilterBarProps = {
  facets: Facets;
  groups?: readonly MemberGroup[];
  sorts?: readonly ValidCustomSort[];
  longTail?: readonly LongTailField[];
  facetKeys?: readonly FacetKey[];
  extras?: readonly ExtraFacet[];
  extrasFirst?: boolean;
  extra?: ReactNode;
  actions?: ReactNode;
  onReset?: () => void;
  resetDisabled?: boolean;
  showSearch?: boolean;
  showSort?: boolean;
  showColumns?: boolean;
  alwaysGrouped?: boolean;
};

export function FilterBar({
  facets,
  groups,
  sorts = HOME_SORTS,
  longTail = LONG_TAIL.home,
  facetKeys = FACET_KEYS,
  extras = NO_EXTRAS,
  extrasFirst = false,
  extra,
  actions,
  onReset,
  resetDisabled,
  showSearch = true,
  showSort = true,
  showColumns = true,
  alwaysGrouped = false,
}: FilterBarProps) {
  const filters = useCanonicalFilters();
  const setFilters = useSetFilters();
  const sharedReset = useResetFilters();
  const reset = onReset ?? sharedReset;
  const chips = useActiveChips({
    listed: extras.some((item) => item.key === "listed"),
    grouped: !alwaysGrouped,
  });
  const longTailActive = longTailCount(filters, longTail);
  const nothingToReset =
    resetDisabled ?? !canReset(alwaysGrouped ? { ...filters, grouped: undefined } : filters);

  const values = facetValues(filters);
  const setFacet = useSetFacet();

  const declaredKeys = useMemo(
    () => [...facetKeys, ...extras.map((item) => item.key)],
    [facetKeys, extras],
  );
  useDeclaredFacets("inline", declaredKeys);
  useFacetParity();

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {showSearch && <FilterSearchField />}

        <QuickFilters>
          <FilterSheet
            facetKeys={facetKeys}
            facets={facets}
            groups={groups}
            values={values}
            onChange={setFacet}
            extras={extras}
            extraCount={longTailActive}
            onReset={reset}
            resetDisabled={nothingToReset}
          >
            {longTail.length > 0 && <div className="my-1 border-t md:hidden" />}
            <LongTailFields fields={longTail} />
            <StackedToolbarFields showGroupBy={showSort} />
          </FilterSheet>

          {extrasFirst && <ExtraFacetControls surface="inline" extras={extras} />}

          <FacetControls
            facetKeys={facetKeys}
            surface="inline"
            facets={facets}
            groups={groups}
            values={values}
            onChange={setFacet}
          />

          {!extrasFirst && <ExtraFacetControls surface="inline" extras={extras} />}

          <LongTailToolbar fields={longTail} className="max-md:hidden" />

          {extra}

          <ResetButton onReset={reset} disabled={nothingToReset} />

          {actions}
        </QuickFilters>

        <div className="flex items-center gap-1.5 md:ml-auto">
          {showSort && (
            <>
              <SortSelect sorts={sorts} />
              <GroupBySelect className="max-md:hidden" />
            </>
          )}
          {showColumns && <ColumnsSelect />}
        </div>
      </div>

      <ActiveChips chips={chips} onRemove={(chip) => setFilters(chip.remove)} />
    </>
  );
}

export function QuickFilters({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2 max-md:w-full md:contents">{children}</div>
  );
}
