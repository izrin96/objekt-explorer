import { db } from "@repo/db";
import { lists } from "@repo/db/schema";
import { and, eq, inArray } from "drizzle-orm";

import { answersPartner, cannotGo, setsInFix } from "../../lib/offer-fix";
import { carriedChoice } from "../../lib/offer-receive-at";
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
  get: (OfferItemView & { kept: boolean })[],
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
  const get = view.get
    .filter((item) => !left(item))
    .map((item) =>
      Object.assign({ kept: item.objektId !== null && grants.kept.has(item.objektId) }, item),
    );
  const { sets, loose } = await askedNow(me, partnerId, conversationId, get);
  return {
    offer: view,
    collections: views.collections,
    leftOut: [...view.give, ...view.get].filter(left),
    give: view.give.filter((item) => !left(item)),
    get: loose.map(({ ask, setGone }) => Object.assign({ setGone }, ask)),
    sets,
    answers: answersPartner({
      mine: view.mine,
      onPost: view.post !== null,
      asks: view.get,
      kept: grants.kept,
      partnerOffered: grants.partnerOffered,
    }),
    receiveAt: carriedChoice(cancelled.receiveAddress, grants.holdersOf(me)),
    asked: {
      objektIds: [...grants.asked.objektIds],
      anyCopy: Object.fromEntries(grants.asked.anyCopy),
    },
  };
}
