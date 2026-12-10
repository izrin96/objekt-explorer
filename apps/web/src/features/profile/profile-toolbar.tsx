import type { ValidCustomSort } from "@repo/cosmo/types/common";
import { type ComponentProps, useMemo } from "react";

import { ETC_CLASSES, useScopedFacets } from "@/features/filters/facets";
import { FilterBar } from "@/features/filters/filter-bar";
import type { LongTailField } from "@/features/filters/long-tail";

const PROFILE_SORTS: readonly ValidCustomSort[] = [
  "date",
  "season",
  "collectionNo",
  "member",
  "serial",
  "duplicate",
  "rare",
];

type ProfileToolbarProps = Omit<
  ComponentProps<typeof FilterBar>,
  "facets" | "groups" | "sorts" | "longTail"
> & {
  longTail: readonly LongTailField[];
  hideEtcClasses?: boolean;
};

export function ProfileToolbar({ hideEtcClasses = false, ...props }: ProfileToolbarProps) {
  const { facets, groups } = useScopedFacets();

  const scoped = useMemo(
    () =>
      hideEtcClasses
        ? { ...facets, classes: facets.classes.filter((name) => !ETC_CLASSES.includes(name)) }
        : facets,
    [facets, hideEtcClasses],
  );

  return <FilterBar facets={scoped} groups={groups} sorts={PROFILE_SORTS} {...props} />;
}
