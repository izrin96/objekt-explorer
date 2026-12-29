import { WANT_COUNT_MAX } from "@repo/api/schemas/list";
import { canBeReprint, type ObjektVersion } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";

export type VersionChoice = "any" | ObjektVersion | "both";

export type VersionCounts = Record<ObjektVersion, number>;

type Target = Pick<ValidObjekt, "slug" | "artist" | "season" | "onOffline">;
type Entry = { slug: string; version?: ObjektVersion | null };

export function versionTargets(objekts: readonly Target[]) {
  const slugs = new Set<string>();
  const left = new Set<string>();
  for (const objekt of objekts) (canBeReprint(objekt) ? slugs : left).add(objekt.slug);
  return { slugs: [...slugs], left: left.size };
}

function heldCounts(slugs: readonly string[], entries: readonly Entry[]) {
  const bySlug = Map.groupBy(entries, (entry) => entry.slug);
  return slugs.map((slug) => {
    const counts = { any: 0, original: 0, reprint: 0 };
    for (const { version } of bySlug.get(slug) ?? []) counts[version ?? "any"]++;
    return counts;
  });
}

function choiceOf({ original, reprint }: VersionCounts): VersionChoice {
  if (original > 0) return reprint > 0 ? "both" : "original";
  return reprint > 0 ? "reprint" : "any";
}

export function heldVersions(slugs: readonly string[], entries: readonly Entry[]) {
  const held = heldCounts(slugs, entries);
  const prefill = held.map(({ original, reprint }) => ({
    original: Math.min(original || 1, WANT_COUNT_MAX),
    reprint: Math.min(reprint || 1, WANT_COUNT_MAX),
  }));
  const same = prefill.every(
    ({ original, reprint }) => original === prefill[0]!.original && reprint === prefill[0]!.reprint,
  );
  const counts = same && prefill[0] ? prefill[0] : { original: 1, reprint: 1 };
  const kinds = new Set(held.map(choiceOf));
  let choice = kinds.size === 1 ? [...kinds][0]! : null;
  if (choice === "both" && !same) choice = null;
  return { choice, counts };
}

export function isHeld(
  slugs: readonly string[],
  entries: readonly Entry[],
  choice: VersionChoice,
  counts: VersionCounts,
): boolean {
  return heldCounts(slugs, entries).every(({ any, original, reprint }) => {
    if (choice === "any") return original === 0 && reprint === 0;
    if (choice === "original") return any === 0 && reprint === 0;
    if (choice === "reprint") return any === 0 && original === 0;
    return any === 0 && original === counts.original && reprint === counts.reprint;
  });
}
