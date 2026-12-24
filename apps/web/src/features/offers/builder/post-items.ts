import type { CandidateItem, PerList } from "@repo/api/schemas/offer";

import { type OfferPick, pickKey } from "@/features/offers/pick";

export function itemsOnPost(
  items: readonly CandidateItem[],
  perList: PerList | undefined,
  postSlug: string | null,
): readonly CandidateItem[] {
  const onPost = postSlug === null ? undefined : perList?.[postSlug];
  if (postSlug === null || !onPost) return items;
  const copies = new Map(items.map((item) => [item.objektId, item]));
  const placed = new Set<string>();
  return items.flatMap((item): CandidateItem[] => {
    const slug = item.collectionSlug;
    const own = onPost[slug];
    if (!own) return [item];
    if (placed.has(slug)) return [];
    placed.add(slug);
    const shown = own.shown.flatMap(({ objektId, ratio }) => {
      const copy = copies.get(objektId);
      return copy ? [{ ...copy, listSlug: postSlug, ratio }] : [];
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
      listSlug: postSlug,
      ...own.any,
    };
    return [any, ...shown];
  });
}

export function liveOnPost(
  items: readonly CandidateItem[],
  onPost: readonly CandidateItem[],
  offered: ReadonlySet<string>,
): Map<string, CandidateItem> {
  // what they offered needs no post, but its flags still decide whether it can be sent
  const theirs = items.filter((item) => item.objektId !== null && offered.has(item.objektId));
  return new Map([...theirs, ...onPost].map((item) => [pickKey(item), item]));
}

export function pickOnPost(
  pick: OfferPick,
  live: ReadonlyMap<string, CandidateItem>,
  postSlug: string | null,
): OfferPick {
  const item = live.get(pick.key);
  if (pick.kept || postSlug === null || item?.listSlug !== postSlug) return pick;
  return { ...pick, listSlug: postSlug, ratio: item.ratio };
}
