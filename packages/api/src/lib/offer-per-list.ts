import type { PerList, PerListCollection } from "../schemas/offer";
import { anyCopyItem } from "./offer-any-item";
import { anyRatioOf, entryCovering } from "./offer-entry-ratio";
import { anyCopyScope, entryObjektId, inAnyCopyScope, type ListEntryRef } from "./offer-rules";
import type { HeldCopy } from "./offer-sale-asks";
import type { SetShares } from "./offer-sets";

type RatioEntry = ListEntryRef & { ratio: number | null };

const NO_SETS: SetShares = { members: [], keptBack: () => 0 };

/** `entries` are loose ones only; `sets` says what the sets beside them hold and keep back. */
export function perListOf(
  entries: readonly RatioEntry[],
  held: readonly HeldCopy[],
  promised: (collectionSlug: string) => number,
  sets: SetShares = NO_SETS,
): PerList | undefined {
  const heldBySlug = Map.groupBy(held, (copy) => copy.slug);
  const membersOf = Map.groupBy(sets.members, (member) => member.collectionSlug);
  const perList: PerList = {};
  for (const [slug, slugEntries] of Map.groupBy(entries, (entry) => entry.collectionSlug)) {
    const byList = Map.groupBy(slugEntries, (entry) => entry.listSlug);
    if (byList.size < 2) continue;
    const copies = heldBySlug.get(slug) ?? [];
    const here = { members: membersOf.get(slug) ?? [], keptBack: sets.keptBack };
    for (const [listSlug, own] of byList) {
      (perList[listSlug] ??= {})[slug] = collectionOn(own, copies, promised(slug), here);
    }
  }
  return Object.keys(perList).length > 0 ? perList : undefined;
}

/**
 * The any item of a collection that is in a set somewhere, over all lists: an offer draws on one
 * list, so its count is the most that any one of them can spare. `entries` are the collection's
 * loose ones, `copies` the held ones of it.
 */
export function anyAcrossLists(
  entries: readonly RatioEntry[],
  copies: readonly HeldCopy[],
  promised: number,
  sets: SetShares,
) {
  const anys = [...Map.groupBy(entries, (entry) => entry.listSlug)].flatMap(([listSlug, own]) => {
    const { any } = collectionOn(own, copies, promised, sets);
    const listedAny = own.some((entry) => entryObjektId(entry) === null);
    return any ? [{ listSlug, copies: any.copies, hidden: any.hidden, listedAny }] : [];
  });
  const [most] = anys.toSorted(
    (a, b) => b.copies - a.copies || Number(b.listedAny) - Number(a.listedAny),
  );
  if (!most) return null;
  return {
    copies: most.copies,
    hidden: Math.max(...anys.map((any) => any.hidden)),
    listSlug: most.listSlug,
  };
}

function collectionOn(
  entries: RatioEntry[],
  copies: readonly HeldCopy[],
  promised: number,
  sets: SetShares,
): PerListCollection {
  const { listSlug, collectionSlug } = entries[0]!;
  const members = sets.members.filter(
    (member) => member.listSlug === listSlug && member.collectionSlug === collectionSlug,
  );
  const scope = anyCopyScope([...entries, ...members]);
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
    promised: promised + sets.keptBack(listSlug, collectionSlug),
    ...(members.length > 0 && { most: entries.length }),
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
