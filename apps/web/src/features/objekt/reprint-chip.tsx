import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

/** RS, as Cosmo writes it in every language. `named` is for a chip whose card or row already says it. */
export function ReprintChip({ named = false, className }: { named?: boolean; className?: string }) {
  return (
    <span
      aria-hidden={named || undefined}
      className={cn(
        "border-input bg-background text-foreground text-xxs inline-grid h-4 shrink-0 place-items-center rounded-[.25rem] border px-0.75 font-sans leading-none font-semibold",
        className,
      )}
    >
      <span aria-hidden>RS</span>
      {named ? null : <span className="sr-only">{m.objekt_reprint()}</span>}
    </span>
  );
}
