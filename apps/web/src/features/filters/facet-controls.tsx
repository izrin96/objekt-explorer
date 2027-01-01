import { validOnlineTypes } from "@repo/cosmo/types/common";
import type { ComponentType } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import {
  type ExtraFacet,
  FACET_KEYS,
  type FacetKey,
  type FacetPatch,
  type FacetSurface,
  type FacetValues,
  QUICK_FACET_KEYS,
} from "./facet-keys";
import { type Facets, groupsOf, type MemberGroup } from "./facets";
import { FilterCollection } from "./filter-collection";
import { ONLINE_TYPE_LABEL } from "./labels";
import { MultiSelect } from "./multi-select";
import { SingleSelect } from "./single-select";

type FacetControlProps = {
  label: string;
  options: readonly string[];
  groups?: readonly MemberGroup[];
  getOptionLabel?: (option: string) => string;
  value: string[];
  onChange: (value: string[]) => void;
  className?: string;
};

const ALL = "all";

function SingleFacet({
  label,
  options,
  getOptionLabel,
  value,
  onChange,
  className,
}: FacetControlProps) {
  return (
    <SingleSelect
      label={label}
      options={[
        { value: ALL, label: m.filter_all() },
        ...options.map((option) => ({ value: option, label: getOptionLabel?.(option) ?? option })),
      ]}
      value={value.length === 1 ? value[0]! : ALL}
      defaultValue={ALL}
      onChange={(next) => onChange(next === ALL ? [] : [next])}
      className={className}
    />
  );
}

type FacetDef = {
  label: () => string;
  options: (facets: Facets) => readonly string[];
  grouped?: boolean;
  optionLabel?: (option: string, artistTitle: (id: string) => string) => string;
  Control: ComponentType<FacetControlProps>;
};

const FACETS: Record<FacetKey, FacetDef> = {
  artist: {
    label: m.filter_artist,
    options: (f) => f.artists,
    optionLabel: (id, artistTitle) => artistTitle(id),
    Control: MultiSelect,
  },
  member: {
    label: m.filter_member,
    options: (f) => f.members,
    grouped: true,
    Control: MultiSelect,
  },
  season: { label: m.filter_season, options: (f) => f.seasons, Control: MultiSelect },
  class: { label: m.filter_class, options: (f) => f.classes, Control: MultiSelect },
  collection: {
    label: m.filter_collection_no,
    options: (f) => f.collectionNos,
    Control: FilterCollection,
  },
  on_offline: {
    label: m.filter_type,
    options: () => validOnlineTypes,
    optionLabel: (option) => ONLINE_TYPE_LABEL[option as (typeof validOnlineTypes)[number]](),
    Control: SingleFacet,
  },
};

export function ExtraFacetControls({
  surface,
  extras,
}: {
  surface: FacetSurface;
  extras: readonly ExtraFacet[];
}) {
  return extras.map(({ key, quick, Control }) => (
    <Control
      key={key}
      className={cn(
        surface === "stacked" && "w-full justify-between",
        surface === "inline" && !quick && "max-md:hidden",
      )}
    />
  ));
}

type FacetControlsProps = {
  surface: FacetSurface;
  facets: Facets;
  groups?: readonly MemberGroup[];
  values: FacetValues;
  onChange: (patch: FacetPatch) => void;
  noSheet?: boolean;
  facetKeys?: readonly FacetKey[];
};

export function FacetControls({
  surface,
  facets,
  groups,
  values,
  onChange,
  noSheet = false,
  facetKeys = FACET_KEYS,
}: FacetControlsProps) {
  const { getArtist } = useCosmoArtist();
  const artistTitle = (id: string) => getArtist(id)?.title ?? id;
  const memberGroups = groups && groupsOf(groups, values.artist);
  const scoped = memberGroups
    ? { ...facets, members: memberGroups.flatMap((group) => group.members) }
    : facets;

  const change = (key: FacetKey, value: string[]) => {
    if (key !== "artist" || !groups) return onChange({ [key]: value });
    const kept = groupsOf(groups, value).flatMap((group) => group.members);
    onChange({ artist: value, member: values.member.filter((name) => kept.includes(name)) });
  };

  return facetKeys.map((key) => {
    const { label, options, grouped, optionLabel, Control } = FACETS[key];
    return (
      <Control
        key={key}
        label={label()}
        options={options(scoped)}
        groups={grouped ? memberGroups : undefined}
        getOptionLabel={optionLabel && ((option) => optionLabel(option, artistTitle))}
        value={values[key]}
        onChange={(value) => change(key, value)}
        className={cn(
          surface === "stacked" && "w-full justify-between",
          surface === "inline" && !noSheet && !QUICK_FACET_KEYS.includes(key) && "max-md:hidden",
        )}
      />
    );
  });
}
