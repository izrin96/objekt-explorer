import * as z from "zod";

import { timestampTextSchema } from "./common/cursor";
import { offerPayloadSchema, tradePayloadSchema } from "./offer";

export const NOTIFICATION_TYPES = ["want_match", "have_wanted", "offer", "trade"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** A type with no `notification_pref` row uses its default. */
export const NOTIFICATION_DEFAULTS: Record<NotificationType, boolean> = {
  want_match: true,
  have_wanted: true,
  offer: true,
  trade: true,
};

export const ALERT_TYPES = ["want_match", "have_wanted"] as const;
export type AlertType = (typeof ALERT_TYPES)[number];
export const ALERT_MATCHES = ["any", "mutual"] as const;
export type AlertMatchMode = (typeof ALERT_MATCHES)[number];
export const ALERT_MATCH_DEFAULT: AlertMatchMode = "mutual";
export const ALERT_REASONS = ["sale", "swap"] as const;
export type AlertReason = (typeof ALERT_REASONS)[number];

export const NOTIFICATION_PAGE_SIZE = 20;
/** Read notifications and sent-alert keys older than this are deleted. */
export const RETENTION_DAYS = 90;
export const LATEST_LIMIT = 3;

const notificationTypeSchema = z.enum(NOTIFICATION_TYPES);

const listRefSchema = z.object({ id: z.number(), slug: z.string(), name: z.string() });

const alertMatchSchema = z.object({
  collectionSlug: z.string(),
  partnerName: z.string(),
  sourceListSlug: z.string(),
  reason: z.enum(ALERT_REASONS).optional(),
});
export type AlertMatch = z.infer<typeof alertMatchSchema>;

export const alertPayloadSchema = z.object({
  list: listRefSchema,
  count: z.number().int().positive(),
  latest: alertMatchSchema.array().max(LATEST_LIMIT),
  /** the For you filter the leading match opens; a row from before the choice has none */
  match: z.enum(ALERT_MATCHES).optional(),
  /** the one trade_post every match came from; null: two or more posts; absent: stored before this field */
  post: z.number().int().nullable().optional(),
  /** matches that joined since the alert was read; absent while it is unread */
  sinceRead: z.number().int().positive().optional(),
});
export type AlertPayload = z.infer<typeof alertPayloadSchema>;

const rowFields = {
  id: z.number(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
};

const sanctionPayloadSchema = z.object({
  action: z.enum([
    "warn",
    "chat_mute",
    "trade_block",
    "banner_remove",
    "chat_mute_lifted",
    "trade_block_lifted",
  ]),
  reason: z.string(),
  endsAt: z.string().nullable(),
  /** the profile a `banner_remove` took the banner from; opening the notice goes there */
  profile: z.object({ address: z.string(), nickname: z.string().nullable() }).optional(),
});
export type SanctionPayload = z.infer<typeof sanctionPayloadSchema>;

export const cosmoSessionExpiryPayloadSchema = z.object({ expiresAt: z.string() });
export type CosmoSessionExpiryPayload = z.infer<typeof cosmoSessionExpiryPayloadSchema>;

/** Every type the bell lists; `NOTIFICATION_TYPES` are only the ones with a preference. */
export const LISTED_NOTIFICATION_TYPES = [
  ...NOTIFICATION_TYPES,
  "sanction",
  "cosmo_session_expiry",
] as const;

/** How many of a group's earlier notifications a row carries. */
export const EARLIER_LIMIT = 10;

const offerNoteSchema = z.object({
  ...rowFields,
  type: z.literal("offer"),
  payload: offerPayloadSchema,
});
const tradeNoteSchema = z.object({
  ...rowFields,
  type: z.literal("trade"),
  payload: tradePayloadSchema,
});

const groupFields = <T extends z.ZodTypeAny>(note: T) => ({
  updates: z.number().int().positive().optional(),
  earlier: note.array().max(EARLIER_LIMIT).optional(),
});

/** Read live from the payload's `post` when the bell lists, never stored. */
const postPageSchema = z.object({ handle: z.string(), slug: z.string() }).optional();

export const notificationSchema = z.discriminatedUnion("type", [
  z.object({
    ...rowFields,
    type: z.literal("want_match"),
    payload: alertPayloadSchema,
    postPage: postPageSchema,
  }),
  z.object({
    ...rowFields,
    type: z.literal("have_wanted"),
    payload: alertPayloadSchema,
    postPage: postPageSchema,
  }),
  z.object({ ...rowFields, type: z.literal("sanction"), payload: sanctionPayloadSchema }),
  z.object({
    ...rowFields,
    type: z.literal("cosmo_session_expiry"),
    payload: cosmoSessionExpiryPayloadSchema,
  }),
  offerNoteSchema.extend({
    ...groupFields(offerNoteSchema),
    /** whether the offer can still be answered; read live when the bell lists, never stored */
    open: z.boolean().optional(),
  }),
  tradeNoteSchema.extend(groupFields(tradeNoteSchema)),
]);
export type Notification = z.infer<typeof notificationSchema>;
export type NoteEvent = z.infer<typeof offerNoteSchema> | z.infer<typeof tradeNoteSchema>;

/** The last row of the previous page; `at` is its `created_at` exactly as the database wrote it. */
const notificationCursorSchema = z.object({
  at: timestampTextSchema,
  id: z.int32(),
});
export type NotificationCursor = z.infer<typeof notificationCursorSchema>;

export const NOTIFICATION_KINDS = ["all", "trades", "alerts"] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

/** The types each bell tab lists; `all` also lists sanction notices. */
export const KIND_TYPES: Record<Exclude<NotificationKind, "all">, readonly NotificationType[]> = {
  trades: ["offer", "trade"],
  alerts: ["want_match", "have_wanted"],
};

export const listNotificationsInputSchema = z.object({
  kind: z.enum(NOTIFICATION_KINDS).default("all"),
  cursor: notificationCursorSchema.optional(),
});

export const markAllReadInputSchema = z.object({
  kind: z.enum(NOTIFICATION_KINDS).optional(),
});

export const markReadInputSchema = z.object({
  ids: z.number().int().positive().array().min(1).max(100),
});

export const setPrefInputSchema = z.object({
  type: notificationTypeSchema,
  enabled: z.boolean(),
});
export type SetPrefInput = z.infer<typeof setPrefInputSchema>;

export const setAlertMatchInputSchema = z.object({
  type: z.enum(ALERT_TYPES),
  choice: z.enum(["off", ...ALERT_MATCHES]),
});
export type SetAlertMatchInput = z.infer<typeof setAlertMatchInputSchema>;
