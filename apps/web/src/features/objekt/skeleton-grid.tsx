import type { GridObjekt } from "@repo/lib/types/objekt";

import { GRID_COLUMNS, GRID_COLUMNS_MOBILE, GRID_COLUMNS_TABLET } from "@/lib/utils";
import { useColumnsOrViewport } from "@/stores/columns";

import { ObjektCard } from "./objekt-card";
import { ObjektGrid } from "./objekt-grid";
import { PhotocardSkeleton } from "./photocard-skeleton";

const ROWS = 3;

const beyondRows = (index: number) =>
  index >= GRID_COLUMNS_TABLET * ROWS
    ? "max-lg:hidden"
    : index >= GRID_COLUMNS_MOBILE * ROWS
      ? "max-md:hidden"
      : undefined;

export function SkeletonGrid({ columns, lead = [] }: { columns?: number; lead?: GridObjekt[] }) {
  const responsive = useColumnsOrViewport();
  const count = columns ?? responsive;
  const viewport = count === "viewport";

  return (
    <ObjektGrid columns={count}>
      {Array.from({ length: (viewport ? GRID_COLUMNS : count) * ROWS }).map((_, index) => {
        const className = viewport ? beyondRows(index) : undefined;
        const objekt = lead[index];
        return objekt ? (
          <ObjektCard
            key={objekt.id}
            objekt={objekt}
            priority={index < GRID_COLUMNS_MOBILE}
            fetchPriority={index < GRID_COLUMNS_MOBILE ? "high" : undefined}
            className={className}
          />
        ) : (
          <PhotocardSkeleton key={index} className={className} />
        );
      })}
    </ObjektGrid>
  );
}
