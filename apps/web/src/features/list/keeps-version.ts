import { canBeReprint, type ObjektVersion } from "@repo/lib/reprint";
import type { ListEntryFields, ValidObjekt } from "@repo/lib/types/objekt";

type Entry = Pick<ValidObjekt, "artist" | "season" | "onOffline"> &
  Pick<ListEntryFields, "version">;

// Trade's `keepsVersion` answers the same for a post: a list and its post must agree
export function keepsVersion(entry: Entry, chosen: ObjektVersion, onWantList: boolean): boolean {
  if (entry.version) return entry.version === chosen;
  if (!canBeReprint(entry)) return chosen === "original";
  return onWantList;
}
