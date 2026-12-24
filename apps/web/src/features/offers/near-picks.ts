import type { PartnerSet, TopupPayer } from "@repo/api/schemas/offer";
import type { NearVerb } from "@repo/api/schemas/trade";

import type { OfferPick, OfferSide } from "./pick";
import { countOf, totalOf } from "./quantity";
import { addSet, holdsSet, picksOfSet } from "./set-picks";

export type NearGroup = {
  side: OfferSide;
  verb: NearVerb;
  picks: OfferPick[];
  sets?: PartnerSet[];
};

export function nearPayer(verb: NearVerb): TopupPayer | null {
  if (verb === "sell") return "to";
  if (verb === "buy") return "from";
  return null;
}

const broughtBySets = (picks: readonly OfferPick[]) =>
  new Set(picks.flatMap((pick) => (pick.setId === undefined ? [] : [pick.collectionSlug])));

export function withNear(picks: readonly OfferPick[], group: NearGroup, limit: number) {
  const held = new Set(picks.map((pick) => pick.key));
  const brought = broughtBySets(picks);
  let room = limit - totalOf(picks);
  const added: OfferPick[] = [];
  for (const pick of group.picks) {
    if (held.has(pick.key) || brought.has(pick.collectionSlug) || countOf(pick) > room) continue;
    added.push(pick);
    room -= countOf(pick);
  }
  let next: readonly OfferPick[] = [...picks, ...added];
  for (const set of group.sets ?? []) {
    const withSet = addSet(next, set, limit);
    if (withSet !== next) added.push(...picksOfSet(set));
    next = withSet;
  }
  return { picks: [...next], added };
}

type TakenNear = Pick<NearGroup, "side" | "verb"> & { pick?: OfferPick; set?: PartnerSet };

/** The one pick on that collection, else the set that brings it. */
export function takeNear(
  groups: readonly NearGroup[],
  slug: string | undefined,
): { taken: TakenNear | null; left: NearGroup[] } {
  const holds = (item: { collectionSlug: string }) => item.collectionSlug === slug;
  const setOf = (group: NearGroup) => group.sets?.find((set) => set.items.some(holds));
  const loose = groups.findIndex((g) => g.picks.some(holds));
  const at =
    slug === undefined
      ? -1
      : loose === -1
        ? groups.findIndex((g) => setOf(g) !== undefined)
        : loose;
  const group = groups[at];
  if (!group) return { taken: null, left: [...groups] };
  const pick = group.picks.find(holds);
  const set = pick ? undefined : setOf(group);
  const rest: NearGroup = {
    ...group,
    picks: group.picks.filter((p) => p !== pick),
    ...(group.sets && { sets: group.sets.filter((s) => s !== set) }),
  };
  const left = groups.flatMap((g, i) => (i !== at ? [g] : hasNear(rest) ? [rest] : []));
  return { taken: { side: group.side, verb: group.verb, pick, set }, left };
}

const hasNear = ({ picks, sets = [] }: NearGroup) => picks.length + sets.length > 0;

/** Every pick a near group would add. */
export const nearPicksOf = ({ picks, sets = [] }: NearGroup): OfferPick[] => [
  ...picks,
  ...sets.flatMap(picksOfSet),
];

/** The groups less what the sets under You get already bring; one with nothing left goes. */
export function nearBesideSets(
  groups: readonly NearGroup[],
  get: readonly OfferPick[],
): NearGroup[] {
  const brought = broughtBySets(get);
  if (brought.size === 0) return [...groups];
  return groups.flatMap((group) => {
    if (group.side === "give") return [group];
    const rest = {
      ...group,
      picks: group.picks.filter((pick) => !brought.has(pick.collectionSlug)),
      sets: group.sets?.filter((set) => !holdsSet(get, set.id)),
    };
    return hasNear(rest) ? [rest] : [];
  });
}
