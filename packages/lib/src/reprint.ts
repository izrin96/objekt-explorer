/** The `reprint` field of a read: only a reprint carries it. */
export function reprintField(isReprint: boolean | null | undefined): { reprint?: true } {
  return isReprint ? { reprint: true } : {};
}
