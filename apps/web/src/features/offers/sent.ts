import type { OfferItemView, OfferView } from "@repo/api/schemas/offer";

import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { HeldAction } from "./hold";

type Sides = { give: OfferItemView[]; get: OfferItemView[] };

export function allSent(offer: Sides) {
  const items = [...offer.give, ...offer.get];
  return (
    offer.give.length > 0 &&
    offer.get.length > 0 &&
    items.every((item) => item.objektId !== null && item.sentAt !== null)
  );
}

const sentOf = (items: OfferItemView[]) => items.filter((item) => item.sentAt !== null);

type Texts = { name: string; labelOf: (item: OfferItemView) => string };

const SENT_TEXT = {
  them: {
    one: { decline: m.offer_sent_them_decline, withdraw: m.offer_sent_them_withdraw },
    many: { decline: m.offer_sent_them_many_decline, withdraw: m.offer_sent_them_many_withdraw },
  },
  you: {
    one: { decline: m.offer_sent_you_decline, withdraw: m.offer_sent_you_withdraw },
    many: { decline: m.offer_sent_you_many_decline, withdraw: m.offer_sent_you_many_withdraw },
  },
};

const BOTH_TEXT = { decline: m.offer_sent_both_decline, withdraw: m.offer_sent_both_withdraw };

export function endWarning(
  offer: Sides,
  action: HeldAction,
  { name, labelOf }: Texts,
): { title: string; body: string } | null {
  const yours = sentOf(offer.give);
  const theirs = sentOf(offer.get);
  const [first, ...rest] = [...yours, ...theirs];
  if (!first) return null;
  const amount = rest.length === 0 ? "one" : "many";
  return {
    title:
      amount === "one"
        ? m.offer_sent_title_one({ objekt: labelOf(first) })
        : m.offer_sent_title_many({ count: formatCount(rest.length + 1) }),
    body:
      yours.length > 0 && theirs.length > 0
        ? BOTH_TEXT[action]({
            name,
            yours: formatCount(yours.length),
            theirs: formatCount(theirs.length),
          })
        : SENT_TEXT[yours.length > 0 ? "you" : "them"][amount][action]({ name }),
  };
}

export function endedLine(
  offer: Sides & Pick<OfferView, "status">,
  labelOf: Texts["labelOf"],
): string | null {
  if (offer.status === "open" || offer.status === "accepted") return null;
  const [first, ...rest] = [...sentOf(offer.give), ...sentOf(offer.get)];
  if (!first) return null;
  return rest.length === 0
    ? m.offer_sent_ended_one({ objekt: labelOf(first) })
    : m.offer_sent_ended_many({ count: formatCount(rest.length + 1) });
}
