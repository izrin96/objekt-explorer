import { centsShown } from "@repo/api/schemas/asking-total";
import type { OfferView } from "@repo/api/schemas/offer";
import { missingUnderRatio, type OfferAsk } from "@repo/api/schemas/offer-ask";
import type { PostRatio } from "@repo/api/schemas/trade-ratio";
import { normalizeCurrency } from "@repo/lib/currency";

import { formatCurrency } from "@/features/settings/currency-format";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { MoneyView } from "./builder/money";
import type { OfferSide } from "./pick";

const shownPair = ({ give, get }: PostRatio) => ({
  give: formatCount(give),
  get: formatCount(get),
});

export const postAsksText = (ratio: PostRatio): string =>
  ratio.give === 1
    ? m.offer_post_asks_each({ get: formatCount(ratio.get) })
    : m.offer_post_asks_any(shownPair(ratio));

type Topup = Pick<MoneyView, "on" | "amount" | "payer">;

const paidBy = (topup: Topup) => (topup.on && (topup.amount ?? 0) > 0 ? topup.payer : null);

export const givesNothing = (d: {
  picks: Record<OfferSide, number>;
  topup: Topup;
  buying: boolean;
  /** a held ratio's own line already says what to give */
  heldRatio: boolean;
}) =>
  d.picks.get > 0 && d.picks.give === 0 && paidBy(d.topup) !== "from" && !d.buying && !d.heldRatio;

export type AskLines = Record<OfferSide, string | null>;

export function builderAskText(
  ask: OfferAsk | null,
  {
    topup,
    picks,
    named,
    below = false,
  }: {
    topup: Topup;
    picks: Record<OfferSide, number>;
    named: { name: string; ratio: number } | null;
    /** the line above Send already says what is missing */
    below?: boolean;
  },
): AskLines {
  const lines: AskLines = {
    give: named
      ? m.offer_ask_they_give_named({ name: named.name, count: formatCount(named.ratio) })
      : null,
    get: null,
  };
  if (ask === null || ask.kind === "money" || ask.kind === "ratio") return lines;
  const payer = paidBy(topup);
  if (ask.kind === "count") {
    if (below) return lines;
    const theyAsk = picks.get === 1 ? m.offer_ask_they_ask_one : m.offer_ask_they_ask;
    const first = theyAsk({ count: formatCount(ask.asked) });
    if (ask.given === 0 && payer !== "from") return { ...lines, get: first };
    const count = formatCount(ask.given);
    const second =
      payer === "to"
        ? m.offer_ask_you_give_they_pay({ count })
        : payer !== "from"
          ? m.offer_ask_you_give({ count })
          : ask.given === 0
            ? m.offer_ask_you_give_only_topup()
            : m.offer_ask_you_give_topup({ count });
    return { ...lines, get: m.offer_ask_line({ first, second }) };
  }
  const theyGive = picks.give === 1 ? m.offer_ask_they_give_one : m.offer_ask_they_give;
  const count = formatCount(ask.asked);
  const second =
    payer === "from"
      ? m.offer_ask_you_ask_you_pay({ count })
      : payer !== "to"
        ? m.offer_ask_you_ask({ count })
        : ask.asked === 0
          ? m.offer_ask_you_ask_only_topup()
          : m.offer_ask_you_ask_topup({ count });
  const first = theyGive({ count: formatCount(ask.wouldGive) });
  return { ...lines, give: m.offer_ask_line({ first, second }) };
}

export function belowRatioOf(
  ask: OfferAsk | null,
  ratio: PostRatio | null,
  {
    get,
    topup,
  }: {
    get: Parameters<typeof missingUnderRatio>[2]["get"];
    topup: Topup | null;
  },
): { missing: number; line: string } | null {
  const missing = missingUnderRatio(ask, ratio, { get, topup: topup?.on ? topup : null });
  if (ask?.kind !== "count" || missing === 0) return null;
  const line = m.offer_below_ratio_hint({
    asked: formatCount(ask.asked),
    missing: formatCount(missing),
  });
  return { missing, line };
}

export function cardAskText({
  ask,
  askRatio,
  give,
  get,
  topup,
}: Pick<OfferView, "ask" | "askRatio" | "give" | "get" | "topup">): string | null {
  if (askRatio) return m.offer_asked_any(shownPair(askRatio));
  if (!ask) return null;
  if (ask.kind === "count") {
    const asked = give.length === 1 ? m.offer_asked_for_one : m.offer_asked_for;
    const count = formatCount(get.length);
    const second = !topup
      ? m.offer_asked_they_give({ count })
      : topup.payer === "you"
        ? m.offer_asked_they_give_want_topup({ count })
        : get.length === 0
          ? m.offer_asked_they_give_only_topup()
          : m.offer_asked_they_give_topup({ count });
    const first = asked({ count: formatCount(ask.asked) });
    return m.offer_ask_line({ first, second });
  }
  if (get.length === 0 && !topup) return null;
  const money = (amount: number) => formatCurrency(amount, ask.currency);
  if (ask.noSinglePrice > 0) {
    if (ask.amount !== null) {
      return m.offer_asked_price_partial({
        count: formatCount(ask.noSinglePrice),
        total: formatCount(give.length),
        amount: money(Number(ask.amount)),
      });
    }
    return give.length === 1 ? m.offer_asked_price_none_one() : m.offer_asked_price_none();
  }
  if (ask.amount === null) return null;
  const total = money(Number(ask.amount));
  if (
    get.length > 0 ||
    topup?.payer !== "them" ||
    normalizeCurrency(topup.currency) !== normalizeCurrency(ask.currency)
  ) {
    return m.offer_asked_price({ total });
  }
  const shown = (amount: string) => centsShown(Number(amount), ask.currency);
  const over = shown(topup.amount) - shown(ask.amount);
  if (over === 0) return m.offer_asked_price_match();
  const difference = money(Math.abs(over) / 100);
  return over < 0
    ? m.offer_asked_price_below({ difference, total })
    : m.offer_asked_price_above({ difference, total });
}
