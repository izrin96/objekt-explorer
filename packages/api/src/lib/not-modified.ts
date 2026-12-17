export function ifModifiedSinceMs(header: string | null): number {
  const ms = header ? new Date(header).getTime() : 0;
  return Number.isNaN(ms) ? 0 : ms;
}

/** Both are whole seconds, as Last-Modified is. */
export function coversLastModified(sinceMs: number, lastModifiedMs: number): boolean {
  return sinceMs > 0 && sinceMs >= lastModifiedMs;
}
