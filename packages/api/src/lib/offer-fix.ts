import {
  type CreateOfferInput,
  type OfferCancelReason,
  type OfferRefusal,
  type OfferStatus,
  OVER_OBJEKT_REASONS,
  type PartnerSet,
} from "../schemas/offer";
import { onlyKept } from "../schemas/offer-ask";
import { type AskedBefore, unwantedGives } from "./offer-recipient-rules";
import { type CreateEffect, entriesFitting, itemVerdict, type ListEntryRef } from "./offer-rules";

type FixableOffer = {
  status: OfferStatus;
  cancelReason: OfferCancelReason | null;
  fromUserId: string;
  toUserId: string;
  newest: boolean;
};

const overObjekt = (offer: Pick<FixableOffer, "status" | "cancelReason">) =>
  offer.status === "cancelled" &&
  OVER_OBJEKT_REASONS.some((reason) => reason === offer.cancelReason);

export function fixStanding(
  offer: FixableOffer,
  viewerId: string,
): "fixable" | "superseded" | null {
  const theirs =
    (offer.fromUserId === viewerId || offer.toUserId === viewerId) && overObjekt(offer);
  if (!theirs) return null;
  return offer.newest ? "fixable" : "superseded";
}

/**
 * `offers` runs newest first from the cancelled offer. No offer stores what it fixed, so one
 * cancelled over an objekt right before counts.
 */
export function partnerAnswered(
  offers: readonly (Pick<FixableOffer, "status" | "cancelReason" | "fromUserId"> & {
    parentId: number | null;
  })[],
  viewerId: string,
): boolean {
  const end = offers.findIndex((offer, at) => at > 0 && !overObjekt(offer));
  return offers
    .slice(0, end === -1 ? undefined : end)
    .some(({ fromUserId, parentId }) => fromUserId !== viewerId || parentId !== null);
}

export const mustMeetRatio = (effect: CreateEffect, fix: { meetsRatio: boolean } | null) =>
  effect === "replace" || (effect === "new" && fix?.meetsRatio !== false);

type GivenItem = { objektId: string | null; collectionSlug: string; giverId: string };

/** `partnerOffers` must include the cancelled offer when the partner sent it. */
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
  // now that they hold it, it may be off their Want
  const sentToThem = i.items.flatMap(({ objektId, giverId }) =>
    giverId === i.viewerId && objektId !== null && i.sent.has(objektId) ? [objektId] : [],
  );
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
      objektIds: new Set([...askedOfViewer.flatMap((item) => item.objektId ?? []), ...sentToThem]),
      anyCopySlugs: new Set(anyCopy.keys()),
      anyCopy,
    },
  };
}

/** Being on no post isn't enough: the post of a first offer may have been deleted since. */
export function answersPartner(i: {
  mine: boolean;
  onPost: boolean;
  asks: readonly { objektId: string | null }[];
  kept: ReadonlyMap<string, string>;
  partnerOffered: boolean;
}): boolean {
  if (!i.mine) return true;
  return (
    !i.onPost &&
    i.partnerOffered &&
    i.asks.every(({ objektId }) => objektId !== null && i.kept.has(objektId))
  );
}

export function neededGrant(
  refused: { reason: OfferRefusal; objektIds: readonly string[] },
  input: Pick<CreateOfferInput, "give" | "get">,
  grants: {
    kept: ReadonlyMap<string, string>;
    asked: AskedBefore;
    sent: ReadonlyMap<string, string>;
    meetsRatio: boolean;
  },
): boolean {
  const { reason, objektIds } = refused;
  switch (reason) {
    case "not_listed":
      return objektIds.some((id) => grants.kept.has(id));
    // these can name another ask than the kept one that caused them
    case "other_post":
    case "set_partial":
      return input.get.some(({ objektId }) => objektId !== undefined && grants.kept.has(objektId));
    case "not_wanted": {
      const gives = input.give.filter(({ objektId }) => objektIds.includes(objektId));
      return unwantedGives(gives, new Set(), grants.asked).length < gives.length;
    }
    case "not_owned":
      return objektIds.some((id) => grants.sent.has(id));
    case "below_ratio":
      return (
        !grants.meetsRatio ||
        onlyKept(
          input.get.map(({ objektId, setId }) => ({
            kept: objektId !== undefined && grants.kept.has(objektId),
            setId,
          })),
        )
      );
    default:
      return false;
  }
}

export function grantsAtLock(i: {
  fixId: number | null;
  newestId: number | null;
  openId: number | null;
  countersOpen: boolean;
  keptFrom: number | null;
  carriedFrom: number | null;
}): { keeps: boolean; carries: boolean; carriesFrom: number | null } {
  const fixed = i.fixId !== null && i.newestId === i.fixId;
  const keepsFrom = fixed ? i.fixId : i.countersOpen ? i.openId : null;
  const carriesFrom = fixed ? i.fixId : i.openId;
  return {
    keeps: keepsFrom !== null && keepsFrom === i.keptFrom,
    carries: carriesFrom !== null && carriesFrom === i.carriedFrom,
    carriesFrom,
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

type Ask = {
  collectionSlug: string;
  objektId: string | null;
  listSlug: string | null;
  kept: boolean;
};
type FixSet = Pick<PartnerSet, "id" | "listSlug"> & {
  items: readonly Pick<Ask, "collectionSlug" | "objektId">[];
};

/**
 * No offer stores which set an ask came from, so the lists of now decide. On a list that hides
 * serials the same asks can be loose copies: they stay loose when it still has that many. Asks that
 * are all kept stay loose too, or the set would be a new ask and put the fix on a post.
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
        loose.some((entry) => entry.objektId === null) ||
        left.filter((ask) => !ask.kept && same(ask)).length <= loose.length
      );
    });
  let left = [...asks];
  const whole = sets.filter((set) => {
    const rest = [...left];
    let asksNew = false;
    for (const member of set.items) {
      const at = rest.findIndex(
        (ask) =>
          ask.listSlug === set.listSlug &&
          ask.collectionSlug === member.collectionSlug &&
          ask.objektId === member.objektId,
      );
      if (at === -1) return false;
      if (!rest[at]!.kept) asksNew = true;
      rest.splice(at, 1);
    }
    if (!asksNew || enoughLoose(set)) return false;
    left = rest;
    return true;
  });
  return {
    sets: whole,
    loose: left.map((ask) => {
      const fits = fitting(ask);
      const setGone = !ask.kept && fits.length > 0 && fits.every((entry) => entry.setId !== null);
      return { ask, setGone };
    }),
  };
}
