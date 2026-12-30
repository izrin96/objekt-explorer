import type { AlsoCancelledOffer } from "@repo/api/schemas/offer";

import { m } from "@/paraglide/messages";

type Slots = Record<"a" | "b" | "more", string>;

export function acceptEndsText(ends: readonly AlsoCancelledOffer[], slots?: Slots): string | null {
  const [first, second, ...rest] = ends;
  if (!first) return null;
  const a = slots?.a ?? first.partnerName;
  if (!second) return m.offer_accept_ends_one({ name: a });
  const b = slots?.b ?? second.partnerName;
  if (rest.length === 0) return m.offer_accept_ends_two({ a, b });
  const more = slots?.more ?? m.offer_accept_ends_more({ count: rest.length });
  return m.offer_accept_ends_many({ a, b, more });
}
