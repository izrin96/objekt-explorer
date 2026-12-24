import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const PILLS = [
  "w-21 md:hidden",
  "w-19",
  "w-21",
  "w-20",
  "w-18",
  "w-32 max-md:hidden",
  "w-17 max-md:hidden",
  "w-19 max-md:hidden",
  "w-18 max-md:hidden",
];

const RESET = "w-27";
const NO_EXTRA_CONTROLS: readonly string[] = [];

export function FilterBarSkeleton({
  extraControlWidths = NO_EXTRA_CONTROLS,
  search = true,
  sort = true,
  columns = true,
}: {
  extraControlWidths?: readonly string[];
  search?: boolean;
  sort?: boolean;
  columns?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {search ? <Skeleton className="h-8 w-full rounded-lg sm:h-7 md:w-55" /> : null}
      <div className="flex flex-wrap items-center gap-2 max-md:w-full md:contents">
        {[...PILLS, ...extraControlWidths, RESET].map((width, index) => (
          <Skeleton key={index} className={cn("h-8 rounded-lg sm:h-7", width)} />
        ))}
      </div>
      {sort || columns ? (
        <div className="flex items-center gap-1.5 md:ml-auto">
          {sort ? (
            <>
              <Skeleton className="h-8 w-34 rounded-lg sm:h-7" />
              <Skeleton className="h-7 w-20 rounded-lg max-md:hidden" />
            </>
          ) : null}
          {columns ? <Skeleton className="h-8 w-14 rounded-lg sm:h-7" /> : null}
        </div>
      ) : null}
    </div>
  );
}
