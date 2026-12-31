import { useState } from "react";

import { FOCUS_RING } from "@/lib/a11y";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

/** What the post's owner wrote on it: one line, the rest behind More. Plain text, never a link. */
export function PostSays({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  const measure = (node: HTMLParagraphElement) => {
    // open, nothing is cut: what was measured closed keeps the button there
    if (open) return undefined;
    const check = () => setCut(node.scrollWidth > node.clientWidth);
    const observer = new ResizeObserver(check);
    observer.observe(node);
    // a Korean or Japanese font can arrive late and widen the line without resizing its box
    document.fonts.addEventListener("loadingdone", check);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", check);
    };
  };

  return (
    <div
      className={cn(
        "border-border text-muted-foreground flex border-s-2 ps-2.5 text-xs",
        open ? "flex-col" : "items-center gap-2",
      )}
    >
      <p
        ref={measure}
        dir="auto"
        className={cn("min-w-0", open ? "py-1 wrap-anywhere whitespace-pre-wrap" : "truncate")}
      >
        {text}
      </p>
      {open || cut || text.includes("\n") ? (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={cn(
            FOCUS_RING,
            "hover:text-foreground shrink-0 cursor-pointer self-start rounded-sm py-1 underline underline-offset-2",
          )}
        >
          {open ? m.common_actions_less() : m.common_actions_more()}
        </button>
      ) : null}
    </div>
  );
}
