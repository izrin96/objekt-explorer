import type { NearVerb } from "@repo/api/schemas/trade";
import type { ListObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { noteOf } from "./entry-note";
import { entrySetLabel, type SetListTerms } from "./set-label";
import { inNameOrder, setNameOf } from "./set-name";

export type SetTileView = {
  id: number;
  name: string;
  label: string;
  price?: number;
  objekts: readonly { slug: string; objekt: ValidObjekt | undefined; gone?: boolean }[];
  matched: number;
  rest: number;
  ringed?: boolean;
  near?: NearVerb;
  notes?: readonly string[];
};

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
    notes: [...new Set(members.flatMap((entry) => noteOf(entry) ?? []))],
  };
}
