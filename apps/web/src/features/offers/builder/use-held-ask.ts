import { useState } from "react";

import type { AskText } from "@/features/offers/ask-text";

export function useHeldAsk(
  line: AskText | null,
  post: string | null,
  loading: boolean,
): AskText | null {
  const [held, setHeld] = useState({ line, post });
  if (loading) return held.post === post ? held.line : null;
  if (held.post !== post || held.line?.side !== line?.side || held.line?.text !== line?.text) {
    setHeld({ line, post });
  }
  return line;
}
