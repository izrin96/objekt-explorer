import { copyKeys, OBJEKT_VERSIONS, type ObjektVersion } from "@repo/lib/reprint";

/** The viewer's lists that want a collection, or only those a copy of `version` answers. */
export function marketListIds(
  wanted: Readonly<Record<string, readonly number[]>>,
  slug: string,
  version?: ObjektVersion,
): number[] {
  const keys = new Set(
    (version ? [version] : OBJEKT_VERSIONS).flatMap((side) => copyKeys(slug, side)),
  );
  return [...keys].flatMap((key) => wanted[key] ?? []);
}
