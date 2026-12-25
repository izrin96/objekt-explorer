import { compareSetSlugs, type SetNameParts, setNameParts } from "@repo/api/schemas/set-name";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import { collectionName } from "@/features/objekt/collection-name";
import { getCollectionShortNo } from "@/features/objekt/objekt-utils";
import { formatCount } from "@/lib/number";
import { joinList } from "@/lib/text";
import { m } from "@/paraglide/messages";

type NamedCollection = Pick<ValidObjekt, "member" | "artist" | "season" | "collectionNo">;

const seasonOf = (slug: string) => {
  const season = slug.slice(0, slug.indexOf("-"));
  return season.charAt(0).toUpperCase() + season.slice(1);
};
const numberOf = (slug: string) => slug.slice(slug.lastIndexOf("-") + 1).toUpperCase();

function numbersText(runs: SetNameParts["runs"], artist: ValidObjekt["artist"]) {
  return runs
    .map(({ first, last }, i) => {
      const season = seasonOf(first);
      const collectionNo = numberOf(first);
      const named = i > 0 && seasonOf(runs[i - 1]!.first) === season;
      const from = named ? collectionNo : getCollectionShortNo({ artist, season, collectionNo });
      return first === last ? from : `${from}–${numberOf(last)}`;
    })
    .join(", ");
}

/** A set's name; `collection` is the one of `parts.first`. */
export function setName(parts: SetNameParts, collection: NamedCollection | undefined): string {
  const { members, first, runs, rest } = parts;
  if (!collection) return first;
  const numbers = numbersText(runs, collection.artist);
  const name =
    runs.length === 0
      ? collectionName(first, collection)
      : members === 1
        ? `${collection.member} ${numbers}`
        : m.list_set_name_members({ count: formatCount(members), numbers });
  return rest > 0 ? `${name} +${formatCount(rest)}` : name;
}

/** The name of the set that holds exactly these objekts. */
export function setNameOf(objekts: readonly (NamedCollection & { slug: string })[]): string {
  const parts = setNameParts(objekts.map((objekt) => objekt.slug));
  return setName(
    parts,
    objekts.find((objekt) => objekt.slug === parts.first),
  );
}

/** Objekts by name, in the order a set's name lists them; those past `max` are only counted. */
export function objektNames(
  objekts: readonly (NamedCollection & { slug: string })[],
  max = objekts.length,
): string {
  const names = inNameOrder(objekts, ({ slug }) => slug)
    .slice(0, max)
    .map((objekt) => collectionName(objekt.slug, objekt));
  const rest = objekts.length - names.length;
  const named = joinList(names, "compact");
  return rest > 0 ? `${named} +${formatCount(rest)}` : named;
}

/** A set's objekts in the order its name lists them, those of the collections in `first` ahead. */
export function inNameOrder<T>(
  objekts: readonly T[],
  slugOf: (objekt: T) => string,
  first?: ReadonlySet<string>,
): T[] {
  const rank = (slug: string) => (first?.has(slug) ? 0 : 1);
  return objekts.toSorted((a, b) => {
    const [x, y] = [slugOf(a), slugOf(b)];
    return rank(x) - rank(y) || compareSetSlugs(x, y);
  });
}
