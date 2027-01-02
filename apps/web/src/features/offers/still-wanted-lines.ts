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

export type StillWantedBox = { slug: string; name: string; lines: StillWantedLine[] };

// by code unit: a locale's order can differ between the server and the browser
const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export function stillWantedBoxes(legs: WantedLeg[]): StillWantedBox[] {
  const boxes = new Map<string, StillWantedBox>();
  for (const line of stillWantedLines(legs)) {
    const { slug, name } = line.list;
    const box = boxes.get(slug) ?? { slug, name, lines: [] };
    box.lines.push(line);
    boxes.set(slug, box);
  }
  // the legs' order would move a box once its first line goes
  return [...boxes.values()].sort((a, b) => compare(a.name, b.name) || compare(a.slug, b.slug));
}

export function wantedObjektName(objektName: string, { version }: WantedOn) {
  return version
    ? m.offer_picker_tile_name({
        name: objektName,
        line: version === "reprint" ? m.objekt_reprint() : m.objekt_original(),
      })
    : objektName;
}

export function stillWantedText(objektName: string, list: WantedOn) {
  const objekt = wantedObjektName(objektName, list);
  const { count = 1 } = list;
  return count > 1 ? m.offer_still_wanted_times({ objekt, count: formatCount(count) }) : objekt;
}

export function removeText({ count = 1 }: WantedOn) {
  return count > 1
    ? m.offer_still_wanted_remove_all({ count: formatCount(count) })
    : m.offer_still_wanted_remove();
}

/** `left` holds the collections still on the list, which `always` can lower across a whole box. */
export function droppedText(
  { list: { name: list } }: StillWantedLine,
  { removed, left }: { removed: number; left?: readonly string[] },
) {
  if (removed === 0) return null;
  return left?.length
    ? m.offer_still_wanted_lowered({ list })
    : m.offer_still_wanted_removed({ list });
}
