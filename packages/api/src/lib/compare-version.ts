import { canBeReprint, type ObjektVersion } from "@repo/lib/reprint";

import { exactWantsOf, isCovered } from "./exact-wants";

/** `new` is a copy whose version isn't known yet. */
export type CompareWord = ObjektVersion | "any" | "new";

/** `copy` is left out when the entry names none, and null while its version isn't known. */
export function compareWord(
  collection: Parameters<typeof canBeReprint>[0],
  own: ObjektVersion | null,
  copy?: ObjektVersion | null,
): CompareWord {
  if (!canBeReprint(collection)) return "any";
  if (own) return own;
  if (copy === undefined) return "any";
  return copy ?? "new";
}

/** The words of a list's entries that name a collection, not a copy. */
export function namedWords(
  entries: readonly { slug: string; version: ObjektVersion | null }[],
  onWantList: boolean,
): { slug: string; word: CompareWord }[] {
  const ofList = entries.map((entry) => ({ ...entry, listId: 0 }));
  // on a want list an exact version replaces the Any beside it; on a sale list both are for sale
  const exact = exactWantsOf(onWantList ? ofList : []);
  return ofList
    .filter((entry) => !isCovered(exact, entry))
    .map(({ slug, version }) => ({ slug, word: version ?? "any" }));
}

const keyOf = (slug: string, word: CompareWord) => (word === "any" ? slug : `${slug}#${word}`);

export type CompareTarget = { slugs: ReadonlySet<string>; keys: ReadonlySet<string> };

export function compareTargetOf(
  objekts: readonly { slug: string; word: CompareWord }[],
): CompareTarget {
  return {
    slugs: new Set(objekts.map((o) => o.slug)),
    keys: new Set(objekts.map((o) => keyOf(o.slug, o.word))),
  };
}

export function isMatched(target: CompareTarget, slug: string, word: CompareWord): boolean {
  if (word === "any") return target.slugs.has(slug);
  return target.keys.has(slug) || target.keys.has(keyOf(slug, word));
}
