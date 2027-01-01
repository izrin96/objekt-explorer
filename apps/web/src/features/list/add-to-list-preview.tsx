import { FadeScrollArea } from "@/components/shared/fade-scroll-area";
import { Toggle } from "@/components/ui/toggle";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { reprintName } from "@/features/objekt/reprint";
import { ReprintChip } from "@/features/objekt/reprint-chip";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { isUntransferableCopy, type previewRows } from "./add-to-list-source";

const PREVIEW_ROWS = 12;

export function PreviewSection({
  rows,
  unpicked,
  onToggle,
  copyCount,
  counts,
  hint,
}: {
  rows: ReturnType<typeof previewRows>;
  unpicked: ReadonlySet<string>;
  onToggle: (tokenId: string) => void;
  copyCount: { picked: number; total: number } | null;
  counts?: ReadonlyMap<string, number>;
  hint: string | null;
}) {
  const shown = rows.slice(0, PREVIEW_ROWS);
  const hidden = rows.length - shown.length;

  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium">{m.list_add_preview_label()}</span>
        {copyCount && (
          <span className="text-muted-foreground text-xs">
            {m.list_add_copies_count({
              picked: formatCount(copyCount.picked),
              total: formatCount(copyCount.total),
            })}
          </span>
        )}
      </div>
      <FadeScrollArea className="max-h-64 rounded-lg border">
        <ul className="flex min-w-0 flex-col gap-2 p-2">
          {shown.map(({ objekt, copies }) => (
            <li key={objekt.slug} className="flex min-w-0 items-start gap-2.5">
              <div className="@container w-9 shrink-0">
                <ObjektCard
                  objekt={objekt}
                  image="thumbnail"
                  hideLabel
                  hideSerial
                  reprint={false}
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col gap-1 pt-0.5">
                <span className="truncate text-xs">
                  {objekt.collectionId}
                  {(counts?.get(objekt.slug) ?? 0) > 1 ? ` ×${counts!.get(objekt.slug)}` : null}
                </span>
                {copies.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {copies.map((copy) => {
                      const refused = isUntransferableCopy(copy);
                      return (
                        <Toggle
                          key={copy.tokenId}
                          size="sm"
                          variant="outline"
                          pressed={!refused && !unpicked.has(copy.tokenId)}
                          disabled={refused}
                          aria-label={
                            refused
                              ? `${reprintName(`#${copy.serial}`, copy.reprint)}, ${m.offer_flag_not_transferable()}`
                              : undefined
                          }
                          title={refused ? m.offer_flag_not_transferable() : undefined}
                          onPressedChange={() => onToggle(copy.tokenId)}
                          className="not-data-pressed:text-muted-foreground font-mono text-xs not-data-pressed:line-through"
                        >
                          #{copy.serial}
                          {copy.reprint ? <ReprintChip /> : null}
                        </Toggle>
                      );
                    })}
                  </div>
                )}
              </div>
            </li>
          ))}
          {hidden > 0 && (
            <li className="text-muted-foreground text-xs">
              {m.list_add_more_rows({ count: formatCount(hidden) })}
            </li>
          )}
        </ul>
      </FadeScrollArea>
      {hint && <span className="text-muted-foreground text-xs text-pretty">{hint}</span>}
    </div>
  );
}
