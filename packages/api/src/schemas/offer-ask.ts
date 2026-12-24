import { askOf, askPart, type ListPrices, sumAsks } from "./asking-total";
import type { CandidateItem } from "./offer";

export type AskPick = Pick<
  CandidateItem,
  "collectionSlug" | "objektId" | "ratio" | "ratioVaries"
> & { count: number };

/** By collection slug. "mixed": only rules want it, at different ratios. `count`: wanted by hand, this many copies. */
export type WantRatios = Record<string, { ratio: number | "mixed"; count?: number }>;

export type PostAsks = { kind: "have" } | { kind: "sale"; prices: ListPrices };

export type OfferAsk =
  | { kind: "count"; asked: number; given: number }
  | { kind: "wants"; wouldGive: number; asked: number }
  | { kind: "money"; amount: number | null; currency: string; unpriced: number; count: number };

type Unit = { copies: number; ratio: number | "mixed" | null };

const getUnits = (picks: readonly AskPick[]): Unit[] =>
  picks.map(({ count, ratio, ratioVaries }) => ({
    copies: count,
    ratio: ratioVaries ? "mixed" : (ratio ?? null),
  }));

function giveUnits(picks: readonly AskPick[], wants: WantRatios | null): Unit[] {
  const given = new Map<string, number>();
  for (const { collectionSlug, count } of picks) {
    given.set(collectionSlug, (given.get(collectionSlug) ?? 0) + count);
  }
  return [...given].flatMap(([slug, copies]): Unit[] => {
    const want = wants?.[slug];
    if (!want) return [{ copies, ratio: null }];
    const wanted = Math.min(copies, want.count ?? copies);
    return [
      { copies: wanted, ratio: want.ratio },
      { copies: copies - wanted, ratio: null },
    ];
  });
}

const copiesIn = (units: readonly Unit[]) => units.reduce((sum, unit) => sum + unit.copies, 0);

const worthOf = (units: readonly Unit[]) =>
  units.reduce(
    (sum, { copies, ratio }) => sum + copies * (typeof ratio === "number" ? ratio : 1),
    0,
  );

const carriesRatio = (units: readonly Unit[]) =>
  units.some((unit) => typeof unit.ratio === "number");

function moneyAsked(get: readonly AskPick[], prices: ListPrices): OfferAsk | null {
  if (get.length === 0) return null;
  const { currency } = prices;
  const total = sumAsks(
    get.map((pick) => askPart(askOf(prices, pick) ?? { unpriced: true }, pick.count, currency)),
    currency,
  );
  return {
    kind: "money",
    amount: total.counted === 0 ? null : total.amount,
    currency,
    unpriced: total.count - total.counted,
    count: total.count,
  };
}

/**
 * What the post asks for the picks, for the builder's line and for what an offer keeps. Pass only
 * picks that can be sent. `asks` is null on a Buy post, on no post and in a counter; `wants` is null
 * when the post's Want gives no ratio, "unknown" while it could not be read.
 */
export function askOfPicks(i: {
  get: readonly AskPick[];
  give: readonly AskPick[];
  asks: PostAsks | null;
  wants: WantRatios | "unknown" | null;
}): OfferAsk | null {
  if (i.asks === null) return null;
  if (i.asks.kind === "sale") return moneyAsked(i.get, i.asks.prices);
  if (i.wants === "unknown") return null;
  const get = getUnits(i.get);
  const give = giveUnits(i.give, i.wants);
  if ([...get, ...give].some((unit) => unit.ratio === "mixed")) return null;
  if (carriesRatio(get) === carriesRatio(give)) return null;
  return carriesRatio(get)
    ? { kind: "count", asked: worthOf(get), given: copiesIn(give) }
    : { kind: "wants", wouldGive: worthOf(give), asked: copiesIn(get) };
}
