import { db } from "@repo/db";
import { lists } from "@repo/db/schema";
import { and, eq, inArray } from "drizzle-orm";

import { cannotGo, setsInFix } from "../../lib/offer-fix";
import { unique } from "../../lib/unique";
import type { OfferItemView } from "../../schemas/offer";
import { chatSafety } from "../chat";
import { askableOnTrade } from "../trade/lists";
import { allowedEntries, refuseOffer, reservedIds } from "./core";
import { cancelledOffer, grantsOf } from "./fix-grants";
import { offerViews } from "./index";
import { resolveTheirItems } from "./picker/theirs";

async function askedNow(
  me: string,
  partnerId: string,
  conversationId: number,
  get: OfferItemView[],
) {
  const slugs = unique(get.flatMap((item) => item.listSlug ?? []));
  const addressed = { partnerId, conversationId, empty: false, start: null };
  const [entries, onTrade] = await Promise.all([
    allowedEntries(
      addressed,
      get.map((item) => item.collectionSlug),
    ),
    slugs.length === 0
      ? []
      : db
          .select({ slug: lists.slug })
          .from(lists)
          .where(and(eq(lists.userId, partnerId), askableOnTrade, inArray(lists.slug, slugs))),
  ]);
  const live = new Set(onTrade.map((list) => list.slug));
  const asks = get.map((item) =>
    item.listSlug === null || live.has(item.listSlug) ? item : { ...item, listSlug: null },
  );
  const inSet = entries.some((entry) => entry.setId !== null && live.has(entry.listSlug));
  const { sets } = inSet ? await resolveTheirItems(me, addressed) : { sets: [] };
  return setsInFix(asks, entries, sets);
}

/** A cancelled offer as its fix starts, from the reader's side; null when it can't be fixed. */
export async function offerFix(me: string, offerId: number) {
  const cancelled = await cancelledOffer(me, offerId);
  if (!cancelled) return null;
  const { partnerId, conversationId, items } = cancelled;
  const [safety, grants, reserved, views] = await Promise.all([
    chatSafety(me, partnerId),
    grantsOf(me, cancelled),
    reservedIds(items.flatMap((item) => item.objektId ?? [])),
    offerViews(me, [offerId]),
  ]);
  if (safety.blocked || safety.partnerTradeBlocked) refuseOffer("not_accepting");
  const view = views.offers[0]!;
  const gone = cannotGo(items, { ...grants, reserved });
  const left = (item: OfferItemView) => item.objektId !== null && gone.has(item.objektId);
  const isKept = (item: OfferItemView) => item.objektId !== null && grants.kept.has(item.objektId);
  const get = view.get.filter((item) => !left(item));
  const { sets, loose } = await askedNow(
    me,
    partnerId,
    conversationId,
    get.filter((item) => !isKept(item)),
  );
  return {
    offer: view,
    collections: views.collections,
    leftOut: [...view.give, ...view.get].filter(left),
    give: view.give.filter((item) => !left(item)),
    get: [
      ...get.filter(isKept).map((item) => ({ ...item, kept: true, setGone: false })),
      ...loose.map(({ ask, setGone }) => ({ ...ask, kept: false, setGone })),
    ],
    sets,
    sent: [...grants.sent.keys()],
    asked: {
      objektIds: [...grants.asked.objektIds],
      anyCopy: Object.fromEntries(grants.asked.anyCopy),
    },
  };
}
