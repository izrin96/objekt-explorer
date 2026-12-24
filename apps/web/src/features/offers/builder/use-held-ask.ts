import { useState } from "react";

type AskLine = { side: "get" | "give"; text: string } | null;

/** Keeps a post's last line while the Want's ratios load, or it would leave and come back with every give added. */
export function useHeldAsk(line: AskLine, post: string | null, loading: boolean): AskLine {
  const [held, setHeld] = useState({ line, post });
  if (loading) return held.post === post ? held.line : null;
  if (held.post !== post || held.line?.side !== line?.side || held.line?.text !== line?.text) {
    setHeld({ line, post });
  }
  return line;
}
