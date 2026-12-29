export const OBJEKT_VERSIONS = ["original", "reprint"] as const;
export type ObjektVersion = (typeof OBJEKT_VERSIONS)[number];

export function reprintField(isReprint: boolean | null | undefined): { reprint?: true } {
  return isReprint ? { reprint: true } : {};
}
