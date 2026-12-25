import type { NearVerb } from "@repo/api/schemas/trade";
import type { ListObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { entrySetLabel, type SetListTerms } from "./set-label";
import { inNameOrder, setNameOf } from "./set-name";

export type SetTileView = {
  id: number;
  name: string;
  label: string;
  price?: number;
  objekts: readonly { slug: string; objekt: ValidObjekt | undefined; gone?: boolean }[];
  /** how many of the first `objekts` match, or are near when the set holds only those */
  matched: number;
  rest: number;
  ringed?: boolean;
  near?: NearVerb;
  /** the seller's different notes on its objekts */
  notes?: readonly string[];
};

/** The tile of the set that holds exactly these entries. */
export function entrySetView(
  members: readonly ListObjekt[],
  terms: SetListTerms,
  {
    matches,
    near,
    max = members.length,
  }: { matches?: ReadonlySet<string>; near?: NearVerb; max?: number } = {},
): SetTileView {
  const shown = inNameOrder(members, ({ slug }) => slug, matches).slice(0, max);
  return {
    id: members[0]!.set!.id,
    name: setNameOf(members),
    label: entrySetLabel(members, terms),
    objekts: shown.map((entry) => ({ slug: entry.slug, objekt: entry, gone: entry.set?.gone })),
    matched: matches ? shown.filter(({ slug }) => matches.has(slug)).length : 0,
    rest: members.length - shown.length,
    near,
    // a note is written beside a price, and shows on sale lists only
    notes: terms.swaps ? [] : [...new Set(members.flatMap(({ note }) => note || []))],
  };
}
