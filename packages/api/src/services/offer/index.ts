import { db } from "@repo/db";
import { offer, offerItem, tradePost, userSanction } from "@repo/db/schema";
import { and, eq, gt, inArray, ne, sql } from "drizzle-orm";

import { firstListed } from "../../lib/chat-rules";
import { NO_ASK } from "../../lib/offer-ask";
import { grantsAtLock, mustMeetRatio } from "../../lib/offer-fix";
import {
  givesRuleOf,
  namedRowOf,
  NOTHING_ASKED,
  placeAsks,
  unwantedGives,
  wantRuleOf,
} from "../../lib/offer-recipient-rules";
import {
  type ActorLimits,
  anyCopyScope,
  createEffect,
  effectiveStatus,
  keptWindowStarts,
  openOffersOf,
  validateShape,
} from "../../lib/offer-rules";
import { scanMessage } from "../../lib/scam-patterns";
import { unique } from "../../lib/unique";
import { publishNotify } from "../../realtime";
import { type FlagCategory } from "../../schemas/chat";
import { type CreateOfferInput, type OfferRefusal, OPEN_OFFER_LIMIT } from "../../schemas/offer";
import {
  appendMessage,
  chatSafety,
  checkMessageRate,
  checkStart,
  ensureConversation,
  hydrateCards,
  lockStarts,
  openFirst,
  prepareFirst,
  publishChatChanged,
} from "../chat";
import { getUsdRates } from "../market/currency-rates";
import { activeSanctionWhere } from "../moderation/safety";
import { askAtSend, NOTHING_CHECKED } from "./ask";
import { refusedCollectionAsks } from "./collection";
import {
  linkedAddresses,
  lockParties,
  openOfferHolders,
  refuseOffer,
  refuseUnsafe,
  refuseUnsafeIn,
  resolveAddressed,
  allowedEntries,
  partnerHasLists,
  partnerRowsOf,
  resolvePostList,
  resolvePostRow,
  resolveWantList,
} from "./core";
import { fixAtSend, newestOfferId, refuseSuperseded } from "./fix-grants";
import { type ItemRow, type Side, checkItems } from "./items";
import { partyNames, markAnsweredNoteRead, writeNotes } from "./notes";
import {
  counteredAsks,
  counteredGives,
  openOfferItems,
  wantListsWantedAmong,
  wantListWantedAmong,
} from "./picker/shared";
import { checkSetsAtSend } from "./set-asks";
import {
  type OfferRow,
  findOffer,
  lockConversation,
  offerRowColumns,
  publishTouched,
  refuseAction,
} from "./state";
import { fetchOffers, offerItemCards, toOfferView } from "./view";
import { givenVersions, myWantsWhere, wantKeysOn } from "./wanted-versions";

async function staleCounterReason(
  executor: Pick<typeof db, "select">,
  counteredId: number,
  conversationId: number | null,
  me: string,
  replaced: boolean,
): Promise<OfferRefusal> {
  const [countered] = await executor
    .select(offerRowColumns)
    .from(offer)
    .where(eq(offer.id, counteredId));
  if (!countered || countered.conversationId !== conversationId || countered.toUserId !== me) {
    return "not_open";
  }
  if (effectiveStatus(countered, new Date()) === "expired") return "expired";
  return replaced ? "offer_changed" : "not_open";
}

async function givesWanted(partnerId: string, gives: CreateOfferInput["give"]) {
  const wanted = await wantKeysOn(
    myWantsWhere(partnerId),
    gives.map((item) => item.collectionSlug),
  );
  const versions = await givenVersions(gives, wanted);
  return unwantedGives(gives, wanted, NOTHING_ASKED, versions).length < gives.length;
}

type SentOffer = {
  offerId: number;
  conversationId: number;
  created: boolean;
  warnings: { objektId: string; offerIds: number[] }[];
};

export async function createOffer(
  me: string,
  meCreatedAt: Date,
  input: CreateOfferInput,
): Promise<SentOffer> {
  try {
    return await sendOffer(me, meCreatedAt, input);
  } catch (error) {
    await refuseSuperseded(me, input, error);
    throw error;
  }
}

async function sendOffer(
  me: string,
  meCreatedAt: Date,
  input: CreateOfferInput,
): Promise<SentOffer> {
  const now = new Date();
  const rates = await getUsdRates();
  const shape = validateShape(input, new Set(Object.keys(rates)));
  if (!shape.ok) refuseOffer(shape.reason);

  const addressed = await resolveAddressed(me, meCreatedAt, input);
  const { partnerId } = addressed;
  const startCtx = addressed.start;
  const firstRead =
    startCtx === null && addressed.empty ? prepareFirst(me, meCreatedAt, partnerId) : null;
  const byRow = input.postId !== undefined;
  const [
    firstCtx,
    safety,
    addresses,
    entries,
    countered,
    openNow,
    fix,
    hasLists,
    rows,
    postRow,
    slugPost,
    slugWant,
  ] = await Promise.all([
    startCtx ?? firstRead,
    startCtx?.safety ?? firstRead?.then((ctx) => ctx.safety) ?? chatSafety(me, partnerId),
    linkedAddresses([me, partnerId]),
    allowedEntries(
      addressed,
      input.get.map((item) => item.collectionSlug),
    ),
    counteredGives(addressed.conversationId, me),
    openOfferItems(addressed.conversationId),
    fixAtSend(me, addressed.conversationId, input.fixes),
    partnerHasLists(partnerId),
    partnerRowsOf(partnerId),
    resolvePostRow(partnerId, input.postId),
    byRow ? null : resolvePostList(partnerId, input.post),
    byRow ? null : resolveWantList(partnerId, input.wantList),
  ]);
  const kept = countered ?? fix?.kept ?? null;
  const openBefore = openNow ?? fix;
  const postListId = byRow ? (postRow?.post ?? null) : slugPost;
  const wantListId = byRow ? (postRow?.wantList ?? null) : slugWant;
  const myAddresses = addresses.get(me)!;
  if (myAddresses.size === 0) refuseOffer("no_address");
  refuseUnsafe("send", safety);
  const receiveAddress = input.receiveAt?.toLowerCase() ?? null;
  if (receiveAddress !== null && !myAddresses.has(receiveAddress)) refuseOffer("receive_profile");
  if (input.counters !== undefined && countered?.offerId !== input.counters) {
    refuseOffer(
      await staleCounterReason(
        db,
        input.counters,
        addressed.conversationId,
        me,
        countered !== null,
      ),
    );
  }
  const placed = placeAsks({
    asks: input.get,
    entries,
    kept,
    hasLists,
    post: postListId,
  });
  if (!placed.ok) refuseOffer(placed.reason, placed.detail);
  const { rows: getRows, chosen, onPost } = placed;
  const onSets = await checkSetsAtSend(addressed, { chosen, entries, asks: getRows });
  const { check, stored } = givesRuleOf({
    newAsk: placed.newAsk,
    counter: input.counters !== undefined,
    onPost,
    wantList: wantListId,
    named: postRow?.named ?? null,
  });
  const namedRow = namedRowOf(postRow?.named ?? null, stored);
  const rule = wantRuleOf(check, rows);
  if (rule !== null) {
    const slugs = input.give.map((item) => item.collectionSlug);
    const [wanted, asked] = await Promise.all([
      rule === "none"
        ? new Set<string>()
        : check === "every"
          ? wantListsWantedAmong(rule, slugs)
          : wantListWantedAmong(rule[0]!, slugs).then((w) => w ?? new Set<string>()),
      fix?.asked ?? counteredAsks(addressed.conversationId, me),
    ]);
    const versions = await givenVersions(input.give, wanted);
    const unwanted = unwantedGives(input.give, wanted, asked, versions);
    if (unwanted.length > 0) {
      refuseOffer("not_wanted", { objektIds: unwanted.map((item) => item.objektId) });
    }
  }
  const keptIds = new Set(
    getRows.flatMap((row) => (row.listId === null ? [row.item.objektId!] : [])),
  );
  const asksThroughList = getRows.some((row) => row.listId !== null);
  const items: ItemRow[] = [
    ...input.give.map((item) => ({
      side: "give" as const,
      collectionSlug: item.collectionSlug,
      objektId: item.objektId,
    })),
    ...input.get.map((item) => ({
      side: "get" as const,
      collectionSlug: item.collectionSlug,
      objektId: item.objektId ?? null,
    })),
  ];
  const specificIds = items.flatMap((item) => (item.objektId ? [item.objektId] : []));
  const anyAsked = new Set(
    input.get.flatMap((item) => (item.objektId === undefined ? [item.collectionSlug] : [])),
  );
  const anyOfSets = onSets?.entries.some(
    (entry) => entry.setId !== null && anyAsked.has(entry.collectionSlug),
  );
  const giverId = (side: Side) => (side === "give" ? me : partnerId);
  const windowStarts = keptWindowStarts(
    items.map((item) => ({ objektId: item.objektId, giverId: giverId(item.side) })),
    openBefore,
  );
  const partnerAddresses = addresses.get(partnerId)!;
  const byCollection = getRows.flatMap((row) => (row.byCollection ? [row.item] : []));
  if (byCollection.length > 0) {
    // one from the offer before may have reached the asker already, which checkItems tells
    const refused = (await refusedCollectionAsks(byCollection, [...partnerAddresses])).filter(
      (item) => !windowStarts.has(item.objektId!),
    );
    if (refused.length > 0) {
      refuseOffer("not_listed", { objektIds: refused.map((item) => item.objektId!) });
    }
  }
  const [{ needs: copyNeeds, sent }, wantedGive, holders, name] = await Promise.all([
    checkItems(items, {
      giverId,
      holders: (side) => (side === "give" ? myAddresses : partnerAddresses),
      copyHolders: (side) => (side === "give" ? myAddresses : partnerAddresses),
      sent: {
        windowStarts,
        until: openNow === null ? fix?.endedAt : undefined,
        receivers: (side) => (side === "give" ? partnerAddresses : myAddresses),
      },
      getScope: anyCopyScope(
        onSets?.entries ?? (chosen === null ? entries : entries.filter((e) => e.listId === chosen)),
      ),
      getSets: onSets && anyOfSets ? onSets : undefined,
    }),
    firstCtx !== null && !asksThroughList && givesWanted(partnerId, input.give),
    openOfferHolders(specificIds, me),
    partyNames([me, partnerId]),
  ]);
  const listed =
    firstCtx !== null &&
    firstListed({ offer: { asksThroughList, givesWanted: wantedGive } }, partnerId);
  const warnings = specificIds.flatMap((objektId) => {
    const offerIds = openOffersOf(holders.get(objektId) ?? [], addressed.conversationId);
    return offerIds.length > 0 ? [{ objektId, offerIds }] : [];
  });

  const ask =
    input.counters === undefined
      ? await askAtSend(
          {
            give: input.give,
            topup: input.topup,
            get: getRows.map((row) => ({ ...row.item, kept: fix !== null && row.keptFromOffer })),
          },
          {
            asked: fix && { ids: fix.asked.objektIds, anyCopy: fix.asked.anyCopy },
            stored,
            namedRow,
            rows,
            entries: onSets?.entries ?? entries,
            sets: onSets,
            spare: copyNeeds.flatMap((need) =>
              need.side === "get" ? [...need.counted, ...need.named] : [],
            ),
          },
        )
      : NOTHING_CHECKED;

  const releaseSlot = await checkMessageRate(me, now);
  const note = input.note ? input.note : null;
  const caution: FlagCategory[] = note === null ? [] : scanMessage(note);

  const result = await db
    .transaction(async (tx) => {
      await lockParties(tx, [me, partnerId]);
      await refuseUnsafeIn(tx, "send", me, partnerId);
      let conversationId: number;
      let created = false;
      if (startCtx) {
        const existingId = await checkStart(tx, startCtx);
        ({ id: conversationId, created } = await ensureConversation(tx, startCtx, existingId));
      } else {
        conversationId = addressed.conversationId!;
        if (firstCtx) await lockStarts(tx, me);
      }
      await lockConversation(tx, conversationId);
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext('offer_open'), hashtext(${me}))`);

      const [current] = await tx
        .select(offerRowColumns)
        .from(offer)
        .where(and(eq(offer.conversationId, conversationId), eq(offer.status, "open")))
        .for("update");
      let open: OfferRow | null = current ?? null;
      const expiredNotes: Parameters<typeof writeNotes>[1] = [];
      if (open && effectiveStatus(open, now) === "expired") {
        await tx
          .update(offer)
          .set({ status: "expired", respondedAt: sql`now()` })
          .where(eq(offer.id, open.id));
        const { id, fromUserId, toUserId } = open;
        for (const [userId, other] of [
          [fromUserId, toUserId],
          [toUserId, fromUserId],
        ] as const) {
          expiredNotes.push({
            type: "offer",
            userId,
            payload: {
              offerId: id,
              conversationId,
              tradeId: null,
              event: "expired",
              reason: null,
              partner: name(other),
            },
          });
        }
        open = null;
      }
      const effect = createEffect(open, me);
      if (input.counters !== undefined && (effect !== "counter" || open!.id !== input.counters)) {
        refuseOffer(
          await staleCounterReason(tx, input.counters, conversationId, me, effect === "counter"),
        );
      }
      if (ask.missing > 0 && mustMeetRatio(effect, fix)) refuseOffer("below_ratio");
      const held = grantsAtLock({
        fixId: fix?.offerId ?? null,
        newestId: fix === null ? null : await newestOfferId(tx, conversationId),
        openId: open?.id ?? null,
        countersOpen: effect === "counter",
        keptFrom: kept?.offerId ?? null,
        carriedFrom: openBefore?.offerId ?? null,
      });
      if (keptIds.size > 0 && !held.keeps) {
        refuseOffer("not_listed", { objektIds: [...keptIds] });
      }
      if (sent.size > 0 && !held.carries) {
        refuseOffer("not_owned", { objektIds: [...sent.keys()] });
      }

      const openSent = await tx.$count(
        offer,
        and(
          eq(offer.fromUserId, me),
          eq(offer.status, "open"),
          gt(offer.expiresAt, sql`now()`),
          effect === "replace" ? ne(offer.id, open!.id) : undefined,
        ),
      );
      if (openSent >= OPEN_OFFER_LIMIT) refuseOffer("too_many_open");

      if (open && effect !== "new") {
        await tx
          .update(offer)
          .set({
            status: effect === "counter" ? "countered" : "withdrawn",
            respondedAt: sql`now()`,
          })
          .where(eq(offer.id, open.id));
      }
      if (windowStarts.size > 0 && held.carriesFrom !== null) {
        await tx
          .update(offerItem)
          .set({ sentAt: null })
          .where(
            and(
              eq(offerItem.offerId, held.carriesFrom),
              inArray(offerItem.objektId, [...windowStarts.keys()]),
            ),
          );
      }

      const [inserted] = await tx
        .insert(offer)
        .values({
          conversationId,
          fromUserId: me,
          toUserId: partnerId,
          parentId: effect === "counter" ? open!.id : null,
          topupAmount: shape.topup?.amount ?? null,
          topupCurrency: shape.topup?.currency ?? null,
          topupPayer: shape.topup?.payer ?? null,
          note,
          caution: caution.length ? caution : null,
          receiveAddress,
          ...(effect === "counter" ? NO_ASK : ask.columns),
          postListId: stored,
          postId:
            stored === null
              ? null
              : sql`coalesce(
                  (SELECT ${tradePost.id} FROM ${tradePost} WHERE ${tradePost.id} = ${namedRow}::int AND ${tradePost.leadListId} = ${stored}),
                  (SELECT min(${tradePost.id}) FROM ${tradePost} WHERE ${tradePost.leadListId} = ${stored}))`,
        })
        .returning({ id: offer.id });
      const offerId = inserted!.id;

      await tx.insert(offerItem).values([
        ...input.give.map((item) => ({
          offerId,
          side: "give" as const,
          collectionSlug: item.collectionSlug,
          objektId: item.objektId,
          sentAt: sent.get(item.objektId) ?? null,
        })),
        ...getRows.map(({ item, listId }) => ({
          offerId,
          side: "get" as const,
          collectionSlug: item.collectionSlug,
          objektId: item.objektId ?? null,
          listId,
          sentAt: sent.get(item.objektId ?? "") ?? null,
        })),
      ]);
      await appendMessage(tx, conversationId, me, {
        caution,
        offerId,
        first: firstCtx ? () => openFirst(tx, firstCtx, conversationId) : undefined,
        listed,
      });

      const read = effect === "counter" ? await markAnsweredNoteRead(tx, me, conversationId) : [];
      const notified = await writeNotes(tx, [
        ...expiredNotes,
        {
          type: "offer",
          userId: partnerId,
          payload: {
            offerId,
            conversationId,
            tradeId: null,
            event: effect === "counter" ? "countered" : "received",
            reason: null,
            partner: name(me),
          },
        },
      ]);
      return { offerId, conversationId, created, notified: unique([...read, ...notified]) };
    })
    .catch(async (error: unknown) => {
      await releaseSlot();
      throw error;
    });

  await publishChatChanged([me, partnerId], result.conversationId);
  await Promise.all(result.notified.map((userId) => publishNotify(userId)));
  return {
    offerId: result.offerId,
    conversationId: result.conversationId,
    created: result.created,
    warnings,
  };
}

/** Decline (the recipient) or withdraw (the sender); `respondedAt` marks when. */
export async function respondToOffer(me: string, offerId: number, action: "decline" | "withdraw") {
  const now = new Date();
  const [row, name] = await Promise.all([findOffer(offerId, me), partyNames([me])]);
  const partnerId = row.fromUserId === me ? row.toUserId : row.fromUserId;
  refuseAction(row, me, action, now);

  const notified = await db.transaction(async (tx) => {
    await lockConversation(tx, row.conversationId);
    const updated = await tx
      .update(offer)
      .set({
        status: action === "decline" ? "declined" : "withdrawn",
        respondedAt: sql`now()`,
      })
      .where(and(eq(offer.id, offerId), eq(offer.status, "open"), gt(offer.expiresAt, sql`now()`)))
      .returning({ id: offer.id });
    if (updated.length === 0) {
      const [fresh] = await tx.select(offerRowColumns).from(offer).where(eq(offer.id, offerId));
      refuseAction(fresh!, me, action, new Date());
      refuseOffer("not_open");
    }
    const read = action === "decline" ? await markAnsweredNoteRead(tx, me, row.conversationId) : [];
    const written = await writeNotes(tx, [
      {
        type: "offer",
        userId: partnerId,
        payload: {
          offerId,
          conversationId: row.conversationId,
          tradeId: null,
          event: action === "decline" ? "declined" : "withdrawn",
          reason: null,
          partner: name(me),
        },
      },
    ]);
    return [...read, ...written];
  });

  await publishTouched(
    [{ conversationId: row.conversationId, userIds: [me, partnerId] }],
    notified,
  );
}

async function actorLimits(me: string): Promise<ActorLimits> {
  const rows = await db
    .select({ type: userSanction.type })
    .from(userSanction)
    .where(
      and(
        eq(userSanction.userId, me),
        inArray(userSanction.type, ["chat_mute", "trade_block", "ban"]),
        activeSanctionWhere,
      ),
    );
  return {
    muted: rows.some((row) => row.type === "chat_mute"),
    tradeBlocked: rows.some((row) => row.type === "trade_block" || row.type === "ban"),
  };
}

/**
 * Live offer cards for a thread, without refetching its messages: the offers among `ids`
 * the viewer is a party to, others dropped silently. Hydrated as the thread hydrates them.
 */
export async function offerViews(me: string, ids: number[]) {
  const [found, limits] = await Promise.all([fetchOffers(ids, me), actorLimits(me)]);
  const mine = [...found.values()].filter(
    (row) => row.from_user_id === me || row.to_user_id === me,
  );
  const { copyOf, collections } = await hydrateCards(offerItemCards(mine), me);
  const now = new Date();
  return {
    offers: mine.map((row) => toOfferView(row, me, now, limits, copyOf)),
    collections,
  };
}
