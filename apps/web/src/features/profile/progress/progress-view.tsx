import { ChartBarIcon } from "@phosphor-icons/react";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useMemo, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { EmptyState } from "@/components/shared/empty-state";
import type { ExtraFacet } from "@/features/filters/facet-keys";
import { TransferableToggle } from "@/features/filters/filter-toggle";
import { LONG_TAIL } from "@/features/filters/long-tail";
import { EmptyStateReset } from "@/features/filters/reset-button";
import { useResetFilters, useSetFilters } from "@/features/filters/use-filters";
import { AddToListProvider } from "@/features/list/add-to-list-dialog";
import { ObjektDrawer } from "@/features/objekt/drawer";
import { isObjektOwned } from "@/features/objekt/objekt-utils";
import { useCurrentUser } from "@/features/user/hooks";
import { m } from "@/paraglide/messages";

import { CheckpointPopover } from "../checkpoint-popover";
import { ProfileToolbar } from "../profile-toolbar";
import { useProfile, useProfileColumns } from "../use-profile";
import { isSpinAddress, useProfileCatalogue } from "../use-profile-objekts";
import { MemberList } from "./member-list";
import { OpenMember } from "./open-member";
import { type CellKey, openView } from "./open-view";
import { ProgressChartSkeleton, ProgressSummarySkeleton } from "./progress-skeleton";
import { ProgressSummary } from "./progress-summary";
import { useProgressOpen, useSetProgressOpen } from "./search-schema";
import { memberRows, rankableMembers } from "./shape-progress";
import { useChartMembers } from "./use-chart-members";
import { useOpenRow } from "./use-open-row";
import { useProgressStats } from "./use-progress-stats";

export function ProgressView() {
  const { owned, catalogue, filters, isPending } = useProfileCatalogue();
  const profile = useProfile();
  const setFilters = useSetFilters();
  const reset = useResetFilters();
  const search = useProgressOpen();
  const setOpen = useSetProgressOpen();
  const members = useChartMembers();
  const { data: user } = useCurrentUser();
  const columns = useProfileColumns();
  const [active, setActive] = useState<ValidObjekt | null>(null);
  // not on the address, but it lives through a change of cell or member
  const [missingOnly, setMissingOnly] = useState(false);

  const ownedBySlug = useMemo(() => Map.groupBy(owned, (objekt) => objekt.slug), [owned]);
  const activeOwned = useMemo(
    () => (active === null ? [] : (ownedBySlug.get(active.slug) ?? []).filter(isObjektOwned)),
    [active, ownedBySlug],
  );

  const transferable = filters.transferable === true;
  const extras = useMemo<ExtraFacet[]>(
    () => [{ key: "transferable", active: transferable, quick: true, Control: TransferableToggle }],
    [transferable],
  );

  const { totals, best, closest } = useProgressStats(catalogue, owned, filters.member);

  const rows = useMemo(() => {
    const picked = new Set(filters.member?.map((name) => name.toLowerCase()));
    const ranked = rankableMembers(members, filters.member);
    return memberRows(
      catalogue,
      owned,
      picked.size > 0 ? ranked.filter(({ name }) => picked.has(name.toLowerCase())) : ranked,
    );
  }, [catalogue, owned, members, filters.member]);
  const view = openView(search, rows, filters.member);
  const openRow = useOpenRow({
    member: view.member,
    linked: view.member !== undefined && search.open?.toLowerCase() === view.member.toLowerCase(),
    shown: !isPending && rows.length > 0,
  });
  const openCell = (cell: CellKey | undefined) =>
    setOpen({ open: view.member, cell: cell && `${cell.season}-${cell.class}` });
  const cards = {
    ownedBySlug,
    columns,
    showActions: Boolean(user) && filters.at === undefined,
    onOpen: setActive,
    missingOnly,
    onMissingOnly: setMissingOnly,
  };

  return (
    <AddToListProvider address={profile.address}>
      {isPending ? (
        <>
          <PendingStatus />
          <ProgressSummarySkeleton />
        </>
      ) : (
        <ProgressSummary
          totals={totals}
          best={best}
          closest={closest}
          onPickMember={(member) => setFilters({ member: [member] })}
        />
      )}

      <ProfileToolbar
        longTail={LONG_TAIL.progress}
        extras={extras}
        showSearch={false}
        showSort={false}
        hideEtcClasses
        extra={isSpinAddress(profile.address) ? undefined : <CheckpointPopover />}
      />

      {isPending ? (
        <ProgressChartSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ChartBarIcon}
          title={m.progress_empty_title()}
          hint={m.progress_empty_hint()}
          action={<EmptyStateReset onReset={reset} />}
        />
      ) : (
        <MemberList
          rows={rows}
          openMember={view.member}
          locked={view.locked}
          openRowRef={openRow.ref}
          onToggle={(member, row) => {
            openRow.keepInPlace(row);
            setOpen({ open: member === view.member ? undefined : member, cell: undefined });
          }}
          renderOpen={(row, id) => (
            <OpenMember
              id={id}
              member={row.member}
              catalogue={catalogue}
              owned={owned}
              openCell={view.cell}
              onCell={openCell}
              cards={cards}
            />
          )}
        />
      )}

      <ObjektDrawer
        objekt={active}
        onClose={() => setActive(null)}
        owned={isSpinAddress(profile.address) ? undefined : activeOwned}
      />
    </AddToListProvider>
  );
}
