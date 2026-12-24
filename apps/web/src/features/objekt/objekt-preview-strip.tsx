import type { ObjektPreview } from "@repo/api/schemas/objekts";

import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

export const previewCardClass =
  "group/card bg-card hover:border-foreground/20 relative flex flex-col overflow-hidden rounded-lg border transition-colors";

export const previewCardLinkClass =
  "focus-visible:after:ring-ring outline-none after:absolute after:inset-0 after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-inset";

export function ObjektPreviewCount({
  preview,
}: {
  preview: Pick<ObjektPreview, "count"> | null | undefined;
}) {
  if (preview === null) return null;
  if (preview === undefined) return <Skeleton className="h-3 w-13" />;
  return (
    <span>
      {preview.count === 0
        ? m.objekt_count_none()
        : preview.count === 1
          ? m.objekt_count_single()
          : m.objekt_count_multiple({ count: formatCount(preview.count) })}
    </span>
  );
}
