import { type ObjektVersion, wantKey } from "@repo/lib/reprint";

import { askOf, askPart, type ListPrices, setPart, sumAsks } from "./asking-total";
import type { CandidateItem, PartnerSet, TopupPayer } from "./offer";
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

/** Asked gives take no ratio, but use up the want count before the others. */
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

/**
 * A give's number at least as good as the ratio may go by the ratio instead: a started round is
 * full, so 4 for 4 with one give marked 1 would else ask for 5.
 */
function askedOfFollowing(
  following: number,
  { give: per, get: goesFor }: PostRatio,
  own: readonly number[],
): number {
  const sorted = own.toSorted((a, b) => b - a);
  const strong = sorted.filter((takes) => takes * goesFor >= per);
  const weak = sorted.slice(strong.length);
  const askedWith = (byNumber: number) => {
    let left = following;
    let used = 0;
    for (const takes of [...strong.slice(0, byNumber), ...weak]) {
      if (left <= 0) break;
      left -= takes;
      used += 1;
    }
    return used + Math.ceil(Math.max(0, left) / per) * goesFor;
  };
  return Math.min(askedWith(0), ...strong.map((_, i) => askedWith(i + 1)));
}

function askUnderRatio(
  ratio: PostRatio,
  get: readonly AskPick[],
  sets: AskSets | undefined,
  give: Unit[] | "unknown",
): OfferAsk {
  const { loose, whole } = bySet(get, sets);
  const own = loose.filter((pick) => pick.ratio != null);
  const ownGives =
    give === "unknown"
      ? []
      : give.flatMap((unit) =>
          typeof unit.ratio === "number" ? Array<number>(unit.copies).fill(unit.ratio) : [],
        );
  if (
    get.length === 0 ||
    give === "unknown" ||
    give.some((unit) => unit.ratio === "mixed") ||
    loose.some(({ ratioVaries }) => ratioVaries) ||
    (ownGives.length > 0 && own.length + whole.length > 0)
  ) {
    return { kind: "ratio", ...ratio };
  }
  const following = loose.reduce((sum, pick) => sum + (pick.ratio == null ? pick.count : 0), 0);
  return {
    kind: "count",
    asked:
      askedOfFollowing(following, ratio, ownGives) +
      own.reduce((sum, pick) => sum + pick.count * pick.ratio!, 0) +
      whole.reduce((sum, { asks, ownRatioSum }) => sum + (asks ?? ownRatioSum), 0),
    given: copiesIn(give),
  };
}

type KeptPick = { kept?: boolean; setId?: number };

/** A fix keeps what the owner offered or already sent, whatever the post asks for it now. */
export const onlyKept = (get: readonly KeptPick[]) =>
  get.every(({ kept, setId }) => kept && setId === undefined);

export function missingUnderRatio(
  ask: OfferAsk | null,
  ratio: PostRatio | null,
  {
    get,
    topup,
  }: {
    get: readonly KeptPick[];
    topup: { amount: number | null; payer: TopupPayer } | null | undefined;
  },
): number {
  if (ratio === null || ask?.kind !== "count" || onlyKept(get)) return 0;
  if (topup?.payer === "from" && (topup.amount ?? 0) > 0) return 0;
  return Math.max(0, ask.asked - ask.given);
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
