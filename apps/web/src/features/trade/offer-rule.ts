import { m } from "@/paraglide/messages";

export type OfferRule = "open" | "want_only" | "top_up_only";

export function offerRuleOf(openToOffers: boolean | null | undefined, hasWant: boolean): OfferRule {
  if (openToOffers !== false) return "open";
  return hasWant ? "want_only" : "top_up_only";
}

export function offerRuleText(rule: OfferRule) {
  if (rule === "open") return m.trade_offer_rule_open();
  return rule === "want_only" ? m.trade_offer_rule_want_only() : m.trade_offer_rule_top_up_only();
}

export function feedWantHolds(
  sides: readonly { role: string; copyCount: number; others: number; rules: readonly unknown[] }[],
) {
  return sides.some(
    (side) => side.role === "want" && (side.copyCount + side.others > 0 || side.rules.length > 0),
  );
}
