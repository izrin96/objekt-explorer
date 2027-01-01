import { Link, useLocation, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

import { Tabs, TabsList, TabsTab } from "@/components/ui/tabs";
import { m } from "@/paraglide/messages";

import { useProfileAuthed } from "./use-profile";

type Item = {
  label: () => string;
  to:
    | "/@{$nickname}"
    | "/@{$nickname}/trades"
    | "/@{$nickname}/progress"
    | "/@{$nickname}/list"
    | "/@{$nickname}/grids";
  ownerOnly?: boolean;
};

const ITEMS: Item[] = [
  { label: m.profile_tabs_collection, to: "/@{$nickname}" },
  { label: m.profile_tabs_trade_history, to: "/@{$nickname}/trades" },
  { label: m.profile_tabs_progress, to: "/@{$nickname}/progress" },
  { label: m.profile_tabs_grids, to: "/@{$nickname}/grids", ownerOnly: true },
  { label: m.profile_tabs_lists, to: "/@{$nickname}/list" },
];

const END_FADE = 32;
const ROW_PADDING = 20;

/**
 * Click navigation is the Link's; `onValueChange` only handles keyboard
 * activation, which moves selection without firing the Link's click.
 */
export function ProfileTabs({ nickname }: { nickname: string }) {
  const router = useRouter();
  const navigate = useNavigate();
  const pathname = useLocation({ select: (state) => state.pathname });
  const owner = useProfileAuthed();
  const row = useRef<HTMLDivElement>(null);

  // not `scrollIntoView`, which moves the page too. `owner` adds a tab once the session is in
  useEffect(() => {
    const scroller = row.current;
    const tab = scroller?.querySelector("[data-active]");
    if (!scroller || !tab) return;
    const view = scroller.getBoundingClientRect();
    const { left, right } = tab.getBoundingClientRect();
    const over = Math.max(0, right - (view.right - END_FADE));
    const under = Math.min(0, left - (view.left + ROW_PADDING));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scroller.scrollBy({ left: under || over, behavior: reduced ? "instant" : "smooth" });
  }, [pathname, owner]);

  return (
    <Tabs
      ref={row}
      value={pathname}
      onValueChange={(value, details) => {
        if (typeof value !== "string" || value === pathname) return;
        if (details.event?.type === "click") return;
        void navigate({ to: value });
      }}
      data-overflow-ok
      className="-mx-5 [scrollbar-width:none] gap-0 overflow-x-auto px-5 max-md:mask-r-from-[calc(100%-2rem)]"
    >
      <TabsList
        variant="underline"
        aria-label={m.profile_tabs_aria_label()}
        /* `w-max min-w-full`, not `w-full`: `w-full` clamps the underline rule
           to the scroller's width while the tabs spill past it */
        className="text-muted-foreground w-max min-w-full justify-start gap-0.5 border-b py-0 *:data-[slot=tabs-tab]:hover:bg-transparent"
      >
        {ITEMS.filter((item) => owner || !item.ownerOnly).map((item) => (
          <TabsTab
            key={item.to}
            /* the built location, not the template with the name pasted in: a
               nickname outside ASCII reaches `pathname` percent-encoded */
            value={router.buildLocation({ to: item.to, params: { nickname } }).pathname}
            nativeButton={false}
            className="hover:text-foreground data-active:text-foreground h-9 grow-0 rounded-none px-3"
            render={
              <Link to={item.to} params={{ nickname }} preload="intent" resetScroll={false} />
            }
          >
            {item.label()}
          </TabsTab>
        ))}
      </TabsList>
    </Tabs>
  );
}
