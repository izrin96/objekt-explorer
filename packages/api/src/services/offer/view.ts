import { db } from "@repo/db";
import { reprintField } from "@repo/lib/reprint";
import { sql } from "drizzle-orm";

import { askView } from "../../lib/offer-ask";
import { NOTHING_ASKED, notWanted, unwantedGives } from "../../lib/offer-recipient-rules";
import {
  type ActorLimits,
  allowedActions,
  effectiveStatus,
  offerSummary,
  shownCancelReason,
  topupPayer,
} from "../../lib/offer-rules";
import { iso } from "../../lib/time";
import type { PostRow } from "../../lib/trade-post-state";
import { leadPostTags } from "../../lib/trade-posts";
import { ownMatchListSql } from "../../lib/trade-sql";
import { unique } from "../../lib/unique";
import { type CardRef, parseCaution } from "../../schemas/chat";
import type { ListType } from "../../schemas/list";
import type {
  OfferCancelReason,
  OfferStatus,
  OfferView,
  ShownCopy,
  TradeStatus,
} from "../../schemas/offer";
import { postRowJsonSql } from "../trade/lists";
import { givenVersions, myWantsWhere, wantKeysOn } from "./wanted-versions";

type HydratedOffer = {
  id: number;
  conversation_id: number;
  from_user_id: string;
  to_user_id: string;
  parent_id: number | null;
  status: OfferStatus;
  cancel_reason: OfferCancelReason | null;
  topup_amount: string | null;
  topup_currency: string | null;
  topup_payer: string | null;
  ask_count: number | null;
  ask_amount: string | null;
  ask_currency: string | null;
  ask_unpriced: number | null;
  ask_ratio_give: number | null;
  ask_ratio_get: number | null;
  note: string | null;
  caution: string[] | null;
  created_at: string;
  expires_at: string;
  responded_at: string | null;
  trade_id: number | null;
  trade_status: TradeStatus | null;
  trade_progress: { verified: number; total: number } | null;
  latest: boolean;
  post_id: number | null;
  post_list_id: number | null;
  post_slug: string | null;
  post_name: string | null;
  post_type: ListType | null;
  post_row: PostRow | null;
  rule_suggestable: boolean;
  items: [
    side: "give" | "get",
    slug: string,
    objektId: string | null,
    listSlug: string | null,
    sentAt: string | null,
    wanted: boolean,
    asked: boolean,
    byVersion: boolean,
    gone: boolean,
  ][];
};

/**
 * Offers with their items, trade and whether a newer offer exists, in one read. The want-list
 * checks behind the recipient's labels and nudge run only for offers sent to `reader`: only the
 * recipient sees them, and they cost a lookup per give.
 */
export async function fetchOffers(
  offerIds: number[],
  reader: string | null,
): Promise<Map<number, HydratedOffer>> {
  if (offerIds.length === 0) return new Map();
  const forReader = reader === null ? sql`false` : sql`o.to_user_id = ${reader}`;
  const result = await db.execute<HydratedOffer>(sql`
    SELECT o.id, o.conversation_id, o.from_user_id, o.to_user_id, o.parent_id, o.status,
      o.cancel_reason, o.topup_amount::text AS topup_amount, o.topup_currency, o.topup_payer,
      o.ask_count, o.ask_amount::text AS ask_amount, o.ask_currency, o.ask_unpriced,
      o.ask_ratio_give, o.ask_ratio_get,
      o.note, o.caution, o.created_at::text AS created_at, o.expires_at::text AS expires_at,
      o.responded_at::text AS responded_at, t.id AS trade_id, t.status AS trade_status,
      CASE WHEN t.id IS NULL THEN NULL ELSE (
        SELECT json_build_object(
          'verified', count(*) FILTER (WHERE l.verified_at IS NOT NULL), 'total', count(*)
        ) FROM trade_leg l WHERE l.trade_id = t.id
      ) END AS trade_progress,
      NOT EXISTS (
        SELECT 1 FROM offer n WHERE n.conversation_id = o.conversation_id AND n.id > o.id
      ) AS latest,
      o.post_id, o.post_list_id, pl.slug AS post_slug, pl.name AS post_name,
      pl.list_type AS post_type,
      CASE WHEN op.id IS NULL THEN NULL ELSE ${postRowJsonSql("op")} END AS post_row,
      (${forReader} AND op.user_id = o.to_user_id AND op.open_to_offers AND EXISTS (
        SELECT 1 FROM list_entries we
        WHERE we.list_id = CASE
          WHEN op.want_list_id IS NOT NULL THEN CASE WHEN op.want_on_trade THEN op.want_list_id END
          WHEN op.lead_on_trade AND pl.list_type = 'want' THEN op.lead_list_id
        END
      )) IS TRUE AS rule_suggestable,
      coalesce((
        SELECT json_agg(
          json_build_array(
            i.side, i.collection_slug, i.objekt_id, l.slug, i.sent_at::text,
            ${forReader} AND i.side = 'give' AND EXISTS (
              SELECT 1 FROM list_entries we JOIN lists wl ON wl.id = we.list_id
              WHERE wl.user_id = o.to_user_id AND wl.list_type = 'want' AND ${ownMatchListSql("wl")}
                AND we.collection_slug = i.collection_slug
            ),
            ${forReader} AND i.side = 'give' AND EXISTS (
              SELECT 1 FROM offer p JOIN offer_item pi ON pi.offer_id = p.id AND pi.side = 'get'
              WHERE p.id = o.parent_id AND p.from_user_id = o.to_user_id
                AND (pi.objekt_id = i.objekt_id
                  OR (pi.objekt_id IS NULL AND pi.collection_slug = i.collection_slug))
            ),
            ${forReader} AND i.side = 'give' AND EXISTS (
              SELECT 1 FROM list_entries we JOIN lists wl ON wl.id = we.list_id
              WHERE wl.user_id = o.to_user_id AND wl.list_type = 'want' AND ${ownMatchListSql("wl")}
                AND we.collection_slug = i.collection_slug AND we.version IS NOT NULL
            ),
            i.gone
          )
          ORDER BY i.id
        )
        FROM offer_item i LEFT JOIN lists l ON l.id = i.list_id
        WHERE i.offer_id = o.id
      ), '[]') AS items
    FROM offer o
    LEFT JOIN trade t ON t.offer_id = o.id
    LEFT JOIN trade_post op ON op.id = o.post_id
    -- the post as it is now, else the list the offer was sent on once the row is gone
    LEFT JOIN lists pl ON pl.id = coalesce(op.lead_list_id, o.post_list_id)
    WHERE o.id = ANY(${sql.param(unique(offerIds))}::int[])
  `);
  if (reader !== null) await judgeByVersion(result.rows, reader);
  return new Map(result.rows.map((row) => [row.id, row]));
}

/** `wanted` goes by collection in the SQL; where a version is named, the copy given decides. */
async function judgeByVersion(rows: HydratedOffer[], reader: string) {
  const items = rows.flatMap((row) => row.items.filter((item) => item[7]));
  if (items.length === 0) return;
  const gives = items.map(([, collectionSlug, objektId]) => ({ collectionSlug, objektId }));
  const wanted = await wantKeysOn(
    myWantsWhere(reader),
    gives.map((item) => item.collectionSlug),
  );
  const versions = await givenVersions(gives, wanted);
  for (const item of items) {
    const give = { collectionSlug: item[1], objektId: item[2] };
    item[5] = unwantedGives([give], wanted, NOTHING_ASKED, versions).length === 0;
  }
}

/** Each item as a card, so `hydrateCards` reads serials and collections with the thread's own cards. */
export function offerItemCards(offers: Iterable<HydratedOffer>): CardRef[] {
  return [...offers].flatMap((o) =>
    o.items.map(([, collectionSlug, objektId]) =>
      objektId === null ? { collectionSlug } : { collectionSlug, objektId },
    ),
  );
}

export function topupView(row: HydratedOffer, viewerIsSender: boolean) {
  if (row.topup_amount === null || row.topup_currency === null || row.topup_payer === null) {
    return null;
  }
  return {
    amount: row.topup_amount,
    currency: row.topup_currency,
    payer: topupPayer(row.topup_payer, viewerIsSender),
  };
}

function suggestsWantedOnly(row: HydratedOffer) {
  return (
    row.rule_suggestable &&
    row.items.some(([side, , , , , wanted, asked]) => side === "give" && !wanted && !asked)
  );
}

export function itemViews(row: HydratedOffer, viewerId: string, copyOf: (id: string) => ShownCopy) {
  const viewerIsRecipient = row.to_user_id === viewerId;
  const reasonShown = shownCancelReason(row.cancel_reason) !== null;
  const items = row.items.map(
    ([side, collectionSlug, objektId, listSlug, sentAt, wanted, asked, , gone]) => {
      const { serial, estimated, reprint }: ShownCopy =
        objektId === null ? { serial: null, estimated: false } : copyOf(objektId);
      return {
        side,
        view: {
          collectionSlug,
          objektId,
          serial,
          serialEstimated: estimated,
          ...reprintField(reprint),
          listSlug,
          sentAt: iso(sentAt),
          notWanted: notWanted({ side, viewerIsRecipient, wanted, asked }),
          ...(gone && reasonShown && { gone: true as const }),
        },
      };
    },
  );
  const { give, get } = offerSummary(items, row.from_user_id === viewerId);
  return { give: give.map((i) => i.view), get: get.map((i) => i.view) };
}

const askOfRow = (row: HydratedOffer) =>
  askView({
    askCount: row.ask_count,
    askAmount: row.ask_amount,
    askCurrency: row.ask_currency,
    askUnpriced: row.ask_unpriced,
    askRatioGive: row.ask_ratio_give,
    askRatioGet: row.ask_ratio_get,
  });

export function toOfferView(
  row: HydratedOffer,
  viewerId: string,
  now: Date,
  limits: ActorLimits,
  copyOf: (id: string) => ShownCopy,
): OfferView {
  const mine = row.from_user_id === viewerId;
  const state = {
    fromUserId: row.from_user_id,
    toUserId: row.to_user_id,
    status: row.status,
    expiresAt: row.expires_at,
  };
  return {
    id: row.id,
    conversationId: row.conversation_id,
    mine,
    status: effectiveStatus(state, now),
    cancelReason: shownCancelReason(row.cancel_reason),
    ...itemViews(row, viewerId, copyOf),
    topup: topupView(row, mine),
    note: row.note,
    caution: mine ? null : parseCaution(row.caution),
    actions: allowedActions(state, viewerId, now, limits),
    parentId: row.parent_id,
    tradeId: row.trade_id,
    tradeStatus: row.trade_status,
    tradeProgress: row.trade_progress,
    latest: row.latest,
    post:
      row.post_slug && row.post_name
        ? {
            slug: row.post_slug,
            name: row.post_name,
            id: row.post_id,
            tags: row.post_row && row.post_type ? leadPostTags(row.post_row, row.post_type) : [],
          }
        : null,
    ...(row.to_user_id === viewerId && {
      suggestWantedOnly: suggestsWantedOnly(row),
      ...askOfRow(row),
    }),
    createdAt: iso(row.created_at)!,
    expiresAt: iso(row.expires_at)!,
    respondedAt: iso(row.responded_at),
  };
}
