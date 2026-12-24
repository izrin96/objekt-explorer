import { m } from "@/paraglide/messages";

type Counts = { owned: string; collections: string; pins: string; locks: string };

const UNKNOWN: Counts = { owned: "—", collections: "—", pins: "—", locks: "—" };

export function ProfileStats({ counts = UNKNOWN }: { counts?: Counts }) {
  const cells: { value: string; unit?: string; label: string }[] = [
    { value: counts.owned, label: m.profile_stats_owned() },
    {
      value: counts.collections,
      unit: m.profile_stats_unique(),
      label: m.profile_stats_collections(),
    },
    { value: counts.pins, label: m.profile_stats_pinned() },
    { value: counts.locks, label: m.profile_stats_locked() },
  ];

  return (
    <dl className="bg-border grid grid-cols-2 gap-px overflow-hidden rounded-lg border md:grid-cols-4">
      {cells.map((cell) => (
        <div key={cell.label} className="bg-card px-3.5 py-3">
          <dd className="text-xl font-semibold tracking-tight">
            {cell.value}
            {cell.unit !== undefined && (
              <small className="text-muted-foreground ml-1 text-xs font-medium">{cell.unit}</small>
            )}
          </dd>
          <dt className="text-muted-foreground mt-0.5 text-xs">{cell.label}</dt>
        </div>
      ))}
    </dl>
  );
}
