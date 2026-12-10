import { useHydrated } from "@tanstack/react-router";

import { formatTimestamp } from "@/lib/time";

export function When({ iso, className }: { iso: string; className?: string }) {
  const hydrated = useHydrated();
  return (
    <time dateTime={iso} className={className}>
      {hydrated ? formatTimestamp(new Date(iso)) : null}
    </time>
  );
}
