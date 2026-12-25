import type { CandidateItem, PerList } from "@repo/api/schemas/offer";

import { type OfferPick, pickKey } from "@/features/offers/pick";

export function itemsOnList(
  items: readonly CandidateItem[],
  perList: PerList | undefined,
  listSlug: string | null,
): readonly CandidateItem[] {
  const onList = listSlug === null ? undefined : perList?.[listSlug];
  if (listSlug === null || !onList) return items;
  const copies = new Map(items.map((item) => [item.objektId, item]));
  const placed = new Set<string>();
  return items.flatMap((item): CandidateItem[] => {
    const slug = item.collectionSlug;
    const own = onList[slug];
    if (!own) return [item];
    if (placed.has(slug)) return [];
    placed.add(slug);
    const shown = own.shown.flatMap(({ objektId, ratio }) => {
      const copy = copies.get(objektId);
      return copy ? [{ ...copy, listSlug, ratio }] : [];
    });
    if (!own.any) return shown;
    const any = {
      collectionSlug: slug,
      objektId: null,
      serial: null,
      serialEstimated: false,
      transferable: true,
      reserved: false,
      inOpenOffer: [],
      listSlug,
      ...own.any,
    };
    return [any, ...shown];
  });
}

/** Whether the pick's list still holds a loose copy of its collection. */
export const holdsLoose = (
  items: readonly CandidateItem[],
  perList: PerList | undefined,
  { listSlug, collectionSlug }: OfferPick,
) =>
  itemsOnList(items, perList, listSlug).some(
    (item) => item.listSlug === listSlug && item.collectionSlug === collectionSlug,
  );

export function liveWithOffered(
  items: readonly CandidateItem[],
  onPost: readonly CandidateItem[],
  offered: ReadonlySet<string>,
): Map<string, CandidateItem> {
  const theirs = items.filter((item) => item.objektId !== null && offered.has(item.objektId));
  return new Map([...theirs, ...onPost].map((item) => [pickKey(item), item]));
}

export function pickOnPost(
  pick: OfferPick,
  live: ReadonlyMap<string, CandidateItem>,
  postSlug: string | null,
): OfferPick {
  if (pick.setId !== undefined) return pick;
  if (pick.kept) {
    const { ratio: _ratio, ratioVaries: _varies, ...rest } = pick;
    return rest;
  }
  const item = live.get(pick.key);
  if (postSlug === null || item?.listSlug !== postSlug) return pick;
  return { ...pick, listSlug: postSlug, ratio: item.ratio, ratioVaries: item.ratioVaries };
}
