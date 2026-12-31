import { canBeReprint, type ObjektVersion } from "@repo/lib/reprint";
import type { ListEntryFields, ValidObjekt } from "@repo/lib/types/objekt";

export type VersionedEntry = Pick<ValidObjekt, "artist" | "season" | "onOffline"> &
  Pick<ListEntryFields, "version">;

export function keepsVersion(
  entry: VersionedEntry,
  chosen: ObjektVersion,
  onWantList: boolean,
): boolean {
  if (entry.version) return entry.version === chosen;
  if (!canBeReprint(entry)) return chosen === "original";
  return onWantList;
}
