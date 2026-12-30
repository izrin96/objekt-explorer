import type { GoneObjekt, OfferPayload, OfferSide, ShownCopy } from "../schemas/offer";

export type OfferRef = { id: number; conversationId: number; fromUserId: string; toUserId: string };

/** An item that ended its offer; `side` is the offer creator's. */
export type GoneItem = {
  id: number;
  offerId: number;
  side: OfferSide;
  collectionSlug: string;
  objektId: string;
};

/** For each person whose objekts ended the offer, the first in the offer's order and how many more. */
function goneFor(
  items: readonly GoneItem[],
  fromYou: OfferSide,
  copyOf: (id: string) => ShownCopy,
) {
  const of = (byYou: boolean): GoneObjekt[] => {
    const [first, ...rest] = items.filter((item) => (item.side === fromYou) === byYou);
    if (!first) return [];
    const { serial, estimated, reprint } = copyOf(first.objektId);
    return [
      {
        byYou,
        collectionSlug: first.collectionSlug,
        serial,
        serialEstimated: estimated,
        ...(reprint && { reprint }),
        more: rest.length,
      },
    ];
  };
  return [...of(true), ...of(false)];
}

export function offerNotes(
  offers: OfferRef[],
  event: OfferPayload["event"],
  reason: OfferPayload["reason"],
  name: (userId: string) => { userId: string; name: string },
  gone: { items: readonly GoneItem[]; copyOf: (id: string) => ShownCopy } | null = null,
) {
  const byOffer = Map.groupBy(
    (gone?.items ?? []).toSorted((a, b) => a.id - b.id),
    (item) => item.offerId,
  );
  return offers.flatMap((o) =>
    (
      [
        [o.fromUserId, o.toUserId, "give"],
        [o.toUserId, o.fromUserId, "get"],
      ] as const
    ).map(([userId, other, fromYou]) => {
      const went = gone ? goneFor(byOffer.get(o.id) ?? [], fromYou, gone.copyOf) : [];
      return {
        type: "offer" as const,
        userId,
        payload: {
          offerId: o.id,
          conversationId: o.conversationId,
          tradeId: null,
          event,
          reason,
          partner: name(other),
          ...(went.length > 0 && { gone: went }),
        },
      };
    }),
  );
}
