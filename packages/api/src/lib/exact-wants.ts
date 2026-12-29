import { type ObjektVersion, wantKey } from "@repo/lib/reprint";

type WantRow = { listId: number; slug: string; version: ObjektVersion | null };

export type ExactWants = {
  versions: ReadonlyMap<string, readonly ObjektVersion[]>;
  slugs: ReadonlySet<string>;
};

const placeOf = (listId: number, slug: string) => `${listId}:${slug}`;

export function exactWantsOf(rows: Iterable<WantRow>): ExactWants {
  const versions = new Map<string, ObjektVersion[]>();
  const slugs = new Set<string>();
  for (const { listId, slug, version } of rows) {
    if (version === null) continue;
    slugs.add(slug);
    const place = placeOf(listId, slug);
    const held = versions.get(place);
    if (!held) versions.set(place, [version]);
    else if (!held.includes(version)) held.push(version);
  }
  return { versions, slugs };
}

/**
 * What a list that wants the collection asks for, null being Any. A version chosen by hand decides
 * for its list, so an Any beside it, from a rule or an old web process, asks for nothing.
 */
export function wantedVersions(
  exact: ExactWants,
  listId: number,
  slug: string,
): readonly (ObjektVersion | null)[] {
  return exact.versions.get(placeOf(listId, slug)) ?? [null];
}

export function wantKeysOf(exact: ExactWants, listId: number, slug: string): string[] {
  return wantedVersions(exact, listId, slug).map((version) => wantKey(slug, version));
}

export function isCovered(exact: ExactWants, { listId, slug, version }: WantRow): boolean {
  return version === null && exact.versions.has(placeOf(listId, slug));
}
