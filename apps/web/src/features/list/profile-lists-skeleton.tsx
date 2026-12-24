import { ListRowsSkeleton } from "./list-rows";

export function ProfileListsSkeleton({ status = true }: { status?: boolean }) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <ListRowsSkeleton status={status} />
      <div className="hidden xl:block">
        <ListRowsSkeleton status={false} />
      </div>
    </div>
  );
}
