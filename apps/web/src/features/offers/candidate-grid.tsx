import { ArrowClockwiseIcon, CardsThreeIcon, WarningIcon } from "@phosphor-icons/react";
import type { CandidateItem } from "@repo/api/schemas/offer";
import type { PickerTag } from "@repo/api/schemas/trade";
import { type ReactNode, use } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { FadeScrollArea } from "@/components/shared/fade-scroll-area";
import { Button } from "@/components/ui/button";
import { ScrollAreaPrimitive } from "@/components/ui/scroll-area";
import { CardGridSkeleton } from "@/features/objekt/card-grid";
import { PanelCardGrid, VirtualCardGrid } from "@/features/objekt/virtual-card-grid";
import { m } from "@/paraglide/messages";

import { CandidateTile } from "./candidate-tile";
import { groupItems } from "./copy-groups";
import type { Collections } from "./pick";
import { type PickerSelection, PickerSelectionContext } from "./picker-selection";

/** A short phone has no room for the icon and the padding above a picker's empty title. */
export const PICKER_EMPTY_CLASS = "max-sm:pt-2 max-sm:[&_[data-slot=empty-media]]:hidden";

function usePickerSelection(): PickerSelection {
  const selection = use(PickerSelectionContext);
  if (!selection) throw new Error("CandidateGrid must be used within PickerSelectionContext");
  return selection;
}

type GridProps = {
  sections: { title: string | null; items: CandidateItem[] }[];
  collections: Collections;
  pending: boolean;
  error: { retry: () => void; text: string | null } | null;
  empty: { title: string; hint?: string; action?: ReactNode };
  more?: { has: boolean; loading: boolean; failed: boolean; load: () => void };
  tagOf?: (item: CandidateItem) => PickerTag | undefined;
};

export function CandidateGrid({ above, ...grid }: GridProps & { above?: ReactNode }) {
  if (!above) return <CandidateTiles {...grid} Grid={VirtualCardGrid} />;
  const bare = !grid.pending && !grid.error && isEmpty(grid);
  return (
    <FadeScrollArea wrapContent={false} className="flex-1">
      <ScrollAreaPrimitive.Content style={{ minWidth: 0 }}>{above}</ScrollAreaPrimitive.Content>
      {bare ? null : <CandidateTiles {...grid} Grid={PanelCardGrid} />}
    </FadeScrollArea>
  );
}

const isEmpty = ({ sections, more }: Pick<GridProps, "sections" | "more">) =>
  sections.every((section) => section.items.length === 0) && !more?.has;

function CandidateTiles({
  Grid,
  sections,
  collections,
  pending,
  error,
  empty,
  more,
  tagOf,
}: GridProps & { Grid: typeof PanelCardGrid }) {
  const { selection, roomFor, lists, sale, fullId, onToggle, onCount, onOpen } =
    usePickerSelection();
  if (pending) {
    return <CardGridSkeleton />;
  }
  if (error) {
    if (error.text) {
      return (
        <p role="alert" className="text-sm text-pretty">
          {error.text}
        </p>
      );
    }
    return (
      <EmptyState
        icon={WarningIcon}
        bordered={false}
        title={m.common_error_loading_data()}
        action={
          <Button variant="outline" size="sm" onClick={error.retry}>
            <ArrowClockwiseIcon />
            {m.common_error_retry()}
          </Button>
        }
      />
    );
  }
  if (isEmpty({ sections, more })) {
    return (
      // an open filter fold leaves a short phone less room than the hint and its button need
      <FadeScrollArea className="flex-1">
        <EmptyState
          icon={CardsThreeIcon}
          bordered={false}
          title={empty.title}
          hint={empty.hint}
          action={empty.action}
          className={PICKER_EMPTY_CLASS}
        />
      </FadeScrollArea>
    );
  }

  return (
    <Grid
      sections={sections.map((section, index) => ({
        ...section,
        items: groupItems(section.items, lists, sale?.askOf).map((group) => ({
          group,
          key: `${index}:${group.slug}`,
        })),
      }))}
      getKey={(entry) => entry.key}
      more={more}
      renderItem={({ group, key }) => (
        <CandidateTile
          group={group}
          groupKey={key}
          collection={collections[group.slug]}
          selection={selection}
          room={roomFor(group.any ? [group.any, ...group.shown] : group.shown)}
          fullId={fullId}
          onToggle={(item) => onToggle(item, collections)}
          onCount={(item, next) => onCount(item, next, collections)}
          onOpen={(opener) => onOpen(group, collections, opener, key)}
          tag={tagOf?.(group.shown[0] ?? group.any!)}
          saleCurrency={sale?.currency}
        />
      )}
    />
  );
}
