import {
  type OfferCancelReason,
  type OfferStatus,
  OVER_OBJEKT_REASONS,
  type PartnerSet,
} from "../schemas/offer";
import type { AskedBefore } from "./offer-recipient-rules";
import { entriesFitting, itemVerdict, type ListEntryRef } from "./offer-rules";

type FixableOffer = {
  status: OfferStatus;
  cancelReason: OfferCancelReason | null;
  fromUserId: string;
  toUserId: string;
  newest: boolean;
};

export function canFix(offer: FixableOffer, viewerId: string): boolean {
  return (
    (offer.fromUserId === viewerId || offer.toUserId === viewerId) &&
    offer.status === "cancelled" &&
    OVER_OBJEKT_REASONS.some((reason) => reason === offer.cancelReason) &&
    offer.newest
  );
}

type GivenItem = { objektId: string | null; collectionSlug: string; giverId: string };

/**
 * `partnerOffers` are the items of every offer the partner sent in the conversation, the cancelled
 * one included when it is theirs; `sent` the objekts that reached the other party while it was open.
 */
export function fixGrants(i: {
  viewerId: string;
  items: readonly GivenItem[];
  partnerOffers: readonly (GivenItem & { offerId: number })[];
  sent: ReadonlyMap<string, string>;
}): { kept: Map<string, string>; asked: AskedBefore & { anyCopy: Map<string, number> } } {
  const putUp = new Set(
    i.partnerOffers.flatMap((item) => (item.giverId === i.viewerId ? [] : (item.objektId ?? []))),
  );
  const kept = new Map(
    i.items.flatMap(({ objektId, collectionSlug, giverId }) =>
      giverId !== i.viewerId && objektId !== null && (putUp.has(objektId) || i.sent.has(objektId))
        ? [[objektId, collectionSlug] as const]
        : [],
    ),
  );
  const askedOfViewer = i.partnerOffers.filter((item) => item.giverId === i.viewerId);
  const anyCopy = new Map<string, number>();
  for (const own of Map.groupBy(askedOfViewer, (item) => item.offerId).values()) {
    const counts = new Map<string, number>();
    for (const { objektId, collectionSlug } of own) {
      if (objektId === null) counts.set(collectionSlug, (counts.get(collectionSlug) ?? 0) + 1);
    }
    for (const [slug, n] of counts) anyCopy.set(slug, Math.max(anyCopy.get(slug) ?? 0, n));
  }
  return {
    kept,
    asked: {
      objektIds: new Set(askedOfViewer.flatMap((item) => item.objektId ?? [])),
      anyCopySlugs: new Set(anyCopy.keys()),
      anyCopy,
    },
  };
}

export function cannotGo(
  items: readonly GivenItem[],
  live: {
    found: ReadonlyMap<string, { owner: string; slug: string; transferable: boolean }>;
    holdersOf: (giverId: string) => ReadonlySet<string>;
    reserved: ReadonlySet<string>;
    sent: ReadonlyMap<string, string>;
  },
): Set<string> {
  return new Set(
    items.flatMap(({ objektId, collectionSlug, giverId }) => {
      if (objektId === null || live.sent.has(objektId)) return [];
      const objekt = live.found.get(objektId);
      const verdict = itemVerdict(
        objekt?.slug === collectionSlug ? objekt : undefined,
        live.holdersOf(giverId),
        live.reserved.has(objektId),
      );
      return verdict === "ok" ? [] : [objektId];
    }),
  );
}

type Ask = { collectionSlug: string; objektId: string | null; listSlug: string | null };
type FixSet = Pick<PartnerSet, "id" | "listSlug"> & {
  items: readonly Pick<Ask, "collectionSlug" | "objektId">[];
};

/**
 * No offer keeps which set an ask came from, so it is worked out from the lists as they are now.
 * On a list that hides serials the same asks can be loose copies: they stay loose when the list
 * still has that many.
 */
export function setsInFix<A extends Ask, S extends FixSet>(
  asks: readonly A[],
  entries: readonly (ListEntryRef & { setId: number | null })[],
  sets: readonly S[],
): { sets: S[]; loose: { ask: A; setGone: boolean }[] } {
  const fitting = (ask: Ask) =>
    entriesFitting(
      { collectionSlug: ask.collectionSlug, objektId: ask.objektId ?? undefined },
      entries.filter((entry) => entry.listSlug === ask.listSlug),
    );
  const enoughLoose = (set: S) =>
    set.items.every(({ objektId, collectionSlug }) => {
      if (objektId !== null) return false;
      const same = (row: { listSlug: string | null; collectionSlug: string }) =>
        row.listSlug === set.listSlug && row.collectionSlug === collectionSlug;
      const loose = entries.filter((entry) => entry.setId === null && same(entry));
      return (
        loose.some((entry) => entry.objektId === null) || left.filter(same).length <= loose.length
      );
    });
  let left = [...asks];
  const whole = sets.filter((set) => {
    const rest = [...left];
    for (const member of set.items) {
      const at = rest.findIndex(
        (ask) =>
          ask.listSlug === set.listSlug &&
          ask.collectionSlug === member.collectionSlug &&
          ask.objektId === member.objektId,
      );
      if (at === -1) return false;
      rest.splice(at, 1);
    }
    if (enoughLoose(set)) return false;
    left = rest;
    return true;
  });
  return {
    sets: whole,
    loose: left.map((ask) => {
      const fits = fitting(ask);
      return { ask, setGone: fits.length > 0 && fits.every((entry) => entry.setId !== null) };
    }),
  };
}
