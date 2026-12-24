import type { PerList, PerListCollection } from "../schemas/offer";
import { anyCopyItem, anyEntryOf } from "./offer-any-item";
import { anyCopyScope, inAnyCopyScope, type ListEntryRef } from "./offer-rules";
import type { HeldCopy } from "./offer-sale-asks";

type RatioEntry = ListEntryRef & { ratio: number | null };

const withRatio = (ratio: number | null) => (ratio === null ? {} : { ratio });

/**
 * What each of the partner's askable lists offers of the collections that two or more of them
 * hold, as a picker read of that list alone gives it, or undefined when no collection is on two.
 * `promised` is the open any-copy legs of a collection.
 */
export function perListOf(
  entries: readonly RatioEntry[],
  held: readonly HeldCopy[],
  promised: (collectionSlug: string) => number,
): PerList | undefined {
  const heldBySlug = Map.groupBy(held, (copy) => copy.slug);
  const perList: PerList = {};
  for (const [slug, slugEntries] of Map.groupBy(entries, (entry) => entry.collectionSlug)) {
    const byList = Map.groupBy(slugEntries, (entry) => entry.listSlug);
    if (byList.size < 2) continue;
    const copies = heldBySlug.get(slug) ?? [];
    for (const [listSlug, own] of byList) {
      (perList[listSlug] ??= {})[slug] = collectionOn(own, copies, promised(slug));
    }
  }
  return Object.keys(perList).length > 0 ? perList : undefined;
}

function collectionOn(
  entries: RatioEntry[],
  copies: readonly HeldCopy[],
  promised: number,
): PerListCollection {
  const scope = anyCopyScope(entries);
  const byId = new Map(copies.map((copy) => [copy.id, copy]));
  const shown = new Map<string, { copy: HeldCopy; ratio: number | null }>();
  for (const entry of entries) {
    // a hidden-serial list names no copy: its ids would tell the sender what asking there does not
    if (entry.hideSerial) continue;
    const named = entry.objektId === null ? copies : [byId.get(entry.objektId)];
    for (const copy of named) {
      if (copy && !shown.has(copy.id)) shown.set(copy.id, { copy, ratio: entry.ratio });
    }
  }
  const any = anyCopyItem({
    entries,
    spareIds: copies.flatMap((copy) =>
      copy.spare && inAnyCopyScope(scope, copy) ? [copy.id] : [],
    ),
    shown: [...shown.values()].map(({ copy }) => ({
      id: copy.id,
      transferable: copy.spare,
      reserved: false,
      inScope: inAnyCopyScope(scope, copy),
    })),
    promised,
  });
  return {
    shown: [...shown].map(([objektId, { ratio }]) =>
      ratio === null ? { objektId } : { objektId, ratio },
    ),
    any: any && {
      copies: any.copies,
      hidden: any.hidden,
      bySerial: entries.some((entry) => !entry.hideSerial && entry.objektId === null),
      ...withRatio(anyEntryOf(entries)!.ratio),
    },
  };
}
