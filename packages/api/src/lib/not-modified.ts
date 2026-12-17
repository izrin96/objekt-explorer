/** An `If-Modified-Since` header as ms; 0 when it is absent or not a date. */
export function ifModifiedSinceMs(header: string | null): number {
  const ms = header ? new Date(header).getTime() : 0;
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Whether a client's date covers the list's last change, so the answer is 304. A date of 0 or
 * before 1970 never does, a future date always does. Both are whole seconds, as Last-Modified is.
 */
export function coversLastModified(sinceMs: number, lastModifiedMs: number): boolean {
  return sinceMs > 0 && sinceMs >= lastModifiedMs;
}
