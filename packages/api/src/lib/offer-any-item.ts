import { type ListEntryRef, entryObjektId } from "./offer-rules";

export function anyEntryOf<E extends ListEntryRef>(entries: readonly E[]): E | undefined {
  return entries.find((entry) => entryObjektId(entry) === null) ?? entries[0];
}

type ShownCopy = { id: string; transferable: boolean; reserved: boolean; inScope: boolean };

/**
 * The any item of one collection, or null when no copy is left to ask for. `hidden` is
 * `max(0, copies - in-scope shown copies that are transferable and unreserved)`: the copies only
 * Any serial reaches. `spareIds` are the held copies in scope that are transferable and
 * unreserved; a copy named twice counts once.
 */
export function anyCopyItem(input: {
  entries: readonly ListEntryRef[];
  spareIds: readonly string[];
  shown: readonly ShownCopy[];
  promised: number;
}) {
  const source = anyEntryOf(input.entries);
  const copies = new Set(input.spareIds).size - input.promised;
  if (!source || copies <= 0) return null;
  const standing = new Set(
    input.shown.flatMap((c) => (c.inScope && c.transferable && !c.reserved ? [c.id] : [])),
  );
  return { copies, hidden: Math.max(0, copies - standing.size), listSlug: source.listSlug };
}

type Listed = { collectionSlug: string; objektId: string | null; listSlug: string | null };

/** The copies a list shows by serial, by collection. One they offered in a countered offer sits on no list, and a hidden-serial list's any copy still covers it. */
export function shownOnLists<I extends Listed>(items: readonly I[]): Map<string, I[]> {
  return Map.groupBy(
    items.filter((item) => item.objektId !== null && item.listSlug !== null),
    (item) => item.collectionSlug,
  );
}
