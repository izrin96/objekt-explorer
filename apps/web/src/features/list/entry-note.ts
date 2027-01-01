import type { ListObjekt } from "@repo/lib/types/objekt";

type Noted = Pick<ListObjekt, "entryId" | "note">;

export const noteOf = ({ note }: Pick<ListObjekt, "note">) => note?.trim() || null;

const inOrderAdded = (entries: readonly Noted[]) =>
  entries.toSorted((a, b) => a.entryId! - b.entryId!).flatMap((entry) => noteOf(entry) ?? []);

/** Each distinct note of a card's entries on its own line, in the order they were added. */
export function joinedNotes(entries: readonly Noted[]): string | null {
  return [...new Set(inOrderAdded(entries))].join("\n") || null;
}

export function startNote(entries: readonly Noted[]): string {
  return inOrderAdded(entries)[0] ?? "";
}

export function notesDiffer(entries: readonly Noted[]): boolean {
  return new Set(entries.map(noteOf)).size > 1;
}

export function noteUnchanged(entries: readonly Noted[], typed: string): boolean {
  const note = noteOf({ note: typed });
  return entries.every((entry) => noteOf(entry) === note);
}
