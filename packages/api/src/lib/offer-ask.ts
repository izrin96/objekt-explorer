import { normalizeCurrency } from "@repo/lib/currency";

import { type OfferAskView, TOPUP_MAX } from "../schemas/offer";
import type { AskPick, OfferAsk, PostAsks, WantRatios } from "../schemas/offer-ask";
import { anyRatioOf, entryCovering } from "./offer-entry-ratio";
import type { PartnerRow } from "./offer-recipient-rules";
import { isPartnerWants, type WantListRef } from "./offer-rules";
import { type PricedEntry, saleAsksOf } from "./offer-sale-asks";

type AskedEntry = PricedEntry & { ratio: number | null };
type Copy = { id: string; slug: string };

export type WantRatioEntry = {
  slug: string;
  ruleId: number | null;
  ratio: number | null;
  ruleRatio: number | null;
};

/** The ratios a Want gives, by collection, those of 1 left out; null when it takes no swaps. */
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
      if (ratio > 1) ratios[slug] = { ratio, count: byHand.length };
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

/** A Want that can't be read must never stop an offer from being sent. */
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

/** The Want of the post an offer is on: the row it names, else the lowest row its list leads. */
export function postWantOf(
  rows: readonly Pick<PartnerRow, "id" | "leadListId" | "wantListId">[],
  stored: number,
  namedRow: number | null,
): number | null {
  const row =
    rows.find(({ id }) => id === namedRow) ??
    rows.filter(({ leadListId }) => leadListId === stored).toSorted((a, b) => a.id - b.id)[0];
  return row?.wantListId ?? null;
}

/** The asks with what the post's own `entries` ask for each; `spare` are the copies an any ask can take. */
export function sentPicks(
  asks: readonly { collectionSlug: string; objektId?: string }[],
  entries: readonly AskedEntry[],
  spare: readonly Copy[],
): AskPick[] {
  const covering = entryCovering(entries);
  const onPost = (copy: Copy) => covering(entries[0]!.listSlug, copy);
  return asks.map(({ collectionSlug, objektId }) => {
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

/** What the post asks in: money on a sale list with a currency, else objekts. */
export function postAsksOf(entries: readonly AskedEntry[], spare: readonly Copy[]): PostAsks {
  const held = spare.map((copy) => ({ ...copy, spare: true }));
  const [prices] = Object.values(saleAsksOf(entries, held));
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

/** What the offer row keeps. Every answer passes the table's checks: a refused one would refuse the offer. */
export function askColumns(ask: OfferAsk | null): AskColumns {
  if (ask?.kind === "count") return { ...NO_ASK, askCount: ask.asked };
  if (ask?.kind !== "money" || (ask.amount ?? 0) > TOPUP_MAX) return NO_ASK;
  return {
    askCount: null,
    askAmount: ask.amount?.toFixed(2) ?? null,
    askCurrency: normalizeCurrency(ask.currency),
    askUnpriced: ask.unpriced,
  };
}

export function askView(row: AskColumns): OfferAskView | undefined {
  if (row.askCount !== null) return { kind: "count", asked: row.askCount };
  if (row.askCurrency === null || row.askUnpriced === null) return undefined;
  return {
    kind: "money",
    amount: row.askAmount,
    currency: row.askCurrency,
    unpriced: row.askUnpriced,
  };
}
