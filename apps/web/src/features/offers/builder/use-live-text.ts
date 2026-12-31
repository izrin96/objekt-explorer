import { useEffect, useRef, useState } from "react";

import { type LiveOffer, liveText } from "./live-text";

const SETTLED_MS = 1000;

/** The text of the builder's live region: a change is told once, a second after the last one. */
export function useLiveText({ get, give, needs }: LiveOffer, loading: boolean): string {
  const told = useRef<LiveOffer | null>(null);
  const [said, setSaid] = useState<(LiveOffer & { text: string }) | null>(null);
  useEffect(() => {
    if (loading) return;
    const now = { get, give, needs };
    // what the page opens with is on it already
    told.current ??= now;
    const timer = setTimeout(() => {
      const text = told.current && liveText(told.current, now);
      told.current = now;
      if (text) setSaid({ ...now, text });
    }, SETTLED_MS);
    return () => clearTimeout(timer);
  }, [get, give, needs, loading]);
  // emptied while the offer differs, or the same words told twice would be read once
  const stands = said?.get === get && said.give === give && said.needs === needs;
  return stands ? said.text : "";
}
