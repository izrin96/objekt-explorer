import { useState } from "react";

type AskLine = { side: "get" | "give"; text: string } | null;

export function useHeldAsk(line: AskLine, post: string | null, loading: boolean): AskLine {
  const [held, setHeld] = useState({ line, post });
  if (loading) return held.post === post ? held.line : null;
  if (held.post !== post || held.line?.side !== line?.side || held.line?.text !== line?.text) {
    setHeld({ line, post });
  }
  return line;
}
