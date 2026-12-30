import { useState } from "react";

/** `value`, or while `loading` the last one read for the same `post`. */
export function useHeldAsk<T>(
  value: T,
  post: string | null,
  loading: boolean,
  same: (a: T, b: T) => boolean = Object.is,
): T | null {
  const [held, setHeld] = useState<{ value: T | null; post: string | null }>({
    value: null,
    post: null,
  });
  if (loading) return held.post === post ? held.value : null;
  const kept =
    held.value === value || (held.value !== null && value !== null && same(held.value, value));
  if (held.post !== post || !kept) setHeld({ value, post });
  return value;
}
