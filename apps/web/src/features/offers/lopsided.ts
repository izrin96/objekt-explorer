import type { Payer } from "./next-step";

const LOPSIDED_RATIO = 5;

export function isLopsided(offer: { give: readonly unknown[]; get: readonly unknown[] }) {
  const { give, get } = offer;
  return (
    give.length > 0 &&
    get.length > 0 &&
    Math.max(give.length, get.length) >= LOPSIDED_RATIO * Math.min(give.length, get.length)
  );
}

export function bringsNothing(offer: { get: readonly unknown[]; topup: { payer: Payer } | null }) {
  return offer.get.length === 0 && offer.topup?.payer !== "them";
}
