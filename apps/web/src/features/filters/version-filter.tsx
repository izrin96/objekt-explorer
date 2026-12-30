import type { ObjektVersion } from "@repo/lib/reprint";

import { ReprintChip } from "@/features/objekt/reprint-chip";
import { m } from "@/paraglide/messages";

import { SingleSelect } from "./single-select";
import { useFilters, useSetFilters } from "./use-filters";

const ALL = "all";

export function versionOptions() {
  return [
    { value: ALL, label: m.filter_all() },
    { value: "original", label: m.objekt_original() },
    { value: "reprint", label: <ReprintChip />, text: "RS", closedLabel: <ReprintChip /> },
  ] as const;
}

export function VersionFilter({ className }: { className?: string }) {
  const version = useFilters((f) => f.version);
  const setFilters = useSetFilters();

  return (
    <SingleSelect<ObjektVersion | typeof ALL>
      label={m.filter_version()}
      options={versionOptions()}
      value={version ?? ALL}
      defaultValue={ALL}
      onChange={(next) => setFilters({ version: next === ALL ? undefined : next })}
      className={className}
    />
  );
}
