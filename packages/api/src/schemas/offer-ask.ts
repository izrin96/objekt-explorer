import { type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { askOf, askPart, type ListPrices, setPart, sumAsks } from "./asking-total";
import type { CandidateItem, PartnerSet } from "./offer";

export type AskPick = Pick<
  CandidateItem,
  "collectionSlug" | "objektId" | "ratio" | "ratioVaries"
> & { count: number; setId?: number; version?: ObjektVersion | null };

export type AskSet = Pick<PartnerSet, "size" | "price" | "asks" | "ownRatioSum">;

export type AskSets = Record<number, AskSet>;

export type WantRatios = Record<string, { ratio: number | "mixed"; wantCount?: number }>;

export function wantedKeyOf(
  record: object | null | undefined,
  slug: string,
  version: ObjektVersion | null | undefined,
): string {
  const key = wantKey(slug, version);
  return record && Object.hasOwn(record, key) ? key : slug;
}

export const givenVersion = (
  pick: Pick<CandidateItem, "reprint" | "undecided">,
): ObjektVersion | null => (pick.reprint ? "reprint" : pick.undecided ? null : "original");

export type PostAsks = { sets?: AskSets } & (
  | { kind: "have" }
  | { kind: "sale"; prices: ListPrices }
);

export type OfferAsk =
  | { kind: "count"; asked: number; given: number }
  | { kind: "wants"; wouldGive: number; asked: number }
  | {
      kind: "money";
      amount: number | null;
      currency: string;
      noSinglePrice: number;
      count: number;
    };

type Rated = { ratio?: number | null };

export const ownRatioSumOf = (members: readonly Rated[]) =>
  members.reduce((sum, { ratio }) => sum + (ratio ?? 1), 0);

export const wantsOf = ({
  size,
  asks,
  ownRatioSum,
}: Pick<AskSet, "size" | "asks" | "ownRatioSum">): number | null =>
  asks ?? (ownRatioSum > size ? ownRatioSum : null);

type Unit = { copies: number; ratio: number | "mixed" | null };

function bySet(picks: readonly AskPick[], sets: AskSets | undefined) {
  const loose: AskPick[] = [];
  const whole = new Map<number, AskSet>();
  for (const pick of picks) {
    const set = pick.setId === undefined ? undefined : sets?.[pick.setId];
    if (pick.setId === undefined || !set) loose.push(pick);
    else whole.set(pick.setId, set);
  }
  return { loose, whole: [...whole.values()] };
}

const setUnit = ({ size, asks, ownRatioSum }: AskSet): Unit =>
  asks === null && ownRatioSum <= size
    ? { copies: size, ratio: null }
    : { copies: 1, ratio: asks ?? ownRatioSum };

function getUnits(picks: readonly AskPick[], sets: AskSets | undefined): Unit[] {
  const { loose, whole } = bySet(picks, sets);
  return [
    ...loose.map(({ count, ratio, ratioVaries }): Unit => ({
      copies: count,
      ratio: ratioVaries ? "mixed" : (ratio ?? null),
    })),
    ...whole.map(setUnit),
  ];
}

function giveUnits(picks: readonly AskPick[], wants: WantRatios | null): Unit[] {
  const given = new Map<string, number>();
  for (const { collectionSlug, count, version } of picks) {
    const key = wantedKeyOf(wants, collectionSlug, version);
    given.set(key, (given.get(key) ?? 0) + count);
  }
  return [...given].flatMap(([key, copies]): Unit[] => {
    const want = wants?.[key];
    if (!want) return [{ copies, ratio: null }];
    const wanted = Math.min(copies, want.wantCount ?? copies);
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

export const askCarriesRatio = (get: readonly AskPick[], sets: AskSets | undefined) =>
  carriesRatio(getUnits(get, sets));

function moneyAsked(
  get: readonly AskPick[],
  prices: ListPrices,
  sets: AskSets | undefined,
): OfferAsk | null {
  if (get.length === 0) return null;
  const { currency } = prices;
  const { loose, whole } = bySet(get, sets);
  const total = sumAsks(
    [
      ...loose.map((pick) =>
        askPart(askOf(prices, pick) ?? { unpriced: true }, pick.count, currency),
      ),
      ...whole.map((set) => setPart(set, currency)),
    ],
    currency,
  );
  return {
    kind: "money",
    amount: total.counted === 0 ? null : total.amount,
    currency,
    noSinglePrice: total.count - total.counted,
    count: total.count,
  };
}

export function askOfPicks(i: {
  get: readonly AskPick[];
  give: readonly AskPick[];
  asks: PostAsks;
  wants: WantRatios | "unknown" | null;
}): OfferAsk | null {
  if (i.asks.kind === "sale") return moneyAsked(i.get, i.asks.prices, i.asks.sets);
  if (i.wants === "unknown") return null;
  const get = getUnits(i.get, i.asks.sets);
  const give = giveUnits(i.give, i.wants);
  if ([...get, ...give].some((unit) => unit.ratio === "mixed")) return null;
  if (carriesRatio(get) === carriesRatio(give)) return null;
  return carriesRatio(get)
    ? { kind: "count", asked: worthOf(get), given: copiesIn(give) }
    : { kind: "wants", wouldGive: worthOf(give), asked: copiesIn(get) };
}
