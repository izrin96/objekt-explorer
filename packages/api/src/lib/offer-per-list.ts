import type { PerList, PerListCollection } from "../schemas/offer";
import { anyCopyItem } from "./offer-any-item";
import { anyRatioOf, entryCovering } from "./offer-entry-ratio";
import { anyCopyScope, inAnyCopyScope, type ListEntryRef } from "./offer-rules";
import type { HeldCopy } from "./offer-sale-asks";

type RatioEntry = ListEntryRef & { ratio: number | null };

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
  const { listSlug } = entries[0]!;
  const covering = entryCovering(entries);
  const spare = copies.filter((copy) => copy.spare && inAnyCopyScope(scope, copy));
  const byId = new Map(copies.map((copy) => [copy.id, copy]));
  const shown = new Map<string, HeldCopy>();
  for (const entry of entries) {
    if (entry.hideSerial) continue;
    const named = entry.objektId === null ? copies : [byId.get(entry.objektId)];
    for (const copy of named) {
      if (copy) shown.set(copy.id, copy);
    }
  }
  const any = anyCopyItem({
    entries,
    spareIds: spare.map((copy) => copy.id),
    shown: [...shown.values()].map((copy) => ({
      id: copy.id,
      transferable: copy.spare,
      reserved: false,
      inScope: inAnyCopyScope(scope, copy),
    })),
    promised,
  });
  return {
    shown: [...shown.values()].map((copy) => {
      const ratio = covering(listSlug, copy)!.ratio;
      return { objektId: copy.id, ...(ratio !== null && { ratio }) };
    }),
    any: any && {
      copies: any.copies,
      hidden: any.hidden,
      bySerial: entries.some((entry) => !entry.hideSerial && entry.objektId === null),
      ...anyRatioOf((copy) => covering(listSlug, copy), spare),
    },
  };
}
