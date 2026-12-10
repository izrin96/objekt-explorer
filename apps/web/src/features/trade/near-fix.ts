import type { ComposerStart } from "@repo/api/schemas/trade-post";

import type { NearVerb } from "./near";

export type NearFix = "sale-list" | "open-sale" | "open-want-swaps" | "open-want-buying";

export function nearFixOf(verb: NearVerb, role: "have" | "want" | "sale"): NearFix {
  if (verb === "sell") return "sale-list";
  if (verb === "buy") return "open-want-buying";
  return role === "want" ? "open-sale" : "open-want-swaps";
}

export function nearFixStart(
  start: ComposerStart,
  fix: Exclude<NearFix, "sale-list">,
): ComposerStart {
  if (fix === "open-sale") return { ...start, kind: "sell", alsoSwap: true };
  const kind = start.kind === null || start.kind === "buy" ? "swap" : start.kind;
  return { ...start, kind, alsoPay: true };
}
