import { canGroup, looseOf, setIdsOf } from "@/features/list/set-entries";

type Ticked = Parameters<typeof looseOf>[0][number];

export function tickActions(ticked: readonly Ticked[], takesSets: boolean) {
  const loose = looseOf(ticked).length;
  const setIds = takesSets ? setIdsOf(ticked) : [];
  return {
    priceOrRatio: ticked.length === 0 || loose > 0,
    group: takesSets && canGroup(ticked),
    edit: setIds.length === 1 && loose === 0,
    ungroup: setIds.length > 0,
  };
}
