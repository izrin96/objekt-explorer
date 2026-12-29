import type { ObjektVersion } from "@repo/lib/reprint";

import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

const CHIP =
  "border-input bg-background text-foreground text-xxs inline-grid h-4 shrink-0 place-items-center rounded-[.25rem] border px-0.75 font-sans leading-none font-semibold";

/** RS, as Cosmo writes it in every language. */
export function ReprintChip({
  decorative = false,
  className,
}: {
  decorative?: boolean;
  className?: string;
}) {
  return (
    <span aria-hidden={decorative || undefined} className={cn(CHIP, className)}>
      <span aria-hidden>RS</span>
      {decorative ? null : <span className="sr-only">{m.objekt_reprint()}</span>}
    </span>
  );
}

export function VersionChip({
  version,
  decorative = false,
  className,
}: {
  version: ObjektVersion | null | undefined;
  decorative?: boolean;
  className?: string;
}) {
  if (version === "reprint") return <ReprintChip decorative={decorative} className={className} />;
  if (version !== "original") return null;
  return (
    <span
      aria-hidden={decorative || undefined}
      // the word has to fit the 40 px thumbnail of a strip and the 32 px one of a chat card
      className={cn(
        CHIP,
        "@max-[3rem]:px-0.5 @max-[3rem]:text-[0.5rem] @max-[2.25rem]:px-0 @max-[2.25rem]:text-[0.4375rem]",
        className,
      )}
    >
      {m.objekt_original()}
    </span>
  );
}
