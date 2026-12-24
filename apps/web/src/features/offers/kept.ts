import type { OfferPick } from "./pick";

export function offeredIds(prefillGet: readonly OfferPick[] | undefined): ReadonlySet<string> {
  return new Set((prefillGet ?? []).flatMap((pick) => (pick.kept ? (pick.objektId ?? []) : [])));
}

export function markKept(pick: OfferPick, offered: ReadonlySet<string>): OfferPick {
  return pick.objektId !== null && offered.has(pick.objektId) ? { ...pick, kept: true } : pick;
}
