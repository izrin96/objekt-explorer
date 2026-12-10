import type { OfferView } from "@repo/api/schemas/offer";

export function counterBlockOf(
  offer: Pick<OfferView, "status" | "mine" | "actions">,
): "muted" | "trade_blocked" | null {
  if (offer.status !== "open" || offer.mine || offer.actions.includes("counter")) return null;
  if (offer.actions.includes("accept")) return "muted";
  return offer.actions.includes("decline") ? "trade_blocked" : null;
}
