import { normalizeCurrency } from "@repo/lib/currency";
import type { ObjektVersion } from "@repo/lib/reprint";

import { type OfferAskView, TOPUP_MAX } from "../schemas/offer";
import {
  type AskPick,
  type AskSets,
  type OfferAsk,
  ownRatioSumOf,
  type PostAsks,
  type WantRatios,
} from "../schemas/offer-ask";
import {
  type ListPost,
  listRatioInForce,
  type PostRatio,
  postRatioOf,
  type RatioPostRow,
  shownRatio,
} from "../schemas/trade-ratio";
import type { SetRow } from "./list-sets";
import { anyRatioOf, type Copy, entryCovering } from "./offer-entry-ratio";
import type { PartnerRow } from "./offer-recipient-rules";
import { isPartnerWants, keyedWants, type WantListRef } from "./offer-rules";
import { type PricedEntry, saleAsksOf } from "./offer-sale-asks";

type AskedEntry = PricedEntry & { ratio: number | null };

export type WantRatioEntry = {
  slug: string;
  ruleId: number | null;
  ratio: number | null;
  ruleRatio: number | null;
  version?: ObjektVersion | null;
};

/** A post with a ratio stands in for the entries that set none, so there only own ratios are told. */
export function wantRatiosOf(
  list: { matchHave: boolean; ratio: number | null; post: ListPost },
  entries: readonly WantRatioEntry[],
): WantRatios | null {
  if (!list.matchHave) return null;
  const follow = list.post?.onTrade ? shownRatio(list.post.says) : null;
  const unset = follow ? null : (listRatioInForce(list.ratio, list.post) ?? 1);
  const told = (ratio: number | null) => ratio !== null && (follow !== null || ratio > 1);
  const ratios: WantRatios = {};
  for (const [key, own] of Map.groupBy(keyedWants(entries), (entry) => entry.key)) {
    const byHand = own.filter((entry) => entry.ruleId === null);
    if (byHand.length > 0) {
      const set = byHand.flatMap((entry) => entry.ratio ?? unset ?? []);
      const ratio = set.length > 0 ? Math.max(...set) : null;
      if (told(ratio)) ratios[key] = { ratio: ratio!, wantCount: byHand.length };
      continue;
    }
    const [ratio = null, ...others] = new Set(own.map((entry) => entry.ruleRatio ?? unset));
    if (others.length > 0) ratios[key] = { ratio: "mixed" };
    else if (told(ratio)) ratios[key] = { ratio: ratio! };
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

export function offerRowOf<R extends Pick<PartnerRow, "id" | "leadListId">>(
  rows: readonly R[],
  stored: number,
  namedRow: number | null,
): R | undefined {
  const leading = rows.filter(({ leadListId }) => leadListId === stored);
  return leading.find(({ id }) => id === namedRow) ?? leading.toSorted((a, b) => a.id - b.id)[0];
}

export const rowRatio = (row: RatioPostRow | undefined): PostRatio | null =>
  row ? shownRatio(postRatioOf(row, row.leadType)) : null;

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
  asks: readonly { collectionSlug: string; objektId?: string; setId?: number; kept?: boolean }[],
  listSlug: string,
  loose: readonly AskedEntry[],
  spare: readonly Copy[],
  setIdByAsk: readonly (number | null)[] = [],
): AskPick[] {
  const covering = entryCovering(loose);
  const onPost = (copy: Copy) => covering(listSlug, copy);
  // the builder names no set for a kept objekt, so one alone doesn't ask for the rest of its set
  const askedSets = new Set(
    setIdByAsk.filter((_, at) => !asks[at]?.kept || asks[at].setId !== undefined),
  );
  return asks.map(({ collectionSlug, objektId, kept }, at) => {
    const setId = setIdByAsk[at] ?? null;
    if (setId !== null && askedSets.has(setId)) {
      return { collectionSlug, objektId: objektId ?? null, count: 1, setId };
    }
    const copies =
      objektId === undefined
        ? spare.filter((copy) => copy.slug === collectionSlug)
        : [{ id: objektId, slug: collectionSlug }];
    return {
      collectionSlug,
      objektId: objektId ?? null,
      count: 1,
      // their own offer set a kept one's terms, as in the builder
      ...(!kept && anyRatioOf(onPost, copies)),
    };
  });
}

export function postAsksOf(
  loose: readonly AskedEntry[],
  spare: readonly Copy[],
  members: readonly AskedEntry[] = [],
  ratio: PostRatio | null = null,
): PostAsks {
  const held = spare.map((copy) => ({ ...copy, spare: true }));
  const [prices] = Object.values(saleAsksOf(loose, held, members));
  return prices ? { kind: "sale", prices } : { kind: "have", ratio };
}

export const NO_ASK = {
  askCount: null,
  askAmount: null,
  askCurrency: null,
  askUnpriced: null,
  askRatioGive: null,
  askRatioGet: null,
};

export type AskColumns = {
  askCount: number | null;
  askAmount: string | null;
  askCurrency: string | null;
  askUnpriced: number | null;
  askRatioGive: number | null;
  askRatioGet: number | null;
};

export function askColumns(ask: OfferAsk | null): AskColumns {
  if (ask?.kind === "count") return { ...NO_ASK, askCount: ask.asked };
  if (ask?.kind === "ratio") return { ...NO_ASK, askRatioGive: ask.give, askRatioGet: ask.get };
  if (ask?.kind !== "money") return NO_ASK;
  if (ask.amount !== null && (ask.amount < 0 || ask.amount > TOPUP_MAX)) return NO_ASK;
  return {
    ...NO_ASK,
    askAmount: ask.amount?.toFixed(2) ?? null,
    askCurrency: normalizeCurrency(ask.currency),
    askUnpriced: ask.noSinglePrice,
  };
}

export function askView(row: AskColumns): { ask?: OfferAskView; askRatio?: PostRatio } {
  if (row.askCount !== null) return { ask: { kind: "count", asked: row.askCount } };
  if (row.askRatioGive !== null && row.askRatioGet !== null) {
    return { askRatio: { give: row.askRatioGive, get: row.askRatioGet } };
  }
  if (row.askCurrency === null || row.askUnpriced === null) return {};
  return {
    ask: {
      kind: "money",
      amount: row.askAmount,
      currency: row.askCurrency,
      noSinglePrice: row.askUnpriced,
    },
  };
}
