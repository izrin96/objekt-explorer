import { reprintField } from "@repo/lib/reprint";

import { type ListEntryRef, entryObjektId } from "./offer-rules";

function anyEntryOf<E extends ListEntryRef>(entries: readonly E[]): E | undefined {
  return entries.find((entry) => entryObjektId(entry) === null) ?? entries[0];
}

type ShownCopy = { id: string; transferable: boolean; reserved: boolean; inScope: boolean };

export function anyCopyItem(input: {
  entries: readonly ListEntryRef[];
  spare: readonly { id: string; reprint?: boolean }[];
  shown: readonly ShownCopy[];
  promised: number;
  looseListed?: number;
  markedBy?: readonly { reprint?: boolean }[];
}) {
  const source = anyEntryOf(input.entries);
  const copies = Math.min(
    new Set(input.spare.map((copy) => copy.id)).size - input.promised,
    input.looseListed ?? Infinity,
  );
  if (!source || copies <= 0) return null;
  const standing = new Set(
    input.shown.flatMap((c) => (c.inScope && c.transferable && !c.reserved ? [c.id] : [])),
  );
  return {
    copies,
    hidden: Math.max(0, copies - standing.size),
    listSlug: source.listSlug,
    ...reprintField((input.markedBy ?? input.spare).every((copy) => copy.reprint)),
  };
}

type Listed = { collectionSlug: string; objektId: string | null; listSlug: string | null };

/** The copies a list shows by serial, by collection. One they offered in a countered offer sits on no list, and a hidden-serial list's any copy still covers it. */
export function shownOnLists<I extends Listed>(items: readonly I[]): Map<string, I[]> {
  return Map.groupBy(
    items.filter((item) => item.objektId !== null && item.listSlug !== null),
    (item) => item.collectionSlug,
  );
}
