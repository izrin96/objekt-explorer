import type {
  CosmoSessionExpiryPayload,
  Notification,
  SanctionPayload,
} from "@repo/api/schemas/notification";

import { expiryNotice } from "@/features/cosmo-session/connect-flow";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { RowAction } from "./sections";

export type ListNotification = Extract<Notification, { type: "want_match" | "have_wanted" }>;

export const ACTION_LABEL: Record<RowAction, () => string> = {
  send: m.notification_action_send,
  open: m.chat_deal_open_trade,
  review: m.notification_action_review,
  feedback: m.notification_action_feedback,
  renew: m.cosmo_session_renew,
};

export function sanctionText(
  { action, reason, endsAt, profile }: SanctionPayload,
  until: (iso: string) => string,
) {
  switch (action) {
    case "warn":
      return m.notification_sanction_warn({ reason });
    case "chat_mute":
      return endsAt
        ? m.notification_sanction_chat_mute({ time: until(endsAt), reason })
        : m.notification_sanction_chat_mute_always({ reason });
    case "trade_block":
      return m.notification_sanction_trade_block({ reason });
    case "banner_remove":
      return profile
        ? m.notification_sanction_banner_remove({
            profile: profile.nickname ?? profile.address,
            reason,
          })
        : null;
    case "chat_mute_lifted":
      return m.notification_sanction_chat_mute_lifted();
    case "trade_block_lifted":
      return m.notification_sanction_trade_block_lifted();
    default:
      return null;
  }
}

export function expiryText({ expiresAt }: CosmoSessionExpiryPayload, createdAt: string) {
  const days = expiryNotice(Date.parse(expiresAt), Date.parse(createdAt));
  if (days === null) return null;
  if (days === 0) return m.notification_cosmo_expiry_today();
  if (days === 1) return m.notification_cosmo_expiry_one_day();
  return m.notification_cosmo_expiry_days({ count: formatCount(days) });
}

export function alertText(
  notification: Pick<ListNotification, "type" | "payload">,
  partner: string,
  objektName: (slug: string) => string,
) {
  const { list, count, latest } = notification.payload;
  const first = latest[0];
  if (!first) return null;
  const params = {
    count: formatCount(count),
    list: list.name,
    partner,
    objekt: objektName(first.collectionSlug),
  };

  const swap = first.reason === "swap";

  switch (notification.type) {
    case "want_match":
      if (count === 1) return m.notification_want_match_single(params);
      return swap
        ? m.notification_want_match_swap(params)
        : m.notification_want_match_multiple(params);
    case "have_wanted":
      if (count === 1) return m.notification_have_wanted_single(params);
      return swap
        ? m.notification_have_wanted_swap(params)
        : m.notification_have_wanted_multiple(params);
    default:
      return null;
  }
}

/** The objekts an alert's headline does not name, each once. */
export function otherSlugs({ latest }: ListNotification["payload"]) {
  const slugs = new Set(latest.map((match) => match.collectionSlug));
  slugs.delete(latest[0]?.collectionSlug ?? "");
  return [...slugs];
}

export function alertReasonLabel(notification: Pick<ListNotification, "type" | "payload">) {
  switch (notification.payload.latest[0]?.reason) {
    case "sale":
      return notification.type === "have_wanted"
        ? m.notification_reason_wants_to_buy()
        : m.notification_reason_sale();
    case "swap":
      // with several matches the headline already says the reader can swap
      return notification.payload.count > 1 ? null : m.notification_reason_swap();
    default:
      return null;
  }
}

export function sinceReadLabel({ readAt, payload }: Pick<ListNotification, "readAt" | "payload">) {
  return readAt === null || payload.sinceRead === undefined
    ? null
    : m.notification_more_since_read({ count: formatCount(payload.sinceRead) });
}

export function updatesLabel(count: number) {
  return count === 1
    ? m.notification_updates_one()
    : m.notification_updates({ count: formatCount(count) });
}
