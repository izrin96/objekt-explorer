import { PendingStatus } from "@/components/router/pending";
import { Skeleton } from "@/components/ui/skeleton";

/** Stand-in rows for a list of row cards, announced as loading. */
export function RowsSkeleton() {
  return (
    <div className="flex flex-col gap-1.5">
      <PendingStatus />
      {Array.from({ length: 3 }, (_, i) => (
        <Skeleton key={i} className="h-16 rounded-lg" />
      ))}
    </div>
  );
}
