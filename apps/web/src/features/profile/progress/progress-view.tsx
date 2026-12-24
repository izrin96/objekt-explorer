import { ChartBarIcon } from "@phosphor-icons/react";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useMemo, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { EmptyState } from "@/components/shared/empty-state";
import { WidgetBoundary } from "@/components/shared/widget-boundary";
import { Skeleton } from "@/components/ui/skeleton";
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
import { useProfileColumns, useProfile } from "../use-profile";
import { isSpinAddress, useProfileCatalogue } from "../use-profile-objekts";
import { ClassCard, TallyValue } from "./class-card";
import { MemberProgressChart } from "./member-progress-chart";
import { ProgressChartSkeleton, ProgressSummarySkeleton } from "./progress-skeleton";
import { ProgressSummary } from "./progress-summary";
import { useProgressStats } from "./use-progress-stats";

export function ProgressView() {
  const { owned, catalogue, filters, isPending } = useProfileCatalogue();
  const profile = useProfile();
  const { data: user } = useCurrentUser();
  const showActions = Boolean(user) && filters.at === undefined;
  const columns = useProfileColumns();
  const setFilters = useSetFilters();
  const reset = useResetFilters();
  const [open, setOpen] = useState<readonly string[]>([]);
  const [active, setActive] = useState<ValidObjekt | null>(null);

  const transferable = filters.transferable === true;
  const extras = useMemo<ExtraFacet[]>(
    () => [{ key: "transferable", active: transferable, quick: true, Control: TransferableToggle }],
    [transferable],
  );

  const { ownedBySlug, rows, sections, totals, measured, best, closest } = useProgressStats(
    catalogue,
    owned,
    filters.member,
  );

  const activeOwned = useMemo(
    () => (active === null ? [] : (ownedBySlug.get(active.slug) ?? []).filter(isObjektOwned)),
    [active, ownedBySlug],
  );

  const allMembers = (filters.member?.length ?? 0) === 0 && (filters.artist?.length ?? 0) === 0;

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
        allMembers ? (
          <ProgressChartSkeleton />
        ) : (
          <Skeleton className="h-64 w-full rounded-lg" />
        )
      ) : allMembers ? (
        measured.length > 0 ? (
          <WidgetBoundary>
            <MemberProgressChart
              rows={rows.toSorted((a, b) => b.pct - a.pct || b.total - a.total)}
              onSelect={(member) => setFilters({ member: [member] })}
            />
          </WidgetBoundary>
        ) : (
          <EmptyState
            icon={ChartBarIcon}
            title={m.progress_empty_title()}
            hint={m.progress_empty_hint()}
            action={<EmptyStateReset onReset={reset} />}
          />
        )
      ) : (
        <div className="flex flex-col gap-8">
          <p className="font-mono text-sm font-semibold">
            <TallyValue row={totals} />
          </p>

          {sections.map((section) => (
            <section key={section.key} className="flex flex-col gap-4">
              <h2 className="font-display flex items-center gap-2 text-base font-semibold">
                <span
                  className="ring-foreground/15 size-2.5 flex-none rounded-[3px] ring-1"
                  style={{ background: section.color }}
                />
                {section.key}
              </h2>

              <div className="flex flex-col gap-4">
                {section.classes.map((group) => {
                  const key = `${section.key}|${group.class}`;
                  return (
                    <ClassCard
                      key={key}
                      group={group}
                      section={section}
                      columns={columns}
                      open={open.includes(key)}
                      onToggle={() =>
                        setOpen((prev) =>
                          prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
                        )
                      }
                      onOpen={setActive}
                      ownedBySlug={ownedBySlug}
                      showActions={showActions}
                    />
                  );
                })}
              </div>
            </section>
          ))}

          {sections.length === 0 && (
            <EmptyState
              icon={ChartBarIcon}
              title={m.progress_empty_title()}
              hint={m.progress_empty_hint()}
              action={<EmptyStateReset onReset={() => setFilters({ member: undefined })} />}
            />
          )}
        </div>
      )}

      <ObjektDrawer
        objekt={active}
        onClose={() => setActive(null)}
        owned={isSpinAddress(profile.address) ? undefined : activeOwned}
      />
    </AddToListProvider>
  );
}
