import { m } from "@/paraglide/messages";

/** What a post says about the gives it takes: the Want item while open, else a closed post's line. */
export type OfferRule = "open" | "want_only" | "top_up_only";

/**
 * The post's offer rule, by `web-trade-browse` Offer rule shown on a post. `openToOffers` absent
 * (a server from before the item) reads as open; a closed post without a want list holding
 * something takes only a top-up.
 */
export function offerRuleOf(openToOffers: boolean | null | undefined, hasWant: boolean): OfferRule {
  if (openToOffers !== false) return "open";
  return hasWant ? "want_only" : "top_up_only";
}

/** The rule as the post block and Your posts word it. */
export function offerRuleText(rule: OfferRule) {
  if (rule === "open") return m.trade_offer_rule_open();
  return rule === "want_only" ? m.trade_offer_rule_want_only() : m.trade_offer_rule_top_up_only();
}

/** Whether a feed post's Want holds something: a want side with objekts or rules, on Trade. */
export function feedWantHolds(
  sides: readonly { role: string; copyCount: number; others: number; rules: readonly unknown[] }[],
) {
  return sides.some(
    (side) => side.role === "want" && (side.copyCount + side.others > 0 || side.rules.length > 0),
  );
}
