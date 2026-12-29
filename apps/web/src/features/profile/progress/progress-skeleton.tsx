import { Skeleton } from "@/components/ui/skeleton";

const BARS = ["w-full", "w-11/12", "w-5/6", "w-4/5", "w-3/4", "w-2/3", "w-3/5", "w-1/2"];

export function ProgressChartSkeleton() {
  return (
    <div aria-hidden className="flex flex-col">
      {[...BARS, ...BARS].map((width, index) => (
        <div key={index} className="flex h-10 items-center gap-2">
          <Skeleton className="ms-auto h-3 w-14 shrink-0" />
          <div className="w-[calc(100%-90px)] shrink-0">
            <Skeleton className={`h-8 ${width}`} />
          </div>
        </div>
      ))}
    </div>
  );
}
