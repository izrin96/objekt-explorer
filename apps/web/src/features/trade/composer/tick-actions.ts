import { canGroup, looseOf, setIdsOf } from "@/features/list/set-entries";

type Ticked = Parameters<typeof looseOf>[0][number];

/**
 * Which of All objekts' actions the ticks take: the list page's rules, plus Edit this set for ticks
 * inside one set, the sheet having no menu per objekt to hold it.
 */
export function tickActions(ticked: readonly Ticked[], takesSets: boolean) {
  const loose = looseOf(ticked).length;
  const setIds = takesSets ? setIdsOf(ticked) : [];
  return {
    /** Set price and Set ratio, which change only loose objekts */
    terms: ticked.length === 0 || loose > 0,
    group: takesSets && canGroup(ticked),
    edit: setIds.length === 1 && loose === 0,
    ungroup: setIds.length > 0,
  };
}
