import { copyKeys, copyVersion, type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { type RuleCollection, wantedVersion } from "../schemas/list-rule";

/** Copies of one collection with the same mark; `mintedAt` is the oldest one's, in ms. */
export type HeldCopies = { slug: string; reprint: boolean; mintedAt: number };

/** A copy too new to be marked counts for Any alone. */
export function heldInVersion(
  version: ObjektVersion | null,
  collections: readonly RuleCollection[],
  held: readonly HeldCopies[],
  undecidedSince?: number,
): Set<string> {
  const wants = new Map(
    collections.map((c) => [c.slug, wantKey(c.slug, wantedVersion(version, c))]),
  );
  return new Set(
    held.flatMap((copies) => {
      const want = wants.get(copies.slug);
      const fits =
        want !== undefined &&
        copyKeys(copies.slug, copyVersion(copies, undecidedSince)).includes(want);
      return fits ? [copies.slug] : [];
    }),
  );
}
