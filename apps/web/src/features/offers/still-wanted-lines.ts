import { type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

type WantedOn = { slug: string; name: string; count?: number; version?: ObjektVersion };

type WantedLeg = { collectionSlug: string; wantedOn?: WantedOn[] };

export type StillWantedLine = { collectionSlug: string; list: WantedOn };

export const lineKey = ({ collectionSlug, list }: StillWantedLine) =>
  `${wantKey(collectionSlug, list.version)}:${list.slug}`;

export function stillWantedLines(legs: WantedLeg[]): StillWantedLine[] {
  const seen = new Set<string>();
  const lines: StillWantedLine[] = [];
  for (const leg of legs) {
    for (const list of leg.wantedOn ?? []) {
      const key = lineKey({ collectionSlug: leg.collectionSlug, list });
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push({ collectionSlug: leg.collectionSlug, list });
    }
  }
  return lines;
}

export function stillWantedText(objektName: string, { name, count = 1, version }: WantedOn) {
  const objekt = version
    ? m.offer_picker_tile_name({
        name: objektName,
        line: version === "reprint" ? m.objekt_reprint() : m.objekt_original(),
      })
    : objektName;
  return count > 1
    ? m.offer_still_wanted_count({ objekt, list: name, count: formatCount(count) })
    : m.offer_still_wanted({ objekt, list: name });
}

export function removeText({ count = 1 }: WantedOn) {
  return count > 1
    ? m.offer_still_wanted_remove_all({ count: formatCount(count) })
    : m.offer_still_wanted_remove();
}

/** `always` takes the list's other lines too, and `left` can name one of those. */
export function droppedText(
  { collectionSlug, list: { name: list } }: StillWantedLine,
  { removed, left }: { removed: number; left?: readonly string[] },
) {
  if (removed === 0) return null;
  return left?.includes(collectionSlug)
    ? m.offer_still_wanted_lowered({ list })
    : m.offer_still_wanted_removed({ list });
}
