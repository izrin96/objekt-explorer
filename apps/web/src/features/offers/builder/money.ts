import type { AskingTotal } from "@repo/api/schemas/asking-total";
import { TOPUP_MAX, type TopupPayer } from "@repo/api/schemas/offer";
import { normalizeCurrency } from "@repo/lib/currency";

import type { RatesStatus } from "@/features/settings/use-currency";

import { totalTopupCode } from "../asking-total";
import type { TopupState, TopupValue } from "./draft";
import type { offerOnOf } from "./post-choice";

export type Fill = { amount: number; code: string };

type CurrencyStart = { currency: string; status: RatesStatus };

export type MoneyContext = {
  buying: boolean;
  fill: Fill | null;
  start: CurrencyStart;
  payerStart: TopupPayer;
};

export type MoneyView = TopupValue & {
  place: "pay" | "topup";
  following: boolean;
  asked: boolean;
  loading: boolean;
};

export function currencyStart(
  saleCurrency: string | null,
  codes: readonly string[],
  rates: RatesStatus,
  preferred: string,
): CurrencyStart {
  const code = saleCurrency === null ? null : normalizeCurrency(saleCurrency);
  if (code !== null && codes.includes(code)) return { currency: code, status: "ready" };
  if (rates === "loading") return { currency: code ?? preferred, status: "loading" };
  if (code !== null && rates === "failed") return { currency: code, status: "failed" };
  return { currency: preferred, status: "ready" };
}

export function fillOf(
  total: AskingTotal | null,
  sendable: number,
  codes: readonly string[],
): Fill | null {
  if (!total || sendable === 0 || total.counted !== sendable) return null;
  const code = totalTopupCode(total.currency, codes);
  if (code === null || total.amount <= 0 || total.amount > TOPUP_MAX) return null;
  return { amount: total.amount, code };
}

export function payerStartOf(offer: {
  gives: ReturnType<typeof offerOnOf>["gives"];
  counter: boolean;
  give: number;
  get: number;
}): TopupPayer {
  if (typeof offer.gives === "object" && offer.gives.buy) return "to";
  return offer.counter && offer.give > 0 && offer.get === 0 ? "to" : "from";
}

export function moneyView(t: TopupState, c: MoneyContext): MoneyView {
  const loading = c.start.status === "loading";
  const currency = t.chosenCurrency ?? c.start.currency;
  if (!c.buying) {
    return {
      place: "topup",
      on: t.on,
      amount: t.amount,
      currency,
      payer: t.payer ?? c.payerStart,
      following: false,
      asked: false,
      loading,
    };
  }
  const pay = { place: "pay", payer: "from", loading } as const;
  if (t.asked) {
    return { ...pay, on: false, amount: null, currency, following: false, asked: true };
  }
  if (t.edited && t.payer !== "to") {
    return { ...pay, on: true, amount: t.amount, currency, following: false, asked: false };
  }
  return {
    ...pay,
    on: true,
    amount: c.fill?.amount ?? null,
    currency: c.fill?.code ?? c.start.currency,
    following: true,
    asked: false,
  };
}

export type PayHint = "plain" | "rates_failed" | "no_rate" | "unpriced" | "partial";

export function payHint(
  total: AskingTotal | null,
  sendable: number,
  fill: Fill | null,
  saleCurrency: string | null,
  start: CurrencyStart,
): PayHint | null {
  if (sendable === 0) return null;
  if (fill) return "plain";
  if (start.status === "failed") return "rates_failed";
  if (
    saleCurrency !== null &&
    start.status === "ready" &&
    start.currency !== normalizeCurrency(saleCurrency)
  ) {
    return "no_rate";
  }
  if (!total) return "unpriced";
  return total.counted < sendable ? "partial" : "plain";
}

export function canTakeTotal(fill: Fill | null, view: MoneyView): boolean {
  if (!fill) return false;
  return !(
    view.on &&
    view.amount === fill.amount &&
    view.currency === fill.code &&
    view.payer === "from"
  );
}

export function editAmount(t: TopupState, view: MoneyView, amount: number | null): TopupState {
  if (amount === view.amount) return t;
  const emptiedPurchase = amount === null && view.place === "pay";
  return {
    ...t,
    on: !emptiedPurchase,
    amount,
    // While the rates load, the currency shown is a guess: left unset, the amount takes the real one.
    chosenCurrency: view.loading && t.chosenCurrency === null ? null : view.currency,
    payer: emptiedPurchase ? null : view.payer,
    touched: true,
    edited: true,
    asked: false,
  };
}

export function editCurrency(t: TopupState, view: MoneyView, currency: string): TopupState {
  if (currency === view.currency) return t;
  if (!view.following) return { ...t, chosenCurrency: currency };
  return { ...t, on: false, amount: null, chosenCurrency: currency, payer: null, edited: true };
}

export function pickPayer(t: TopupState, payer: TopupPayer): TopupState {
  return { ...t, payer };
}

function cleared(t: TopupState): TopupState {
  return {
    on: false,
    amount: null,
    chosenCurrency: null,
    payer: null,
    touched: false,
    near: t.near,
    edited: false,
    asked: false,
  };
}

export function takeTotal(t: TopupState, view: MoneyView, fill: Fill): TopupState {
  if (view.place === "pay") return cleared(t);
  return {
    on: true,
    amount: fill.amount,
    chosenCurrency: fill.code,
    payer: "from",
    touched: true,
    near: null,
    edited: true,
    asked: false,
  };
}

export function askPrice(t: TopupState): TopupState {
  return { ...cleared(t), asked: true };
}

export function namePrice(t: TopupState): TopupState {
  return cleared(t);
}

export function postChanged(t: TopupState): TopupState {
  if (t.asked) return { ...t, asked: false };
  if (!t.edited || t.amount !== null) return t;
  return { ...t, edited: false, chosenCurrency: null, touched: false };
}
