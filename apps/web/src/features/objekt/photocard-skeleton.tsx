import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function PhotocardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("@container", className)}>
      <Skeleton className="aspect-photocard rounded-photocard w-full" />
    </div>
  );
}
