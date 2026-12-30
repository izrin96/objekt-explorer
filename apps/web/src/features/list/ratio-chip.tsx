import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { type RatioReader, type RatioSide, ratioLabel, ratioName, ratioText } from "./ratio-text";

export const FOLLOWED_CHIP = "text-muted-foreground border-muted-foreground border-dashed";

/**
 * A trade ratio, worded for the reader. A native `title` is its tooltip, since the chip sits inside
 * cards that are links or buttons and can't hold a focusable trigger of its own; where a caller lays
 * it inert over a card, the caller carries that title instead.
 */
export function RatioChip({
  ratio,
  side,
  className,
  ...reader
}: RatioReader & {
  ratio: number;
  side: RatioSide;
  className?: string;
}) {
  return (
    <Badge
      variant="outline"
      size="sm"
      title={ratioName(ratio, side, reader)}
      className={cn(reader.owner && reader.inherited && FOLLOWED_CHIP, className)}
    >
      <span aria-hidden>{ratioText(ratio, side)}</span>
      <span className="sr-only">{ratioLabel(ratio, side, reader)}</span>
    </Badge>
  );
}
