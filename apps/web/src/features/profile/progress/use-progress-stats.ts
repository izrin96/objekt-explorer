import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { useMemo } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { useMemberColor } from "@/features/filters/member-colors";
import { useFilterData } from "@/features/filters/use-filter-data";

import { catalogueTotals, memberProgress, rankableMembers, shapeProgress } from "./shape-progress";
import { useChartMembers } from "./use-chart-members";

export function useProgressStats(
  catalogue: ValidObjekt[],
  owned: GridObjekt[],
  memberFilter: string[] | undefined,
) {
  const { compareMember } = useCosmoArtist();
  const { compareSeason, compareClass } = useFilterData();
  const memberColor = useMemberColor();

  const ownedSlugs = useMemo(() => new Set(owned.map((objekt) => objekt.slug)), [owned]);
  const ownedBySlug = useMemo(() => Map.groupBy(owned, (objekt) => objekt.slug), [owned]);

  const members = useChartMembers();
  const rankedMembers = useMemo(() => {
    const ranked = rankableMembers(members, memberFilter);
    const picked = memberFilter?.map((name) => name.toLowerCase());
    return picked?.length
      ? ranked.filter((member) => picked.includes(member.name.toLowerCase()))
      : ranked;
  }, [members, memberFilter]);
  const rows = useMemo(
    () => memberProgress(catalogue, ownedSlugs, rankedMembers),
    [catalogue, ownedSlugs, rankedMembers],
  );
  const sections = useMemo(
    () =>
      shapeProgress(catalogue, ownedSlugs, memberFilter, {
        compareMember,
        compareSeason,
        compareClass,
        memberColor,
      }),
    [catalogue, ownedSlugs, memberFilter, compareMember, compareSeason, compareClass, memberColor],
  );

  const totals = catalogueTotals(catalogue, ownedSlugs);
  const measured = rows.filter((row) => row.total > 0);
  const best = measured.toSorted((a, b) => b.pct - a.pct || b.total - a.total)[0];
  const closest = measured
    .filter((row) => row.owned > 0 && row.owned < row.total)
    .toSorted((a, b) => b.pct - a.pct || a.total - a.owned - (b.total - b.owned))
    .slice(0, 3);

  return { ownedBySlug, rows, sections, totals, measured, best, closest };
}
