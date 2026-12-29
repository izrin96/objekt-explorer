import { useElementScrollRestoration } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * Where the page sits around the open member's row: a pressed row stays put, a
 * shared link is brought to its row once, a return goes back where it was.
 * Attach `ref` to the open row.
 */
export function useOpenRow({
  member,
  linked,
  shown,
}: {
  member: string | undefined;
  /** The address names the open member. */
  linked: boolean;
  /** The list is on the screen. */
  shown: boolean;
}) {
  const entry = useElementScrollRestoration({ getElement: () => window });
  const [saved] = useState(() => entry?.scrollY);
  const rowRef = useRef<HTMLElement | null>(null);
  const ref = useCallback((row: HTMLElement | null) => {
    rowRef.current = row;
  }, []);
  const pressed = useRef<{ row: HTMLElement; top: number } | null>(null);
  const arrived = useRef(false);
  const scrolled = useRef(false);

  // by input, not by position: the router scrolls too, while the list loads
  useEffect(() => {
    if (shown) return;
    const listening = new AbortController();
    const mark = () => {
      scrolled.current = true;
    };
    for (const type of ["wheel", "touchmove", "keydown", "pointerdown"]) {
      window.addEventListener(type, mark, { passive: true, signal: listening.signal });
    }
    return () => listening.abort();
  }, [shown]);

  // not left to scroll anchoring: a table closing above can take 1,000 px with it,
  // and not every browser anchors
  useLayoutEffect(() => {
    const press = pressed.current;
    if (!press) return;
    pressed.current = null;
    window.scrollBy({
      top: press.row.getBoundingClientRect().top - press.top,
      behavior: "instant",
    });
  }, [member]);

  useLayoutEffect(() => {
    if (!shown || arrived.current) return;
    arrived.current = true;
    if (scrolled.current) return;
    if (saved !== undefined) {
      // a reload restores before the list is in, which cuts the position short
      if (Math.abs(window.scrollY - saved) > 1)
        window.scrollTo({ top: saved, behavior: "instant" });
    } else if (linked && window.scrollY === 0) {
      rowRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [shown, linked, saved]);

  const keepInPlace = useCallback((row: HTMLElement) => {
    pressed.current = { row, top: row.getBoundingClientRect().top };
  }, []);

  return { ref, keepInPlace };
}
