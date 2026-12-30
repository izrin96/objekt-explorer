import type { AlsoCancelledOffer } from "@repo/api/schemas/offer";

import { m } from "@/paraglide/messages";

/** The other person of an offer, or how many offers are left unnamed. */
export type AcceptEndSlot = AlsoCancelledOffer | number;

type Fill<R> = <K extends string>(
  format: (params: Record<K, string>) => string,
  slots: Record<K, AcceptEndSlot>,
) => R;

/** The sentence for the offers an accept would cancel, its slots filled by the caller. */
export function acceptEndsLine<R>(ends: readonly AlsoCancelledOffer[], fill: Fill<R>) {
  const [first, second, ...rest] = ends;
  if (!first) return null;
  if (!second) return fill(m.offer_accept_ends_one, { name: first });
  if (rest.length === 0) return fill(m.offer_accept_ends_two, { a: first, b: second });
  return fill(m.offer_accept_ends_many, { a: first, b: second, more: rest.length });
}

export const mapSlots = <K extends string, T>(
  slots: Record<K, AcceptEndSlot>,
  to: (slot: AcceptEndSlot) => T,
) =>
  Object.fromEntries(
    Object.entries<AcceptEndSlot>(slots).map(([key, slot]) => [key, to(slot)]),
  ) as Record<K, T>;

const slotText = (slot: AcceptEndSlot) =>
  typeof slot === "number" ? m.offer_accept_ends_more({ count: slot }) : slot.partnerName;

/** {@link acceptEndsLine} as plain text, where there are no links. */
export const acceptEndsText = (ends: readonly AlsoCancelledOffer[]) =>
  acceptEndsLine(ends, (format, slots) => format(mapSlots(slots, slotText)));
