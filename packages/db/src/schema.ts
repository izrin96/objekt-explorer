import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  bigint,
  bigserial,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  real,
  serial,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

import { account, session, user, verification } from "./auth-schema";
import { citext } from "./custom-type";

export { user, session, account, verification };

export const listTypeEnum = pgEnum("list_type", ["general", "sale", "have", "want"]);

export const accessToken = pgTable("access_token", {
  id: serial("id").primaryKey(),
  accessToken: varchar("access_token").notNull(),
  refreshToken: varchar("refresh_token").notNull(),
});

export const userAddress = pgTable(
  "user_address",
  {
    id: serial("id").primaryKey(),
    address: citext("address", { length: 42 }).notNull(),
    nickname: citext("nickname", { length: 24 }),
    userId: text("user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    linkedAt: timestamp("linked_at", { mode: "string", withTimezone: true }),
    bannerImgUrl: text("banner_img_url"),
    bannerImgType: text("banner_img_type"),
    bio: text("bio"),
    isAbstract: boolean("is_abstract").notNull().default(false),
    gridColumns: integer("grid_columns"),
    cosmoId: integer("cosmo_id"),
    lastCosmoCheck: timestamp("last_cosmo_check", { mode: "string", withTimezone: true }),
    bannerUpdatedAt: timestamp("banner_updated_at", { mode: "string", withTimezone: true }),
    isDefault: boolean("is_default").notNull().default(false),
  },
  (t) => [
    uniqueIndex("user_address_address_idx").on(t.address),
    index("user_address_nickname_idx").on(t.nickname),
    // a citext LIKE can't range-scan the index above, so a prefix search reads this one
    index("user_address_nickname_prefix_idx").using(
      "btree",
      sql`lower(${t.nickname}::text) text_pattern_ops`,
    ),
    uniqueIndex("user_address_address_nickname_idx").on(t.address, t.nickname),
    index("user_address_user_id_idx").on(t.userId),
    uniqueIndex("user_address_default_idx")
      .on(t.userId)
      .where(sql`is_default`),
    index("user_address_banner_feed_idx")
      .on(t.bannerUpdatedAt.desc().nullsLast(), t.id.desc())
      .where(sql`banner_img_url IS NOT NULL`),
    check("user_address_default_linked", sql`NOT ${t.isDefault} OR ${t.userId} IS NOT NULL`),
  ],
);

export const lists = pgTable(
  "lists",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, {
        onDelete: "cascade",
      }),
    slug: varchar("slug", { length: 12 }).notNull(),
    name: text("name").notNull(),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    gridColumns: integer("grid_columns"),
    listType: listTypeEnum("list_type").notNull().default("general"),
    isProfileBind: boolean("is_profile_bind").notNull().default(false),
    hideSerial: boolean("hide_serial").notNull().default(false),
    profileAddress: citext("profile_address", { length: 42 }),
    profileSlug: varchar("profile_slug", { length: 100 }),
    description: text("description"),
    currency: varchar("currency", { length: 10 }),
    discoverable: boolean("discoverable").notNull().default(false),
    /** a want list's matches include sale lists; off, it matches have lists only */
    matchSale: boolean("match_sale").notNull().default(true),
    /** a want list's matches include have lists; off with matchSale on, it is Buying only */
    matchHave: boolean("match_have").notNull().default(true),
    /** a sale list that also takes swaps (Sell or swap): it matches want lists open to swaps as a have list does */
    takesSwaps: boolean("takes_swaps").notNull().default(false),
    updatedAt: timestamp("updated_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    /** a have or want list's trade ratio, which entries and rules without one follow; null is 1:1, never matched */
    ratio: smallint("ratio"),
    /** a want list drops a hand-added entry when a trade leg delivers its collection to the owner */
    removeOnReceive: boolean("remove_on_receive").notNull().default(false),
    /** a list that only backs a Trade post's side: made by the composer, never shown where lists are managed */
    postOnly: boolean("post_only").notNull().default(false),
  },
  (t) => [
    uniqueIndex("lists_slug_idx").on(t.slug),
    index("lists_user_id_idx").on(t.userId),
    uniqueIndex("lists_profile_slug_idx")
      .on(t.profileAddress, t.profileSlug)
      .where(sql`profile_address IS NOT NULL AND profile_slug IS NOT NULL`),
    index("lists_profile_address_idx")
      .on(t.profileAddress)
      .where(sql`profile_address IS NOT NULL`),
    index("lists_trade_discoverable_idx")
      .on(t.listType)
      .where(sql`discoverable`),
    check("lists_open_to_something", sql`${t.matchSale} OR ${t.matchHave}`),
    check("lists_takes_swaps_sale_only", sql`NOT ${t.takesSwaps} OR ${t.listType} = 'sale'`),
    check("lists_ratio_range", sql`${t.ratio} BETWEEN 2 AND 5`),
    check(
      "lists_post_only_trade_side",
      sql`NOT ${t.postOnly} OR ${t.listType} IN ('have', 'sale', 'want')`,
    ),
    check("lists_post_only_no_profile_slug", sql`NOT ${t.postOnly} OR ${t.profileSlug} IS NULL`),
  ],
);

export const listRule = pgTable(
  "list_rule",
  {
    id: serial("id").primaryKey(),
    listId: integer("list_id")
      .notNull()
      .references(() => lists.id, {
        onDelete: "cascade",
      }),
    /** `collection`: any member of one collection; `set`: a class, season and editions */
    kind: text("kind").notNull().$type<"collection" | "set">(),
    artist: text("artist").notNull(),
    /** null is any season, for a `set` rule */
    season: text("season"),
    collectionNo: text("collection_no"),
    class: text("class"),
    /** empty is any edition */
    editions: integer("editions").array().notNull().default([]),
    /** empty is any member */
    members: text("members").array().notNull().default([]),
    /** shown beside the rule, never matched */
    prio: text("prio").array().notNull().default([]),
    skipOwned: boolean("skip_owned").notNull().default(true),
    /** shown beside the rule, never matched; kept out of the definition so expansion cannot read it */
    ratio: smallint("ratio"),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("list_rule_list_idx").on(t.listId),
    check("list_rule_kind_chk", sql`${t.kind} IN ('collection', 'set')`),
    check("list_rule_ratio_range", sql`${t.ratio} BETWEEN 2 AND 5`),
  ],
);

export const listEntries = pgTable(
  "list_entries",
  {
    id: serial("id").primaryKey(),
    listId: integer("list_id")
      .notNull()
      .references(() => lists.id, {
        onDelete: "cascade",
      }),
    collectionSlug: varchar("collection_slug", { length: 255 }),
    objektId: varchar("objekt_id", { length: 255 }),
    /** set on the entries a want-list rule keeps; they follow the rule, not the owner's hand */
    ruleId: integer("rule_id").references(() => listRule.id, {
      onDelete: "cascade",
    }),
    price: real("price"),
    isQyop: boolean("is_qyop").notNull().default(false),
    note: varchar("note", { length: 255 }),
    /** null follows the list; a rule's entries leave it null and follow the rule */
    ratio: smallint("ratio"),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("list_entries_list_idx").on(t.listId),
    index("list_entries_objekt_idx").on(t.objektId),
    index("list_entries_collection_slug_idx").on(t.collectionSlug),
    index("list_entries_rule_idx")
      .on(t.ruleId)
      .where(sql`rule_id IS NOT NULL`),
    uniqueIndex("list_entries_list_objekt_uniq")
      .on(t.listId, t.objektId)
      .where(sql`objekt_id IS NOT NULL`),
    check("list_entries_ratio_range", sql`${t.ratio} BETWEEN 2 AND 5`),
  ],
);

export const hiddenTradePartner = pgTable(
  "hidden_trade_partner",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    hiddenUserId: text("hidden_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.hiddenUserId] }),
    index("hidden_trade_partner_hidden_user_id_idx").on(t.hiddenUserId),
  ],
);

/**
 * A Trade post the viewer hid. It names the post's `trade_post` row and hides that row's posts
 * (`hiddenRowsSql`); `writePosts` moves it when a write ends or re-leads the row.
 */
export const hiddenTradePost = pgTable(
  "hidden_trade_post",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    postId: integer("post_id")
      .notNull()
      .references(() => tradePost.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.postId] }),
    index("hidden_trade_post_post_id_idx").on(t.postId),
  ],
);

/**
 * A Trade post: its lead list (a have or sale list, or a Buy post's want list) and at most one
 * want list. The only place a post's pairing is stored: `writePosts`
 * (`packages/api/src/services/list/shared.ts`) writes it. No unique index on either list: one
 * list may sit in more than one post later. It also holds each side's Trade state and bump, and
 * the post's Open to and its Want item "Open to other offers", which each write sets per row from its own side intents. Bumps live here
 * only; `lists.discoverable` follows from the rows (`packages/api/docs/trade.md`, Trade posts).
 */
export const tradePost = pgTable(
  "trade_post",
  {
    // far above any list id, so a list id is never mistaken for a post id
    id: integer("id").primaryKey().generatedAlwaysAsIdentity({ startWith: 1_000_000 }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    leadListId: integer("lead_list_id")
      .notNull()
      .references(() => lists.id, { onDelete: "cascade" }),
    wantListId: integer("want_list_id").references(() => lists.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    leadOnTrade: boolean("lead_on_trade").notNull().default(false),
    wantOnTrade: boolean("want_on_trade").notNull().default(false),
    leadBumpedAt: timestamp("lead_bumped_at", { mode: "string", withTimezone: true }),
    wantBumpedAt: timestamp("want_bumped_at", { mode: "string", withTimezone: true }),
    /** the post's want side (its want list, or a want lead) swaps */
    matchHave: boolean("match_have").notNull().default(true),
    /** the post's want side (its want list, or a want lead) buys */
    matchSale: boolean("match_sale").notNull().default(true),
    /** the post's sale lead also takes swaps; false for any other lead */
    takesSwaps: boolean("takes_swaps").notNull().default(false),
    /** the Want item "Open to other offers"; false holds gives to the post's want side */
    openToOffers: boolean("open_to_offers").notNull().default(true),
    /** the owner's running post number, shown as `#P-001`; trigger `trade_post_number_fill` sets it on every insert, so the default is never stored */
    number: integer("number").notNull().default(0),
    /** the owner's name for the post; null is none */
    name: text("name"),
  },
  (t) => [
    index("trade_post_user_id_idx").on(t.userId),
    index("trade_post_lead_list_id_idx").on(t.leadListId),
    index("trade_post_want_list_id_idx")
      .on(t.wantListId)
      .where(sql`want_list_id IS NOT NULL`),
    uniqueIndex("trade_post_user_number_uniq").on(t.userId, t.number),
    check("trade_post_want_not_lead", sql`${t.wantListId} <> ${t.leadListId}`),
    check("trade_post_open_to_something", sql`${t.matchHave} OR ${t.matchSale}`),
    check(
      "trade_post_name_length",
      sql`${t.name} IS NULL OR char_length(${t.name}) BETWEEN 1 AND 60`,
    ),
  ],
);

/** Each owner's last `trade_post.number`, so a deleted post's number never returns. No key to `user`: a user row is scrubbed, never deleted. */
export const tradePostNumber = pgTable("trade_post_number", {
  userId: text("user_id").primaryKey(),
  last: integer("last").notNull(),
});

export const notification = pgTable(
  "notification",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type")
      .$type<
        "want_match" | "have_wanted" | "offer" | "trade" | "sanction" | "cosmo_session_expiry"
      >()
      .notNull(),
    payload: jsonb("payload").notNull(),
    groupKey: text("group_key").notNull(),
    readAt: timestamp("read_at", { mode: "string", withTimezone: true }),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("notification_user_created_idx").on(t.userId, t.createdAt.desc()),
    uniqueIndex("notification_unread_group_uniq")
      .on(t.userId, t.groupKey)
      .where(sql`read_at IS NULL`),
  ],
);

export const notificationPref = pgTable(
  "notification_pref",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").$type<"want_match" | "have_wanted" | "offer" | "trade">().notNull(),
    enabled: boolean("enabled").notNull(),
    /** list alerts only: Any or Can swap; null reads as Can swap */
    match: text("match").$type<"any" | "mutual">(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.type] }),
    check("notification_pref_match_chk", sql`${t.match} IN ('any', 'mutual')`),
  ],
);

export const wantAlertSent = pgTable(
  "want_alert_sent",
  {
    wantListId: integer("want_list_id").notNull(),
    sourceListId: integer("source_list_id").notNull(),
    collectionSlug: varchar("collection_slug", { length: 255 }).notNull(),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.wantListId, t.sourceListId, t.collectionSlug] })],
);

export const workerProgress = pgTable("worker_progress", {
  name: text("name").primaryKey(),
  cursor: bigint("cursor", { mode: "number" }).notNull(),
  state: jsonb("state").notNull(),
  updatedAt: timestamp("updated_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
});

export const conversation = pgTable(
  "conversation",
  {
    id: serial("id").primaryKey(),
    userLow: text("user_low")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    userHigh: text("user_high")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // no foreign key: the pair's cascade already removes the row
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    // null until the first message or offer, which is the conversation's start
    startedBy: text("started_by"),
    startedAt: timestamp("started_at", { mode: "string", withTimezone: true }),
    lastMessageId: bigint("last_message_id", { mode: "number" }),
    lastMessageAt: timestamp("last_message_at", { mode: "string", withTimezone: true }),
  },
  (t) => [
    uniqueIndex("conversation_pair_uniq").on(t.userLow, t.userHigh),
    index("conversation_user_high_idx").on(t.userHigh),
    index("conversation_started_by_at_idx").on(t.startedBy, t.startedAt),
    // ids are mixed-case and the database collation is not byte order, so `pairKey` sorts by code point
    check("conversation_pair_ordered", sql`${t.userLow} COLLATE "C" < ${t.userHigh}`),
    check("conversation_created_by_member", sql`${t.createdBy} IN (${t.userLow}, ${t.userHigh})`),
  ],
);

export const conversationMember = pgTable(
  "conversation_member",
  {
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversation.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    request: boolean("request").notNull().default(false),
    archivedAt: timestamp("archived_at", { mode: "string", withTimezone: true }),
    mutedUntil: timestamp("muted_until", { mode: "string", withTimezone: true }),
    lastReadMessageId: bigint("last_read_message_id", { mode: "number" }),
    openedAt: timestamp("opened_at", { mode: "string", withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.conversationId, t.userId] }),
    index("conversation_member_user_id_idx").on(t.userId),
  ],
);

export const message = pgTable(
  "message",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversation.id, { onDelete: "cascade" }),
    // no foreign key: a sender is a member, and the conversation's cascade removes the row
    senderId: text("sender_id").notNull(),
    body: text("body"),
    card: jsonb("card"),
    caution: text("caution").array(),
    offerId: integer("offer_id").references((): AnyPgColumn => offer.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    // the content stays, so a report can still show what was unsent
    unsentAt: timestamp("unsent_at", { mode: "string", withTimezone: true }),
    clientId: uuid("client_id"),
    // no foreign key: the send checks the target is in the same conversation, and a missing
    // target reads as unavailable
    replyToId: bigint("reply_to_id", { mode: "number" }),
  },
  (t) => [
    index("message_conversation_id_idx").on(t.conversationId, t.id.desc()),
    uniqueIndex("message_sender_client_uniq")
      .on(t.senderId, t.clientId)
      .where(sql`client_id IS NOT NULL`),
    index("message_offer_id_idx")
      .on(t.offerId)
      .where(sql`offer_id IS NOT NULL`),
    check(
      "message_has_content",
      sql`${t.body} IS NOT NULL OR ${t.card} IS NOT NULL OR ${t.offerId} IS NOT NULL`,
    ),
    check("message_body_length", sql`char_length(${t.body}) BETWEEN 1 AND 2000`),
  ],
);

export const offer = pgTable(
  "offer",
  {
    id: serial("id").primaryKey(),
    conversationId: integer("conversation_id")
      .notNull()
      .references(() => conversation.id, { onDelete: "cascade" }),
    fromUserId: text("from_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    toUserId: text("to_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    parentId: integer("parent_id").references((): AnyPgColumn => offer.id, {
      onDelete: "set null",
    }),
    status: text("status")
      .$type<
        "open" | "accepted" | "declined" | "withdrawn" | "countered" | "cancelled" | "expired"
      >()
      .notNull()
      .default("open"),
    cancelReason: text("cancel_reason").$type<
      "reserved" | "blocked" | "sanction" | "token_moved" | "account_deleted" | "not_transferable"
    >(),
    topupAmount: numeric("topup_amount", { precision: 12, scale: 2 }),
    topupCurrency: varchar("topup_currency", { length: 10 }),
    topupPayer: text("topup_payer").$type<"from" | "to">(),
    note: text("note"),
    caution: text("caution").array(),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { mode: "string", withTimezone: true })
      .notNull()
      .default(sql`now() + interval '7 days'`),
    respondedAt: timestamp("responded_at", { mode: "string", withTimezone: true }),
    /**
     * the list that led the recipient's post the offer was sent on: the sender's choice, else the
     * one every ask came from; null for a partner with no posts, a counter asking only for kept
     * objekts, or a client that named no post. "Offer on" falls back to it once `post_id`'s row is
     * gone (`packages/api/docs/offers.md`)
     */
    postListId: integer("post_list_id").references(() => lists.id, { onDelete: "set null" }),
    /**
     * the `trade_post` row the offer is on: the post the sender named while `post_list_id` leads
     * it, else the lowest row that list led when the offer was sent; NULL with it. "Offer on"
     * reads this post's lead as it is now
     */
    postId: integer("post_id").references(() => tradePost.id, { onDelete: "set null" }),
  },
  (t) => [
    uniqueIndex("offer_one_open")
      .on(t.conversationId)
      .where(sql`status = 'open'`),
    index("offer_conversation_id_idx").on(t.conversationId, t.id.desc()),
    index("offer_from_user_idx").on(t.fromUserId, t.createdAt.desc()),
    index("offer_to_user_idx").on(t.toUserId, t.createdAt.desc()),
    index("offer_parent_id_idx")
      .on(t.parentId)
      .where(sql`parent_id IS NOT NULL`),
    index("offer_post_list_id_idx")
      .on(t.postListId)
      .where(sql`post_list_id IS NOT NULL`),
    index("offer_post_id_idx")
      .on(t.postId)
      .where(sql`post_id IS NOT NULL`),
    check(
      "offer_status",
      sql`${t.status} IN ('open', 'accepted', 'declined', 'withdrawn', 'countered', 'cancelled', 'expired')`,
    ),
    check(
      "offer_cancel_reason",
      sql`${t.cancelReason} IN ('reserved', 'blocked', 'sanction', 'token_moved', 'account_deleted', 'not_transferable')`,
    ),
    check("offer_topup_payer", sql`${t.topupPayer} IN ('from', 'to')`),
    check(
      "offer_topup_complete",
      sql`(${t.topupAmount} IS NULL) = (${t.topupCurrency} IS NULL) AND (${t.topupAmount} IS NULL) = (${t.topupPayer} IS NULL)`,
    ),
    check("offer_topup_positive", sql`${t.topupAmount} > 0`),
    check("offer_note_length", sql`char_length(${t.note}) BETWEEN 1 AND 280`),
    check("offer_parties_differ", sql`${t.fromUserId} <> ${t.toUserId}`),
  ],
);

export const offerItem = pgTable(
  "offer_item",
  {
    id: serial("id").primaryKey(),
    offerId: integer("offer_id")
      .notNull()
      .references(() => offer.id, { onDelete: "cascade" }),
    side: text("side").$type<"give" | "get">().notNull(),
    collectionSlug: varchar("collection_slug", { length: 255 }).notNull(),
    objektId: varchar("objekt_id", { length: 255 }),
    listId: integer("list_id").references(() => lists.id, { onDelete: "set null" }),
    /** when the giver sent it to the other party before any accept, as the worker saw it */
    sentAt: timestamp("sent_at", { mode: "string", withTimezone: true }),
  },
  (t) => [
    index("offer_item_offer_id_idx").on(t.offerId),
    index("offer_item_objekt_id_idx")
      .on(t.objektId)
      .where(sql`objekt_id IS NOT NULL`),
    index("offer_item_list_id_idx")
      .on(t.listId)
      .where(sql`list_id IS NOT NULL`),
    check("offer_item_side", sql`${t.side} IN ('give', 'get')`),
    check("offer_item_give_specific", sql`${t.side} <> 'give' OR ${t.objektId} IS NOT NULL`),
  ],
);

export const trade = pgTable(
  "trade",
  {
    id: serial("id").primaryKey(),
    offerId: integer("offer_id")
      .notNull()
      .references(() => offer.id, { onDelete: "cascade" }),
    userA: text("user_a")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    userB: text("user_b")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status")
      .$type<"in_progress" | "completed" | "cancelled" | "failed">()
      .notNull()
      .default("in_progress"),
    acceptedAt: timestamp("accepted_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    endedAt: timestamp("ended_at", { mode: "string", withTimezone: true }),
    cancelledBy: text("cancelled_by").references(() => user.id, { onDelete: "cascade" }),
    // `expired` also ends a failed trade
    cancelReason: text("cancel_reason").$type<
      "party" | "token_moved" | "expired" | "not_transferable" | "agreed"
    >(),
    remindedAt: timestamp("reminded_at", { mode: "string", withTimezone: true }),
  },
  (t) => [
    uniqueIndex("trade_offer_id_uniq").on(t.offerId),
    index("trade_user_a_idx").on(t.userA, t.acceptedAt.desc()),
    index("trade_user_b_idx").on(t.userB, t.acceptedAt.desc()),
    check("trade_status", sql`${t.status} IN ('in_progress', 'completed', 'cancelled', 'failed')`),
    check(
      "trade_cancel_reason",
      sql`${t.cancelReason} IN ('party', 'token_moved', 'expired', 'not_transferable', 'agreed')`,
    ),
  ],
);

export const tradeLeg = pgTable(
  "trade_leg",
  {
    id: serial("id").primaryKey(),
    tradeId: integer("trade_id")
      .notNull()
      .references(() => trade.id, { onDelete: "cascade" }),
    fromUserId: text("from_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    toUserId: text("to_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // lowercase, as linked at accept, so a later unlink cannot strand or misattribute a leg
    fromAddresses: text("from_addresses").array().notNull(),
    toAddresses: text("to_addresses").array().notNull(),
    collectionSlug: varchar("collection_slug", { length: 255 }).notNull(),
    objektId: varchar("objekt_id", { length: 255 }),
    open: boolean("open").notNull().default(true),
    verifiedAt: timestamp("verified_at", { mode: "string", withTimezone: true }),
    // set while the indexer reads the objekt as non-transferable, after something was sent
    untransferableAt: timestamp("untransferable_at", { mode: "string", withTimezone: true }),
    // when the objekt left the giver for a third wallet, while it stays away (the transfer's time)
    awayAt: timestamp("away_at", { mode: "string", withTimezone: true }),
    // the receiver closed it by hand; `verified_at` is set too, with no transfer behind it
    confirmedAt: timestamp("confirmed_at", { mode: "string", withTimezone: true }),
    txHash: text("tx_hash"),
    verifiedObjektId: varchar("verified_objekt_id", { length: 255 }),
    // the indexer's transfer row, kept for debugging; a re-index gives it a new id, so nothing reads it
    transferId: uuid("transfer_id"),
  },
  (t) => [
    index("trade_leg_trade_id_idx").on(t.tradeId),
    index("trade_leg_open_idx")
      .on(t.tradeId)
      .where(sql`open`),
    uniqueIndex("trade_leg_transfer_id_uniq").on(t.transferId),
    // one transfer verifies at most one leg anywhere; hash and token survive a re-index
    uniqueIndex("trade_leg_transfer_uniq")
      .on(t.txHash, t.verifiedObjektId)
      .where(sql`tx_hash IS NOT NULL`),
    // an objekt sits in at most one open trade; accept relies on this to settle races
    uniqueIndex("trade_leg_reserved")
      .on(t.objektId)
      .where(sql`open AND objekt_id IS NOT NULL`),
    index("trade_leg_from_user_id_idx").on(t.fromUserId),
    index("trade_leg_to_user_id_idx").on(t.toUserId),
  ],
);

/** Another copy of a specific leg's collection the giver sent the receiver, for the receiver to accept or decline. */
export const tradeSubstitute = pgTable(
  "trade_substitute",
  {
    id: serial("id").primaryKey(),
    tradeLegId: integer("trade_leg_id")
      .notNull()
      .references(() => tradeLeg.id, { onDelete: "cascade" }),
    txHash: text("tx_hash").notNull(),
    // the transfer's token_id
    objektId: varchar("objekt_id", { length: 255 }).notNull(),
    transferredAt: timestamp("transferred_at", { mode: "string", withTimezone: true }).notNull(),
    status: text("status")
      .$type<"pending" | "accepted" | "declined">()
      .notNull()
      .default("pending"),
    decidedAt: timestamp("decided_at", { mode: "string", withTimezone: true }),
    // when a pending copy counts as accepted; null until the worker first sees the copy
    acceptBy: timestamp("accept_by", { mode: "string", withTimezone: true }),
    remindedAt: timestamp("reminded_at", { mode: "string", withTimezone: true }),
    autoAccepted: boolean("auto_accepted").notNull().default(false),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    // not unique without the leg: one copy may wait against legs of two trades
    uniqueIndex("trade_substitute_transfer_uniq").on(t.tradeLegId, t.txHash, t.objektId),
    check("trade_substitute_status", sql`${t.status} IN ('pending', 'accepted', 'declined')`),
  ],
);

/**
 * A party's request to end an in-progress trade by agreement. A pending row counts only while its
 * trade is `in_progress`: a trade that ends another way leaves it pending, and reads gate on that.
 */
export const tradeCancelRequest = pgTable(
  "trade_cancel_request",
  {
    id: serial("id").primaryKey(),
    tradeId: integer("trade_id")
      .notNull()
      .references(() => trade.id, { onDelete: "cascade" }),
    askedBy: text("asked_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    askedAt: timestamp("asked_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
    status: text("status")
      .$type<"pending" | "accepted" | "declined" | "withdrawn">()
      .notNull()
      .default("pending"),
    answeredAt: timestamp("answered_at", { mode: "string", withTimezone: true }),
  },
  (t) => [
    uniqueIndex("trade_cancel_request_pending_uniq")
      .on(t.tradeId)
      .where(sql`status = 'pending'`),
    index("trade_cancel_request_trade_id_idx").on(t.tradeId, t.askedAt),
    check(
      "trade_cancel_request_status",
      sql`${t.status} IN ('pending', 'accepted', 'declined', 'withdrawn')`,
    ),
  ],
);

export const tradeFeedback = pgTable(
  "trade_feedback",
  {
    tradeId: integer("trade_id")
      .notNull()
      .references(() => trade.id, { onDelete: "cascade" }),
    fromUserId: text("from_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    toUserId: text("to_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    rating: text("rating").$type<"positive" | "neutral" | "negative">().notNull(),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.tradeId, t.fromUserId] }),
    index("trade_feedback_to_user_id_idx").on(t.toUserId),
    check("trade_feedback_rating", sql`${t.rating} IN ('positive', 'neutral', 'negative')`),
    check("trade_feedback_not_self", sql`${t.fromUserId} <> ${t.toUserId}`),
  ],
);

export const messagePref = pgTable(
  "message_pref",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    allow: text("allow").$type<"anyone" | "nobody">().notNull().default("anyone"),
    showActivity: boolean("show_activity").notNull().default(true),
    requestsSeenMessageId: bigint("requests_seen_message_id", { mode: "number" }),
  },
  (t) => [check("message_pref_allow", sql`${t.allow} IN ('anyone', 'nobody')`)],
);

export const userBlock = pgTable(
  "user_block",
  {
    blockerId: text("blocker_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    blockedId: text("blocked_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.blockerId, t.blockedId] }),
    index("user_block_blocked_id_idx").on(t.blockedId),
    check("user_block_not_self", sql`${t.blockerId} <> ${t.blockedId}`),
  ],
);

export const report = pgTable(
  "report",
  {
    id: serial("id").primaryKey(),
    reporterId: text("reporter_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    targetUserId: text("target_user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // the excerpt is the evidence, so the report outlives the conversation
    conversationId: integer("conversation_id").references(() => conversation.id, {
      onDelete: "set null",
    }),
    reason: text("reason")
      .$type<"scam" | "harassment" | "spam" | "impersonation" | "other">()
      .notNull(),
    note: text("note"),
    excerpt: jsonb("excerpt"),
    status: text("status").$type<"open" | "dismissed" | "actioned">().notNull().default("open"),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedBy: text("resolved_by").references(() => user.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { mode: "string", withTimezone: true }),
    tradeId: integer("trade_id").references((): AnyPgColumn => trade.id, { onDelete: "set null" }),
    // a snapshot plus the list id, with no foreign key: it outlives the list and the account
    post: jsonb("post"),
  },
  (t) => [
    index("report_trade_id_idx")
      .on(t.tradeId)
      .where(sql`trade_id IS NOT NULL`),
    index("report_status_target_idx").on(t.status, t.targetUserId),
    index("report_target_user_id_idx").on(t.targetUserId),
    index("report_reporter_target_idx").on(t.reporterId, t.targetUserId, t.createdAt.desc()),
    check(
      "report_reason",
      sql`${t.reason} IN ('scam', 'harassment', 'spam', 'impersonation', 'other')`,
    ),
    check("report_status", sql`${t.status} IN ('open', 'dismissed', 'actioned')`),
    check("report_note_length", sql`char_length(${t.note}) <= 500`),
  ],
);

export const addressLinkEvent = pgTable(
  "address_link_event",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    address: citext("address", { length: 42 }).notNull(),
    // no foreign keys on userId and actorId: an event outlives its account
    userId: text("user_id").notNull(),
    event: text("event").$type<"linked" | "unlinked">().notNull(),
    reason: text("reason")
      .$type<"verified" | "user" | "account_deleted" | "staff_move" | "staff_unlink" | "backfill">()
      .notNull(),
    actorId: text("actor_id"),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("address_link_event_address_idx").on(t.address, t.createdAt.desc()),
    index("address_link_event_user_idx").on(t.userId, t.createdAt.desc()),
    check("address_link_event_event", sql`${t.event} IN ('linked', 'unlinked')`),
    check(
      "address_link_event_reason",
      sql`${t.reason} IN ('verified', 'user', 'account_deleted', 'staff_move', 'staff_unlink', 'backfill')`,
    ),
    check(
      "address_link_event_actor",
      sql`(${t.reason} IN ('staff_move', 'staff_unlink')) = (${t.actorId} IS NOT NULL)`,
    ),
  ],
);

export const messageFlag = pgTable(
  "message_flag",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // no foreign key: a flag outlives its message, and is never joined to it
    messageId: bigint("message_id", { mode: "number" }).notNull(),
    category: text("category").$type<"send_first" | "outside_payment">().notNull(),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("message_flag_user_category_idx").on(t.userId, t.category),
    check("message_flag_category", sql`${t.category} IN ('send_first', 'outside_payment')`),
  ],
);

export const userSanction = pgTable(
  "user_sanction",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    type: text("type").$type<"warn" | "chat_mute" | "trade_block" | "ban">().notNull(),
    reason: text("reason").notNull(),
    expiresAt: timestamp("expires_at", { mode: "string", withTimezone: true }),
    issuedBy: text("issued_by").references(() => user.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    revokedAt: timestamp("revoked_at", { mode: "string", withTimezone: true }),
    revokedBy: text("revoked_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    index("user_sanction_user_id_idx").on(t.userId),
    index("user_sanction_active_idx")
      .on(t.userId, t.type)
      .where(sql`revoked_at IS NULL`),
    check("user_sanction_type", sql`${t.type} IN ('warn', 'chat_mute', 'trade_block', 'ban')`),
  ],
);

export const modAudit = pgTable(
  "mod_audit",
  {
    id: serial("id").primaryKey(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action")
      .$type<
        | "dismiss"
        | "warn"
        | "chat_mute"
        | "trade_block"
        | "ban"
        | "revoke"
        | "set_role"
        | "address_move"
        | "address_unlink"
        | "account_deleted"
        | "banner_remove"
        | "collection_override"
        | "collection_refresh"
      >()
      .notNull(),
    targetUserId: text("target_user_id").references(() => user.id, { onDelete: "set null" }),
    reportIds: integer("report_ids").array(),
    detail: jsonb("detail"),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("mod_audit_target_created_idx").on(t.targetUserId, t.createdAt.desc())],
);

export const pins = pgTable(
  "pins",
  {
    id: serial("id").primaryKey(),
    address: citext("address", { length: 42 }).notNull(),
    tokenId: integer("token_id").notNull(),
    order: integer("order"),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("pins_token_id_idx").on(t.tokenId),
    uniqueIndex("pins_address_token_id_idx").on(t.address, t.tokenId),
  ],
);

export const lockedObjekts = pgTable(
  "locked_objekts",
  {
    id: serial("id").primaryKey(),
    address: citext("address", { length: 42 }).notNull(),
    tokenId: integer("token_id").notNull(),
  },
  (t) => [
    index("locked_objekts_token_id_idx").on(t.tokenId),
    uniqueIndex("locked_objekts_address_token_id_idx").on(t.address, t.tokenId),
  ],
);

export const currencyRates = pgTable("currency_rates", {
  code: varchar("code", { length: 10 }).primaryKey(),
  rate: real("rate").notNull(),
  updatedAt: timestamp("updated_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
});

export const collectionPriceHistory = pgTable(
  "collection_price_history",
  {
    collectionSlug: varchar("collection_slug", { length: 255 }).notNull(),
    date: date("date", { mode: "string" }).notNull(),
    floorUsd: real("floor_usd").notNull(),
    medianUsd: real("median_usd").notNull(),
    listingCount: integer("listing_count").notNull(),
    pricedCount: integer("priced_count").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.collectionSlug, t.date] }),
    index("collection_price_history_date_idx").on(t.date),
  ],
);

// A user's connected Cosmo sign-in. The sealed cookie carries its owner in its AAD
// (`packages/lib/src/server/sealed.ts`), so a copy onto another row or user fails to open.
export const cosmoSession = pgTable(
  "cosmo_session",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cosmoAddress: citext("cosmo_address", { length: 42 }).notNull(),
    cosmoNickname: text("cosmo_nickname").notNull(),
    cookieSealed: text("cookie_sealed"),
    cookieExpiresAt: timestamp("cookie_expires_at", {
      mode: "string",
      withTimezone: true,
    }).notNull(),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    nextSyncAt: timestamp("next_sync_at", { mode: "string", withTimezone: true })
      .notNull()
      .defaultNow(),
    syncCursor: jsonb("sync_cursor").$type<{
      artist: string;
      page: number;
      // counts of this sync so far, carried across runs; absent on a cursor from before they were
      stats?: { seen: number; recorded: number; applied: number; skipped: number };
    }>(),
    lastUsedAt: timestamp("last_used_at", { mode: "string", withTimezone: true }),
    lastAttemptAt: timestamp("last_attempt_at", { mode: "string", withTimezone: true }),
    lastSyncedAt: timestamp("last_synced_at", { mode: "string", withTimezone: true }),
    syncRequestedAt: timestamp("sync_requested_at", { mode: "string", withTimezone: true }),
    deadAt: timestamp("dead_at", { mode: "string", withTimezone: true }),
    lastError: text("last_error").$type<
      | "session_dead"
      | "session_expired"
      | "cosmo_unavailable"
      | "unexpected_response"
      | "key_unreadable"
    >(),
    lastSync: jsonb("last_sync").$type<{
      seen: number;
      recorded: number;
      applied: number;
      skipped: number;
    }>(),
    // set when the expiry notice goes out; every connect clears it so the next cycle notifies again
    expiryNotifiedAt: timestamp("expiry_notified_at", { mode: "string", withTimezone: true }),
    // connected under the consent text that covers objekt details; a row from before stays false
    // until its owner reconnects, and gives media only
    objektsConsented: boolean("objekts_consented").notNull().default(false),
  },
  (t) => [
    index("cosmo_session_user_id_idx").on(t.userId),
    uniqueIndex("cosmo_session_address_idx").on(t.cosmoAddress),
    // the worker's due-time scan reads only live rows
    index("cosmo_session_next_sync_idx")
      .on(t.nextSyncAt)
      .where(sql`dead_at IS NULL`),
    // a live row has a cookie, a dead row has none
    check(
      "cosmo_session_cookie_live",
      sql`(${t.deadAt} IS NULL) = (${t.cookieSealed} IS NOT NULL)`,
    ),
    check(
      "cosmo_session_last_error_chk",
      sql`${t.lastError} IN ('session_dead', 'session_expired', 'cosmo_unavailable', 'unexpected_response', 'key_unreadable')`,
    ),
  ],
);

// What connected sessions reported about each collection. It names no session or user: the site
// keeps no record of which account shared which collection. The worker applies it onto the indexer.
export const collectionMedia = pgTable("collection_media", {
  slug: varchar("slug", { length: 255 }).primaryKey(),
  // The sources are Cosmo's URLs, so they are not bound by the indexer column's 255.
  frontMedia: varchar("front_media", { length: 1024 }),
  bandImageUrl: varchar("band_image_url", { length: 1024 }),
  // Our copy of the motion video; the apply writes it onto the indexer's `front_media`.
  frontMediaCopy: varchar("front_media_copy", { length: 255 }),
  frontMediaFailedAt: timestamp("front_media_failed_at", { mode: "string", withTimezone: true }),
  hasVoice: boolean("has_voice").notNull().default(false),
  backImage: text("back_image"),
  accentColor: text("accent_color"),
  textColor: text("text_color"),
  observedAt: timestamp("observed_at", { mode: "string", withTimezone: true })
    .notNull()
    .defaultNow(),
  confirmedAt: timestamp("confirmed_at", { mode: "string", withTimezone: true })
    .notNull()
    .defaultNow(),
});

// Cosmo's latest read of one token, kept for good. It names no user, session or address
// and has no foreign key, so no account path can cascade into it.
export const cosmoObjekt = pgTable(
  "cosmo_objekt",
  {
    tokenId: varchar("token_id", { length: 20 }).primaryKey(),
    slug: varchar("slug", { length: 255 }).notNull(),
    objektNo: integer("objekt_no").notNull(),
    transferable: boolean("transferable").notNull(),
    nonTransferableReason: varchar("non_transferable_reason", { length: 64 }),
    usedForGrid: boolean("used_for_grid").notNull(),
    chainHeight: integer("chain_height").notNull(),
    observedAt: timestamp("observed_at", { mode: "string", withTimezone: true }).notNull(),
    // the indexer's received_at when the read was recorded; null when the indexer lacked the token
    receivedAt: timestamp("received_at", { mode: "string", withTimezone: true }),
    serialEligible: boolean("serial_eligible"),
    serialDue: boolean("serial_due").notNull().default(true),
    serialCheckedAt: timestamp("serial_checked_at", { mode: "string", withTimezone: true }),
    transferableDue: boolean("transferable_due").notNull().default(true),
    transferableOutcome: text("transferable_outcome"),
    transferableCheckedAt: timestamp("transferable_checked_at", {
      mode: "string",
      withTimezone: true,
    }),
  },
  (t) => [
    check("cosmo_objekt_token_id_check", sql`${t.tokenId} ~ '^[0-9]+$'`),
    check("cosmo_objekt_objekt_no_check", sql`${t.objektNo} > 0`),
    check(
      "cosmo_objekt_reason_check",
      sql`${t.nonTransferableReason} IS NULL OR ${t.nonTransferableReason} ~ '^[a-z0-9-]+$'`,
    ),
    check(
      "cosmo_objekt_outcome_check",
      sql`${t.transferableOutcome} IS NULL OR ${t.transferableOutcome} IN ('matched','moved','chain_newer','spin','missing','report_untransferable','report_transferable','written_untransferable','written_transferable','raced')`,
    ),
    index("cosmo_objekt_confirmed_idx")
      .on(t.slug)
      .where(sql`${t.serialEligible}`),
    index("cosmo_objekt_serial_due_idx")
      .on(t.slug)
      .where(sql`${t.serialDue}`),
    index("cosmo_objekt_transferable_due_idx")
      .on(t.observedAt)
      .where(sql`${t.transferableDue}`),
  ],
);

// The Cosmo-confirmed transferable value of one token, kept for good. Written only by the
// apply step's outcome statement, never by the per-read upsert into `cosmo_objekt`.
export const cosmoTransferable = pgTable(
  "cosmo_transferable",
  {
    tokenId: varchar("token_id", { length: 20 }).primaryKey(),
    transferable: boolean("transferable").notNull(),
    observedAt: timestamp("observed_at", { mode: "string", withTimezone: true }).notNull(),
    chainHeight: integer("chain_height").notNull(),
    receivedAt: timestamp("received_at", { mode: "string", withTimezone: true }).notNull(),
    confirmedAt: timestamp("confirmed_at", { mode: "string", withTimezone: true }).notNull(),
    supersededAt: timestamp("superseded_at", { mode: "string", withTimezone: true }),
    supersededBlock: integer("superseded_block"),
  },
  (t) => [
    check("cosmo_transferable_token_id_check", sql`${t.tokenId} ~ '^[0-9]+$'`),
    check(
      "cosmo_transferable_superseded_check",
      sql`(${t.supersededAt} IS NULL) = (${t.supersededBlock} IS NULL)`,
    ),
  ],
);

export type AccessToken = typeof accessToken.$inferSelect;
export type UserAddress = typeof userAddress.$inferSelect;
export type Pin = typeof pins.$inferSelect;
export type CosmoSession = typeof cosmoSession.$inferSelect;
export type CollectionMedia = typeof collectionMedia.$inferSelect;
export type CosmoObjekt = typeof cosmoObjekt.$inferSelect;
export type CosmoTransferable = typeof cosmoTransferable.$inferSelect;

export type User = typeof user.$inferSelect;
export type Session = typeof session.$inferSelect;
export type Account = typeof account.$inferSelect;
export type Verification = typeof verification.$inferSelect;
export type List = typeof lists.$inferSelect;
export type ListEntry = typeof listEntries.$inferSelect;
export type Offer = typeof offer.$inferSelect;
export type OfferItem = typeof offerItem.$inferSelect;
export type Trade = typeof trade.$inferSelect;
