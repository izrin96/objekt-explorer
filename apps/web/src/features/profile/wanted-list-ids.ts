import { copyKeys, copyVersion } from "@repo/lib/reprint";

type Copy = { slug: string; mintedAt: string; reprint?: boolean };

export function wantedListIds(
  wanted: Readonly<Record<string, readonly number[]>>,
  { slug, mintedAt, reprint }: Copy,
  undecidedSince: number,
): number[] {
  const version = copyVersion({ reprint: reprint === true, mintedAt }, undecidedSince);
  return copyKeys(slug, version).flatMap((key) => wanted[key] ?? []);
}
