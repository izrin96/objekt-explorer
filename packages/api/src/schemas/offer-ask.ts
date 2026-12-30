import { type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { askOf, askPart, type ListPrices, setPart, sumAsks } from "./asking-total";
import type { CandidateItem, PartnerSet } from "./offer";
import type { PostRatio } from "./trade-ratio";

export type AskPick = Pick<
  CandidateItem,
  "collectionSlug" | "objektId" | "ratio" | "ratioVaries"
> & {
  count: number;
  setId?: number;
  version?: ObjektVersion | null;
  /** a give the partner asked for: their own offer set its terms, so it takes no ratio */
  asked?: boolean;
};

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

export type PostAsks = { sets?: AskSets } &
  /** `ratio` is the post's own; the picks then carry only their own */
  ({ kind: "have"; ratio: PostRatio | null } | { kind: "sale"; prices: ListPrices });

export type OfferAsk =
  | { kind: "count"; asked: number; given: number }
  | { kind: "wants"; wouldGive: number; asked: number }
  | { kind: "ratio"; give: number; get: number }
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

type Give = Pick<AskPick, "collectionSlug" | "version" | "asked"> & { count: number };

/** The gives the Want has at a ratio, each with its copies the want count covers, asked ones first. */
export function giveRatios<G extends Give>(
  gives: readonly G[],
  wants: WantRatios | null,
): Map<G, { copies: number; ratio: number | "mixed" }> {
  const given = new Map<string, number>();
  const covered = new Map<G, { copies: number; ratio: number | "mixed" }>();
  for (const give of [
    ...gives.filter(({ asked }) => asked),
    ...gives.filter(({ asked }) => !asked),
  ]) {
    const key = wantedKeyOf(wants, give.collectionSlug, give.version);
    const want = wants?.[key];
    if (!want) continue;
    const before = given.get(key) ?? 0;
    given.set(key, before + give.count);
    const copies = Math.min(give.count, (want.wantCount ?? Infinity) - before);
    if (copies > 0 && !give.asked) covered.set(give, { copies, ratio: want.ratio });
  }
  return covered;
}

function giveUnits(picks: readonly AskPick[], wants: WantRatios | null): Unit[] {
  const covered = giveRatios(picks, wants);
  return picks.flatMap((pick): Unit[] => {
    const at = covered.get(pick);
    return at
      ? [at, { copies: pick.count - at.copies, ratio: null }]
      : [{ copies: pick.count, ratio: null }];
  });
}

type AskedGive = { objektId: string | null; collectionSlug: string; count?: number };

export type Asked = { ids: ReadonlySet<string>; anyCopy: ReadonlyMap<string, number> };

/** The gives the partner's own offers asked for, by objekt or as any copy. */
export function askedGives<G extends AskedGive>(gives: readonly G[], asked: Asked): Set<G> {
  const open = new Map(asked.anyCopy);
  const found = new Set<G>();
  for (const give of gives) {
    const { objektId, collectionSlug, count = 1 } = give;
    if (objektId === null || !asked.ids.has(objektId)) {
      const left = open.get(collectionSlug) ?? 0;
      if (left === 0) continue;
      open.set(collectionSlug, Math.max(0, left - count));
    }
    found.add(give);
  }
  return found;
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

function askUnderRatio(
  { give: per, get: goesFor }: PostRatio,
  get: readonly AskPick[],
  sets: AskSets | undefined,
  give: Unit[] | "unknown",
): OfferAsk | null {
  const { loose, whole } = bySet(get, sets);
  if (whole.length > 0 && loose.length === 0 && whole.every((set) => wantsOf(set) === null))
    return null;
  const own = loose.filter(({ ratio }) => ratio != null);
  const following = loose
    .filter(({ ratio }) => ratio == null)
    .reduce((sum, { count }) => sum + count, 0);
  if (
    get.length === 0 ||
    give === "unknown" ||
    give.some(({ ratio }) => ratio !== null) ||
    loose.some(({ ratioVaries }) => ratioVaries) ||
    following % per !== 0
  ) {
    return { kind: "ratio", give: per, get: goesFor };
  }
  return {
    kind: "count",
    asked:
      (following / per) * goesFor +
      own.reduce((sum, { count, ratio }) => sum + count * ratio!, 0) +
      whole.reduce((sum, { asks, ownRatioSum }) => sum + (asks ?? ownRatioSum), 0),
    given: copiesIn(give),
  };
}

export function askOfPicks(i: {
  get: readonly AskPick[];
  give: readonly AskPick[];
  asks: PostAsks;
  wants: WantRatios | "unknown" | null;
}): OfferAsk | null {
  if (i.asks.kind === "sale") return moneyAsked(i.get, i.asks.prices, i.asks.sets);
  if (i.asks.ratio) {
    const give = i.wants === "unknown" ? i.wants : giveUnits(i.give, i.wants);
    return askUnderRatio(i.asks.ratio, i.get, i.asks.sets, give);
  }
  if (i.wants === "unknown") return null;
  const get = getUnits(i.get, i.asks.sets);
  const give = giveUnits(i.give, i.wants);
  if ([...get, ...give].some((unit) => unit.ratio === "mixed")) return null;
  if (carriesRatio(get) === carriesRatio(give)) return null;
  return carriesRatio(get)
    ? { kind: "count", asked: worthOf(get), given: copiesIn(give) }
    : { kind: "wants", wouldGive: worthOf(give), asked: copiesIn(get) };
}
