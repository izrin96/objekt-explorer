import { canBeReprint, type ObjektVersion } from "@repo/lib/reprint";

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
