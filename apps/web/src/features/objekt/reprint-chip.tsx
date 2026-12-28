import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

/** RS, as Cosmo writes it in every language. */
export function ReprintChip({
  decorative = false,
  className,
}: {
  decorative?: boolean;
  className?: string;
}) {
  return (
    <span
      aria-hidden={decorative || undefined}
      className={cn(
        "border-input bg-background text-foreground text-xxs inline-grid h-4 shrink-0 place-items-center rounded-[.25rem] border px-0.75 font-sans leading-none font-semibold",
        className,
      )}
    >
      <span aria-hidden>RS</span>
      {decorative ? null : <span className="sr-only">{m.objekt_reprint()}</span>}
    </span>
  );
}
