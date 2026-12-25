import { normalizeCurrency } from "@repo/lib/currency";

import { type OfferAskView, TOPUP_MAX } from "../schemas/offer";
import type {
  AskPick,
  AskSet,
  AskSets,
  OfferAsk,
  PostAsks,
  WantRatios,
} from "../schemas/offer-ask";
import type { SetRow } from "./list-sets";
import { anyRatioOf, type Copy, entryCovering } from "./offer-entry-ratio";
import type { PartnerRow } from "./offer-recipient-rules";
import { isPartnerWants, type WantListRef } from "./offer-rules";
import { type PricedEntry, saleAsksOf } from "./offer-sale-asks";

type AskedEntry = PricedEntry & { ratio: number | null };

export type WantRatioEntry = {
  slug: string;
  ruleId: number | null;
  ratio: number | null;
  ruleRatio: number | null;
};

export function wantRatiosOf(
  list: { matchHave: boolean; ratio: number | null },
  entries: readonly WantRatioEntry[],
): WantRatios | null {
  if (!list.matchHave) return null;
  const ratios: WantRatios = {};
  for (const [slug, own] of Map.groupBy(entries, (entry) => entry.slug)) {
    const byHand = own.filter((entry) => entry.ruleId === null);
    if (byHand.length > 0) {
      const ratio = Math.max(...byHand.map((entry) => entry.ratio ?? list.ratio ?? 1));
      if (ratio > 1) ratios[slug] = { ratio, wantCount: byHand.length };
      continue;
    }
    const [ratio, ...others] = new Set(own.map((entry) => entry.ruleRatio ?? list.ratio ?? 1));
    if (others.length > 0) ratios[slug] = { ratio: "mixed" };
    else if (ratio! > 1) ratios[slug] = { ratio: ratio! };
  }
  return ratios;
}

export function partnerWantRatios(
  partnerId: string,
  wantList: {
    list: (WantListRef & Parameters<typeof wantRatiosOf>[0]) | null;
    entries: readonly WantRatioEntry[];
  } | null,
  slugs: Iterable<string>,
): WantRatios | undefined {
  if (!wantList?.list || !isPartnerWants(partnerId, wantList.list)) return undefined;
  const here = new Set(slugs);
  const entries = wantList.entries.filter((entry) => here.has(entry.slug));
  return wantRatiosOf(wantList.list, entries) ?? undefined;
}

export async function wantsOrUnknown(
  read: Promise<WantRatios | null>,
): Promise<WantRatios | "unknown" | null> {
  try {
    return await read;
  } catch (error) {
    console.error("[createOffer] want ratios could not be read", error);
    return "unknown";
  }
}

export function postWantOf(
  rows: readonly Pick<PartnerRow, "id" | "leadListId" | "wantListId">[],
  stored: number,
  namedRow: number | null,
): number | null {
  const leading = rows.filter(({ leadListId }) => leadListId === stored);
  const row =
    leading.find(({ id }) => id === namedRow) ?? leading.toSorted((a, b) => a.id - b.id)[0];
  return row?.wantListId ?? null;
}

type Rated = { ratio?: number | null };

export const ownRatioSumOf = (members: readonly Rated[]) =>
  members.reduce((sum, { ratio }) => sum + (ratio ?? 1), 0);

export const wantsOf = ({
  size,
  asks,
  ownRatioSum,
}: Pick<AskSet, "size" | "asks" | "ownRatioSum">): number | null =>
  asks ?? (ownRatioSum > size ? ownRatioSum : null);

export function askSetsOf(
  sets: readonly SetRow[],
  members: readonly { setId: number | null; ratio: number | null }[],
): AskSets {
  const own = Map.groupBy(members, (member) => member.setId);
  return Object.fromEntries(
    sets.map(({ id, size, price, asks }) => [
      id,
      { size, price, asks, ownRatioSum: ownRatioSumOf(own.get(id) ?? []) },
    ]),
  );
}

export function sentPicks(
  asks: readonly { collectionSlug: string; objektId?: string }[],
  listSlug: string,
  loose: readonly AskedEntry[],
  spare: readonly Copy[],
  setIdByAsk: readonly (number | null)[] = [],
): AskPick[] {
  const covering = entryCovering(loose);
  const onPost = (copy: Copy) => covering(listSlug, copy);
  return asks.map(({ collectionSlug, objektId }, at) => {
    const setId = setIdByAsk[at] ?? null;
    if (setId !== null) return { collectionSlug, objektId: objektId ?? null, count: 1, setId };
    const copies =
      objektId === undefined
        ? spare.filter((copy) => copy.slug === collectionSlug)
        : [{ id: objektId, slug: collectionSlug }];
    return {
      collectionSlug,
      objektId: objektId ?? null,
      count: 1,
      ...anyRatioOf(onPost, copies),
    };
  });
}

export function postAsksOf(
  loose: readonly AskedEntry[],
  spare: readonly Copy[],
  members: readonly AskedEntry[] = [],
): PostAsks {
  const held = spare.map((copy) => ({ ...copy, spare: true }));
  const [prices] = Object.values(saleAsksOf(loose, held, members));
  return prices ? { kind: "sale", prices } : { kind: "have" };
}

export const NO_ASK = {
  askCount: null,
  askAmount: null,
  askCurrency: null,
  askUnpriced: null,
};

export type AskColumns = {
  askCount: number | null;
  askAmount: string | null;
  askCurrency: string | null;
  askUnpriced: number | null;
};

export function askColumns(ask: OfferAsk | null): AskColumns {
  if (ask?.kind === "count") return { ...NO_ASK, askCount: ask.asked };
  if (ask?.kind !== "money") return NO_ASK;
  if (ask.amount !== null && (ask.amount < 0 || ask.amount > TOPUP_MAX)) return NO_ASK;
  return {
    askCount: null,
    askAmount: ask.amount?.toFixed(2) ?? null,
    askCurrency: normalizeCurrency(ask.currency),
    askUnpriced: ask.noSinglePrice,
  };
}

export function askView(row: AskColumns): OfferAskView | undefined {
  if (row.askCount !== null) return { kind: "count", asked: row.askCount };
  if (row.askCurrency === null || row.askUnpriced === null) return undefined;
  return {
    kind: "money",
    amount: row.askAmount,
    currency: row.askCurrency,
    noSinglePrice: row.askUnpriced,
  };
}
