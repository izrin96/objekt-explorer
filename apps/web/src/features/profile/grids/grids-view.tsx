import { LockSimpleIcon, SquaresFourIcon } from "@phosphor-icons/react";
import type { OwnedGridObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { RowsSkeleton } from "@/components/shared/rows-skeleton";
import { WidgetBoundary } from "@/components/shared/widget-boundary";
import { Button } from "@/components/ui/button";
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import type { FacetKey } from "@/features/filters/facet-keys";
import { LONG_TAIL } from "@/features/filters/long-tail";
import { PickerSwitch } from "@/features/filters/picker-switch";
import { useFilterData } from "@/features/filters/use-filter-data";
import { useCanonicalFilters } from "@/features/filters/use-filters";
import { AddToListProvider } from "@/features/list/add-to-list-dialog";
import { ObjektDrawer } from "@/features/objekt/drawer";
import { useCurrentUser } from "@/features/user/hooks";
import { m } from "@/paraglide/messages";

import { CollectionEmpty } from "../collection-states";
import { ProfileToolbar } from "../profile-toolbar";
import { locksOptions, openLegsOptions } from "../queries";
import { useProfile, useProfileAuthed } from "../use-profile";
import { useProfileHoldings } from "../use-profile-objekts";
import { GridList } from "./grid-list";
import { buildGrids, listGrids } from "./shape-grids";

const GRID_FACETS: readonly FacetKey[] = ["member", "season"];

export function GridsView() {
  const { address } = useProfile();
  if (!useProfileAuthed()) return <OwnerOnly />;

  return (
    <WidgetBoundary resetKey={address} className="flex-wrap">
      <OwnerGrids />
    </WidgetBoundary>
  );
}

function OwnerOnly() {
  const { data: user } = useCurrentUser();
  const { nickname } = useParams({ from: "/@{$nickname}/grids" });

  return (
    <EmptyState
      icon={LockSimpleIcon}
      title={m.grids_owner_only()}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          {!user && (
            <Button
              size="sm"
              render={<Link to="/login" search={{ redirect: `/@${nickname}/grids` }} />}
            >
              {m.nav_sign_in()}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            render={<Link to="/@{$nickname}" params={{ nickname }} />}
          >
            {m.profile_tabs_collection()}
          </Button>
        </div>
      }
    />
  );
}

function OwnerGrids() {
  const { address } = useProfile();
  const { copies, catalogue } = useProfileHoldings();
  // a count made without either could call a locked or promised copy spare
  const { data: locks } = useQuery({ ...locksOptions(address), throwOnError: true });
  const { data: legs } = useQuery({ ...openLegsOptions(address), throwOnError: true });
  const { compareMember } = useCosmoArtist();
  const { compareNewestSeason } = useFilterData();
  const { member, season, edition } = useCanonicalFilters();
  const [leaveRsOut, setLeaveRsOut] = useState(false);
  const [active, setActive] = useState<ValidObjekt | null>(null);

  const grids = useMemo(
    () => copies && catalogue && locks && legs && buildGrids(catalogue, copies, locks, legs),
    [catalogue, copies, locks, legs],
  );
  const list = useMemo(() => {
    if (!grids) return undefined;
    const members = member && new Set(member.map((name) => name.toLowerCase()));
    const picked = grids.filter(
      (grid) =>
        (!members || members.has(grid.member.toLowerCase())) &&
        (!season || season.includes(grid.season)) &&
        (!edition || (grid.edition !== null && edition.includes(grid.edition))),
    );
    return listGrids(picked, leaveRsOut, { compareNewestSeason, compareMember });
  }, [grids, member, season, edition, leaveRsOut, compareNewestSeason, compareMember]);
  const ownedBySlug = useMemo(
    () => Map.groupBy(copies ?? NO_COPIES, (copy) => copy.slug),
    [copies],
  );

  return (
    <AddToListProvider address={address}>
      <ProfileToolbar
        longTail={LONG_TAIL.progress}
        facetKeys={GRID_FACETS}
        showSearch={false}
        showSort={false}
        showColumns={false}
        extra={
          <PickerSwitch
            checked={leaveRsOut}
            onChange={setLeaveRsOut}
            label={m.grids_leave_rs_out()}
          />
        }
      />

      {!list ? (
        <RowsSkeleton />
      ) : (
        <GridList
          {...list}
          leaveRsOut={leaveRsOut}
          ownedBySlug={ownedBySlug}
          onOpen={setActive}
          empty={
            member || season || edition ? (
              <CollectionEmpty filtering />
            ) : (
              <EmptyState
                icon={SquaresFourIcon}
                title={m.grids_empty_title()}
                hint={m.grids_empty_hint()}
              />
            )
          }
        />
      )}

      <ObjektDrawer
        objekt={active}
        onClose={() => setActive(null)}
        owned={active === null ? [] : (ownedBySlug.get(active.slug) ?? [])}
      />
    </AddToListProvider>
  );
}

const NO_COPIES: OwnedGridObjekt[] = [];
