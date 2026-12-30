import { itemLabel } from "@/features/offers/format";
import type { Collections, OfferSide } from "@/features/offers/pick";
import { joinList } from "@/lib/text";
import { m } from "@/paraglide/messages";

import type { TopupValue } from "./draft";
import type { OfferFix, OfferPrefill } from "./types";

export function emptySideText(
  side: OfferSide,
  now: { give: number; get: number; topup: Pick<TopupValue, "on" | "amount" | "payer"> },
  had: OfferFix["had"],
): string | null {
  const { on, amount, payer } = now.topup;
  const pays = on && amount !== null && amount > 0 ? payer : null;
  const gives = now.give > 0 || pays === "from";
  const gets = now.get > 0 || pays === "to";
  if (side === "give") return gets && !gives && had.give ? m.offer_fix_give_nothing() : null;
  return gives && !gets && had.get ? m.offer_fix_get_nothing() : null;
}

export function leftOutText(leftOut: OfferFix["leftOut"], collections: Collections) {
  if (leftOut.length === 0) return null;
  return m.offer_fix_left_out({
    objekts: joinList(leftOut.map((item) => itemLabel(item, collections))),
  });
}

export function sameMoneyText(
  fix: Pick<OfferFix, "leftOut"> | undefined,
  before: OfferPrefill["topup"],
  now: TopupValue,
) {
  const same =
    now.on &&
    now.amount === before?.amount &&
    now.currency === before.currency &&
    now.payer === before.payer;
  return fix && fix.leftOut.length > 0 && same ? m.offer_fix_same_money() : null;
}
