import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useSettings } from "@/stores/settings";

const captionLine = "text-xxs mx-auto h-lh leading-tight @[9rem]:text-xs";

export function PhotocardSkeleton({
  priced = false,
  className,
}: {
  priced?: boolean;
  className?: string;
}) {
  const hideLabel = useSettings((s) => s.hideLabel);
  return (
    <div className={cn("@container flex min-w-0 flex-col gap-1.5", className)}>
      <Skeleton className="aspect-photocard rounded-photocard w-full" />
      {hideLabel ? null : <Skeleton className={cn(captionLine, "w-3/4")} />}
      {priced ? <Skeleton className={cn(captionLine, "w-1/3")} /> : null}
    </div>
  );
}
