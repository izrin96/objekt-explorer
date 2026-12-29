import { useElementScrollRestoration } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export function useOpenRowScroll({
  member,
  openedByAddress,
  listReady,
}: {
  member: string | undefined;
  openedByAddress: boolean;
  listReady: boolean;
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
    if (listReady) return;
    const listening = new AbortController();
    const mark = () => {
      scrolled.current = true;
    };
    for (const type of ["wheel", "touchmove", "keydown", "pointerdown"]) {
      window.addEventListener(type, mark, { passive: true, signal: listening.signal });
    }
    return () => listening.abort();
  }, [listReady]);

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
    if (!listReady || arrived.current) return;
    arrived.current = true;
    if (scrolled.current) return;
    if (saved !== undefined) {
      // a reload restores before the list is in, which cuts the position short
      if (Math.abs(window.scrollY - saved) > 1)
        window.scrollTo({ top: saved, behavior: "instant" });
    } else if (openedByAddress && window.scrollY === 0) {
      rowRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }, [listReady, openedByAddress, saved]);

  const keepInPlace = useCallback((row: HTMLElement) => {
    pressed.current = { row, top: row.getBoundingClientRect().top };
  }, []);

  return { ref, keepInPlace };
}
