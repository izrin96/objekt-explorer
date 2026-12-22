import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

type WantedOn = { slug: string; name: string; count?: number };

type WantedLeg = { collectionSlug: string; wantedOn?: WantedOn[] };

export type StillWantedLine = { collectionSlug: string; list: WantedOn };

export function stillWantedLines(legs: WantedLeg[]): StillWantedLine[] {
  const seen = new Set<string>();
  const lines: StillWantedLine[] = [];
  for (const leg of legs) {
    for (const list of leg.wantedOn ?? []) {
      const key = `${leg.collectionSlug}:${list.slug}`;
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push({ collectionSlug: leg.collectionSlug, list });
    }
  }
  return lines;
}

export function stillWantedText(objekt: string, { name, count = 1 }: WantedOn) {
  return count > 1
    ? m.offer_still_wanted_count({ objekt, list: name, count: formatCount(count) })
    : m.offer_still_wanted({ objekt, list: name });
}

/** What Remove or Always remove did, null when another tab or a settle had done it already. */
export function droppedText(list: string, { removed, left }: { removed: number; left: number }) {
  if (removed === 0) return null;
  return left > 0 ? m.offer_still_wanted_lowered({ list }) : m.offer_still_wanted_removed({ list });
}
