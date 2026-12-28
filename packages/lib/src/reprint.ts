export function reprintField(isReprint: boolean | null | undefined): { reprint?: true } {
  return isReprint ? { reprint: true } : {};
}
