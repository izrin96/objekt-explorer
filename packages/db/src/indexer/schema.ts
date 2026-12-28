import type { IndexedArtist } from "@repo/cosmo/types/common";
import { sql } from "drizzle-orm";
import {
  pgTable,
  uuid,
  varchar,
  integer,
  text,
  timestamp,
  numeric,
  boolean,
  index,
  uniqueIndex,
  unique,
  bigserial,
  jsonb,
  check,
} from "drizzle-orm/pg-core";

export const collections = pgTable(
  "collection",
  {
    id: uuid().primaryKey(),
    contract: text().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull(),
    slug: text().notNull(),
    collectionId: text("collection_id").notNull(),
    season: text().notNull(),
    member: text().notNull(),
    members: text().array().notNull().default([]),
    artist: text().notNull().$type<IndexedArtist>(),
    collectionNo: text("collection_no").notNull(),
    class: text().notNull(),
    thumbnailImage: text("thumbnail_image").notNull(),
    frontImage: text("front_image").notNull(),
    backImage: text("back_image").notNull(),
    backgroundColor: text("background_color").notNull(),
    textColor: text("text_color").notNull(),
    accentColor: text("accent_color").notNull(),
    comoAmount: integer("como_amount").notNull(),
    onOffline: text("on_offline").notNull().$type<"online" | "offline">(),
    bandImageUrl: varchar("band_image_url", { length: 255 }),
    frontMedia: varchar("front_media", { length: 255 }),
    hasAudio: boolean("has_audio").notNull().default(false),
    processedThumbnailImage: varchar("processed_thumbnail_image", { length: 512 }),
    processedFrontImage: varchar("processed_front_image", { length: 512 }),
    processedBackImage: varchar("processed_back_image", { length: 512 }),
    imageSyncHash: varchar("image_sync_hash", { length: 32 }),
    serialBatches: jsonb("serial_batches").$type<{ start: number; end: number }[]>(),
    serialAnchors:
      jsonb("serial_anchors").$type<
        { tokenId: number; serial: number; note: string; addedAt: string; own?: true }[]
      >(),
    gridFittedAt: timestamp("grid_fitted_at", { withTimezone: true, mode: "string" }),
    sourceTextColor: text("source_text_color"),
    sourceBackgroundColor: text("source_background_color"),
    // true when staff pinned that override so Cosmo's colour never replaces it; null and false
    // both mean a fill. Nullable because the indexer's upsert writes NULL for a field it never sets
    textColorPinned: boolean("text_color_pinned"),
    backgroundColorPinned: boolean("background_color_pinned"),
  },
  (table) => [
    check(
      "collection_staff_colors",
      sql`(${table.sourceTextColor} IS NULL OR ${table.textColor} ~ '^#[0-9a-f]{6}$') AND (${table.sourceBackgroundColor} IS NULL OR ${table.backgroundColor} ~ '^#[0-9a-f]{6}$')`,
    ),
    check(
      "collection_staff_pins",
      sql`(${table.textColorPinned} IS NOT TRUE OR ${table.sourceTextColor} IS NOT NULL) AND (${table.backgroundColorPinned} IS NOT TRUE OR ${table.sourceBackgroundColor} IS NOT NULL)`,
    ),
    index("IDX_429351eac26f87942861266e48").using("btree", table.onOffline.asc().nullsLast()),
    index("IDX_6f89ec57ebbfd978e196751051").using("btree", table.artist.asc().nullsLast()),
    uniqueIndex("IDX_75a6fd6eedd7fa7378de400b0a").using("btree", table.slug.asc().nullsLast()),
    index("IDX_76242b6e82adf6f4ab4b388858").using("btree", table.member.asc().nullsLast()),
    index("idx_collection_members").using("gin", table.members),
    index("IDX_81f585f60e03d2dc803d8a4945").using("btree", table.season.asc().nullsLast()),
    index("IDX_a8dbe2a49e54f73e2e7063dbb0").using("btree", table.collectionNo.asc().nullsLast()),
    index("idx_como_calendar").using(
      "btree",
      table.class.asc().nullsLast(),
      table.artist.asc().nullsLast(),
      table.id.asc().nullsLast(),
    ),
    index("IDX_d01899107849250643b52f2324").using("btree", table.class.asc().nullsLast()),
    index("IDX_e814aff6539600dfcc88af41fc").using("btree", table.contract.asc().nullsLast()),
    index("IDX_f2c977a66579d262693a8cdbcd").using("btree", table.createdAt.asc().nullsLast()),
  ],
);

export const comoBalances = pgTable(
  "como_balance",
  {
    id: uuid().primaryKey(),
    owner: text().notNull(),
    amount: numeric().notNull(),
    tokenId: numeric("token_id").notNull(),
  },
  (table) => [
    index("IDX_como_balance_owner_token_id").using(
      "btree",
      table.owner.asc().nullsLast(),
      table.tokenId.asc().nullsLast(),
    ),
    index("IDX_d840d7bff36ad3e0d91ea8b680").using("btree", table.amount.asc().nullsLast()),
    unique("UQ_como_balance_owner_token_id").on(table.owner, table.tokenId),
  ],
);

export const objekts = pgTable(
  "objekt",
  {
    id: varchar().primaryKey(),
    owner: text().notNull(),
    mintedAt: timestamp("minted_at", { withTimezone: true, mode: "string" }).notNull(),
    receivedAt: timestamp("received_at", { withTimezone: true, mode: "string" }).notNull(),
    serial: integer().notNull(),
    transferable: boolean().notNull(),
    collectionId: uuid("collection_id").references(() => collections.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
  },
  (table) => [
    index("IDX_19209bac5cab521e9327f74013").using("btree", table.serial.asc().nullsLast()),
    index("IDX_objekt_collection_owner").using(
      "btree",
      table.collectionId.asc().nullsLast(),
      table.owner.asc().nullsLast(),
    ),
    // in prod as `(collection_id) INCLUDE (id, serial, minted_at)`; Drizzle cannot express INCLUDE
    index("idx_objekt_collection_cover").using("btree", table.collectionId.asc().nullsLast()),
    index("idx_objekt_collection_serial").using(
      "btree",
      table.collectionId.asc().nullsLast(),
      table.serial.asc().nullsLast(),
    ),
    index("idx_objekt_minted_at").using("btree", table.mintedAt.asc().nullsLast()),
    index("idx_objekt_owner_collection_id").using(
      "btree",
      table.owner.asc().nullsLast(),
      table.collectionId.asc().nullsLast(),
    ),
    index("idx_objekt_owner_received_id").using(
      "btree",
      table.owner.asc().nullsLast(),
      table.receivedAt.desc().nullsFirst(),
      table.id.desc().nullsFirst(),
    ),
    // in prod with `INCLUDE (received_at)`; Drizzle cannot express INCLUDE
    index("idx_objekt_spin_held")
      .using(
        "btree",
        table.collectionId.asc().nullsLast(),
        table.serial.asc().nullsLast(),
        table.id.asc().nullsLast(),
      )
      .where(sql`(owner = '0xd3d5f29881ad87bb10c1100e2c709c9596de345f'::text)`),
    index("idx_objekt_spin_transferable")
      .using("btree", table.id.asc().nullsLast())
      .where(sql`((owner = '0xd3d5f29881ad87bb10c1100e2c709c9596de345f'::text) AND transferable)`),
  ],
);

export const listEventOutbox = pgTable(
  "list_event_outbox",
  {
    id: bigserial("id", { mode: "bigint" }).primaryKey(),
    transferId: varchar("transfer_id", { length: 36 }).notNull(),
    fromAddress: text("from_address").notNull(),
    toAddress: text("to_address").notNull(),
    collectionId: varchar("collection_id", { length: 36 }).notNull(),
    tokenId: text("token_id").notNull(),
    timestamp: timestamp("timestamp", {
      mode: "string",
      withTimezone: true,
    }).notNull(),
    createdAt: timestamp("created_at", {
      mode: "string",
      withTimezone: true,
    })
      .notNull()
      .defaultNow(),
    blockNumber: integer("block_number"),
  },
  (t) => [index("idx_list_event_outbox_created_at").on(t.createdAt)],
);

export const transfers = pgTable(
  "transfer",
  {
    id: uuid().primaryKey(),
    from: text().notNull(),
    to: text().notNull(),
    timestamp: timestamp({ withTimezone: true, mode: "string" }).notNull(),
    tokenId: text("token_id").notNull(),
    hash: text().notNull(),
    objektId: varchar("objekt_id").references(() => objekts.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
    collectionId: uuid("collection_id").references(() => collections.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
  },
  (table) => [
    index("idx_transfer_collection_from_id").using(
      "btree",
      table.collectionId.asc().nullsLast(),
      table.from.asc().nullsLast(),
      table.id.desc().nullsFirst(),
    ),
    index("idx_transfer_collection_to_id").using(
      "btree",
      table.collectionId.asc().nullsLast(),
      table.to.asc().nullsLast(),
      table.id.desc().nullsFirst(),
    ),
    index("idx_transfer_collection_ts_id").using(
      "btree",
      table.collectionId.asc().nullsLast(),
      table.timestamp.desc().nullsFirst(),
      table.id.desc().nullsFirst(),
    ),
    index("idx_transfer_from_ts_id").using(
      "btree",
      table.from.asc().nullsLast(),
      table.timestamp.desc().nullsFirst(),
      table.id.desc().nullsFirst(),
    ),
    index("idx_transfer_mint_collection_ts_id")
      .using(
        "btree",
        table.collectionId.asc().nullsLast(),
        table.timestamp.desc().nullsFirst(),
        table.id.desc().nullsFirst(),
      )
      .where(sql`("from" = '0x0000000000000000000000000000000000000000'::text)`),
    index("idx_transfer_mint_spin_ts")
      .using("btree", table.timestamp.desc().nullsFirst(), table.id.desc().nullsFirst())
      .where(
        sql`(("from" = '0x0000000000000000000000000000000000000000'::text) AND ("to" = '0xd3d5f29881ad87bb10c1100e2c709c9596de345f'::text))`,
      ),
    index("idx_transfer_mint_to_ts_id")
      .using(
        "btree",
        table.to.asc().nullsLast(),
        table.timestamp.desc().nullsFirst(),
        table.id.desc().nullsFirst(),
      )
      .where(sql`("from" = '0x0000000000000000000000000000000000000000'::text)`),
    index("idx_transfer_objekt_timestamp_desc").using(
      "btree",
      table.objektId.asc().nullsLast(),
      table.timestamp.desc().nullsFirst(),
    ),
    index("idx_transfer_spin_collection_ts")
      .using(
        "btree",
        table.collectionId.asc().nullsLast(),
        table.timestamp.desc().nullsFirst(),
        table.id.desc().nullsFirst(),
      )
      .where(sql`("to" = '0xd3d5f29881ad87bb10c1100e2c709c9596de345f'::text)`),
    index("idx_transfer_spin_ts")
      .using("btree", table.timestamp.desc().nullsFirst(), table.id.desc().nullsFirst())
      .where(sql`("to" = '0xd3d5f29881ad87bb10c1100e2c709c9596de345f'::text)`),
    index("idx_transfer_to_ts_id").using(
      "btree",
      table.to.asc().nullsLast(),
      table.timestamp.desc().nullsFirst(),
      table.id.desc().nullsFirst(),
    ),
    index("idx_transfer_ts_id").using(
      "btree",
      table.timestamp.desc().nullsFirst(),
      table.id.desc().nullsFirst(),
    ),
    index("idx_transfer_type_transfer_collection_ts_id")
      .using(
        "btree",
        table.collectionId.asc().nullsLast(),
        table.timestamp.desc().nullsFirst(),
        table.id.desc().nullsFirst(),
      )
      .where(
        sql`(("from" != '0x0000000000000000000000000000000000000000'::text) AND ("to" != '0xd3d5f29881ad87bb10c1100e2c709c9596de345f'::text))`,
      ),
  ],
);

export const votes = pgTable(
  "vote",
  {
    id: uuid().primaryKey(),
    from: text().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).notNull(),
    pollId: integer("poll_id").notNull(),
    amount: numeric().notNull(),
    blockNumber: integer("block_number"),
    hash: text(),
    tokenId: integer("token_id").notNull(),
    logIndex: integer("log_index").notNull(),
    candidateId: integer("candidate_id"),
  },
  (table) => [
    index("IDX_0d7459852150cf964af26adcf6").using("btree", table.pollId.asc().nullsLast()),
    index("IDX_41065267c13533592a24836335").using("btree", table.createdAt.asc().nullsLast()),
    index("IDX_701e95fc921b4ca38caa9a4a2c").using("btree", table.amount.asc().nullsLast()),
    index("IDX_8ea4539f32b721cfed8cb4796c").using("btree", table.from.asc().nullsLast()),
    index("idx_vote_revealed")
      .using("btree", table.pollId.asc().nullsLast(), table.blockNumber.asc().nullsLast())
      .where(sql`(candidate_id IS NOT NULL)`),
    index("idx_vote_token_id").using("btree", table.tokenId.asc().nullsLast()),
  ],
);

export const pendingTransfers = pgTable(
  "pending_transfer",
  {
    id: varchar({ length: 36 }).primaryKey(),
    tokenId: text("token_id").notNull(),
    from: text().notNull(),
    to: text().notNull(),
    timestamp: timestamp({ withTimezone: true, mode: "string" }).notNull(),
    hash: text().notNull(),
    blockNumber: integer("block_number").notNull(),
    logIndex: integer("log_index").notNull(),
  },
  (table) => [
    index("idx_pending_transfer_token_id").using("btree", table.tokenId.asc().nullsLast()),
  ],
);

export const transferabilityUpdates = pgTable(
  "transferability_update",
  {
    id: varchar({ length: 36 }).primaryKey(),
    tokenId: text("token_id").notNull(),
    transferable: boolean().notNull(),
    blockNumber: integer("block_number").notNull(),
    transactionIndex: integer("transaction_index").notNull(),
    hash: text().notNull(),
    appliedAt: timestamp("applied_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    index("idx_transferability_update_token_id").using("btree", table.tokenId.asc().nullsLast()),
    index("idx_transferability_update_block_number").using(
      "btree",
      table.blockNumber.asc().nullsLast(),
    ),
    index("idx_transferability_update_applied_at").using(
      "btree",
      table.appliedAt.asc().nullsLast(),
    ),
  ],
);

export type Transfer = typeof transfers.$inferSelect;
export const addressMap = pgTable(
  "address_map",
  {
    abstractAddress: text("abstract_address").primaryKey(),
    // Subsquid rolls a hot block back with raw `WHERE id = $1`, so the indexer needs the name
    id: text().generatedAlwaysAs(sql`abstract_address`),
    baseAddress: text("base_address").notNull(),
    source: text({ enum: ["objekt", "nickname", "remint", "refresh"] }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
    appliedAt: timestamp("applied_at", { withTimezone: true, mode: "string" }),
  },
  (table) => [
    index("idx_address_map_base_address").using("btree", table.baseAddress.asc().nullsLast()),
    index("idx_address_map_unapplied")
      .using("btree", table.abstractAddress.asc().nullsLast())
      .where(sql`(applied_at IS NULL)`),
    check(
      "address_map_source",
      sql`source = ANY (ARRAY['objekt'::text, 'nickname'::text, 'remint'::text, 'refresh'::text])`,
    ),
  ],
);

/** Written by the worker alone. No row means not known to be a reprint. */
export const objektVariants = pgTable(
  "objekt_variant",
  {
    tokenId: varchar("token_id").primaryKey(),
    variant: text({ enum: ["reprint", "original"] }).notNull(),
    source: text({ enum: ["sale", "spin", "grid", "cosmo"] }).notNull(),
    decidedAt: timestamp("decided_at", { withTimezone: true, mode: "string" })
      .notNull()
      .defaultNow(),
  },
  () => [
    check(
      "objekt_variant_source",
      sql`(source = 'cosmo'::text) OR ((variant = 'reprint'::text) AND (source = ANY (ARRAY['sale'::text, 'spin'::text, 'grid'::text])))`,
    ),
    check("objekt_variant_variant", sql`variant = ANY (ARRAY['reprint'::text, 'original'::text])`),
  ],
);

export type Objekt = typeof objekts.$inferSelect;
export type Collection = typeof collections.$inferSelect;
export type ComoBalance = typeof comoBalances.$inferSelect;
export type Vote = typeof votes.$inferSelect;
export type ListEventOutbox = typeof listEventOutbox.$inferSelect;
