import { OBJEKT_VERSIONS } from "@repo/lib/reprint";
import type { ListObjekt } from "@repo/lib/types/objekt";
import * as z from "zod";

import { PICKER_SORTS } from "../constants";
import { addressInputSchema, addressSchema } from "./common/address";
import { artistDescription, artistsArraySchema } from "./common/artist";
import { candidateCursorSchema } from "./common/cursor";
import { collectionFiltersSchema } from "./common/filters";
import { indexedObjektSchema, ownedObjektSchema, reprintSchema } from "./common/objekt";
import { queryArray } from "./common/query";
import { normalizeUserText } from "./common/user-text";
import type { ObjektPreview } from "./objekts";
import { publicProfileSchema, publicUserSchema } from "./profile";
import { listRatioSchema, postRatioSchema, tradeRatioSchema } from "./trade-ratio";

export const listTypeSchema = z.enum(["general", "sale", "have", "want"]);
export type ListType = z.infer<typeof listTypeSchema>;

/**
 * Whether the list's Show on Trade switch can be on: a want list any time, a have or sale list
 * only while bound to a Cosmo profile, since matching reads that profile's holdings.
 */
export function canBeOnTrade(type: ListType, isProfileBind: boolean) {
  return type === "want" || ((type === "have" || type === "sale") && isProfileBind);
}

/**
 * Whether a list takes part in its owner's own matches and alerts: every list but a post's own
 * (post-only) list while its side is off Trade.
 */
export function inOwnMatches(list: { postOnly?: boolean; discoverable?: boolean | null }) {
  return !list.postOnly || !!list.discoverable;
}

export function needsTradeHandle(list: {
  listType: ListType;
  isProfileBind: boolean;
  discoverable?: boolean | null;
  profileAddress: string | null;
  linkedList?: { profileAddress: string | null } | null;
}) {
  return (
    !!list.discoverable &&
    canBeOnTrade(list.listType, list.isProfileBind) &&
    !list.profileAddress &&
    !list.linkedList?.profileAddress
  );
}

/** Which side of a trade a list stands for: a sale list offers its objekts as a have list does. */
export function tradeSideOf(type: ListType): "have" | "want" | null {
  if (type === "want") return "want";
  return type === "have" || type === "sale" ? "have" : null;
}

type TradeListRef = { id: number; listType: ListType; linkedListId: number | null };

/**
 * The sides a list compares when it is picked on its own: its own, and the other side when it
 * links to a list in `onTrade` that stands for it. With no such link it compares one way.
 */
export function pickedSides<L extends TradeListRef>(list: L, onTrade: readonly L[]) {
  const own = tradeSideOf(list.listType);
  const paired = onTrade.find((other) => {
    const side = tradeSideOf(other.listType);
    return other.id === list.linkedListId && side !== null && side !== own;
  });
  const ids = (side: "have" | "want") =>
    [list, paired].flatMap((l) => (l && tradeSideOf(l.listType) === side ? [l.id] : []));
  return { haveListIds: ids("have"), wantListIds: ids("want"), paired };
}

export function canHoldSets(type: ListType, isProfileBind: boolean) {
  return (type === "have" || type === "sale") && isProfileBind;
}

export const versionSchema = z.enum(OBJEKT_VERSIONS);

/** Whether Set note writes its notes; a sale list's are part of its asks. */
export const takesNote = (type: ListType) => type !== "sale";

export function takesVersion(type: ListType, isProfileBind: boolean) {
  return type === "sale" && !isProfileBind;
}

export function holdsVersion(type: ListType, isProfileBind: boolean) {
  return type === "want" || takesVersion(type, isProfileBind);
}

export const LIST_SETS_MAX = 500;
export const SET_SIZE_MIN = 2;
export const SET_SIZE_MAX = 200;
export const SET_PRICE_MAX = 9_999_999_999.99;

const baseListSchema = z.object({
  id: z.number(),
  slug: z.string(),
  name: z.string(),
  listType: listTypeSchema,
  isProfileBind: z.boolean(),
  profileSlug: z.string().nullable(),
  profileAddress: z.string().nullable(),
  currency: z.string().nullable(),
  hideSerial: z.boolean().nullish(),
  gridColumns: z.number().nullish(),
  description: z.string().nullish(),
  discoverable: z.boolean().nullish(),
  matchSale: z.boolean().nullish(),
  matchHave: z.boolean().nullish(),
  /** a sale list open to swaps (Sell or swap) */
  takesSwaps: z.boolean().nullish(),
  /** a have or want list's trade ratio, which entries and rules without one follow; null while its post on Trade says its own */
  ratio: z.number().int().nullish(),
  user: publicUserSchema.nullish(),
  profile: publicProfileSchema.nullish(),
});

export type ListPreview = ObjektPreview & { slug: string };

export const publicListSchema = baseListSchema.extend({
  linkedList: baseListSchema.nullish(),
  /**
   * The owner's Trade handle, set only when a list on Trade is filed under no profile its owner
   * holds, itself or through its linked list, so its post page can still be linked.
   */
  tradeHandle: z.string().nullish(),
  /** the ratio of the post the list is on Trade in, which entries and rules without one follow */
  postRatio: postRatioSchema.nullish(),
});
export type PublicList = z.infer<typeof publicListSchema>;

// kept off publicListSchema so `/api/v1` list shapes never show the field
export const ownListSchema = publicListSchema.extend({
  /** a list that only backs a Trade post's side */
  postOnly: z.boolean().optional(),
  /** the Want item "Open to other offers" of the post the list leads or wants in; null in none */
  openToOffers: z.boolean().nullable().optional(),
  /** the list's Ratio for all as stored, also while its post's ratio replaces it */
  ratioForAll: listRatioSchema.nullable().optional(),
  /** what the post the list is in says about its ratio, on Trade or not; null when it never did */
  postSays: z
    .union([postRatioSchema, z.literal("none")])
    .nullable()
    .optional(),
});
export type OwnList = z.infer<typeof ownListSchema>;

export const findPublicOutputSchema = publicListSchema.nullable();
export const profileListsOutputSchema = z.array(publicListSchema);

const listEntryFields = {
  entryId: z.number(),
  price: z.number().nullable(),
  isQyop: z.boolean(),
  note: z.string().nullable(),
  /** the entry's own; null follows the list's `ratio` */
  ratio: z.number().int().nullable(),
  version: versionSchema.optional().meta({
    description:
      "Original or reprint (RS): what the owner of a sale list not bound to a profile says it is, or the only one a want list's owner wants; absent when not said, on a want for either, and on every other list",
  }),
  set: z
    .object({
      id: z.number().int(),
      size: z.number().int().meta({ description: "How many objekts the set was made with" }),
      price: z.number().nullable().meta({
        description: "One price for the whole set, in the list's currency; a sale list's only",
      }),
      asks: z.number().int().nullable().meta({
        description: "How many objekts the owner wants for the whole set; a have list's only",
      }),
      missing: z.number().int().meta({
        description: "How many of the set's objekts can't be traded now; 0 when it is whole",
      }),
      gone: z.literal(true).optional().meta({
        description: "This entry's objekt is one the set is missing: it can't be traded now",
      }),
    })
    .optional()
    .meta({
      description:
        "The set this entry is in, whose objekts go only together; absent for an entry in no set",
    }),
};

const listObjektSchema = z.union([
  ownedObjektSchema.extend(listEntryFields),
  indexedObjektSchema.extend({
    ...listEntryFields,
    transferable: z.boolean().optional(),
    reprint: reprintSchema,
  }),
]) satisfies z.ZodType<ListObjekt>;

export const listEntriesOutputSchema = z.array(listObjektSchema);

/**
 * Where added objekts come from. A bound list takes tokens its profile owns and
 * expands collections to every copy it owns; any other list takes collections.
 */
const addSourceSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("objekts"),
    tokenIds: z.string().max(255).array().min(1).max(50000),
  }),
  z.object({
    type: z.literal("collections"),
    slugs: z.string().max(255).array().min(1).max(50000),
    /** one per slug, for a list that takes a version; a tab from before versions sends none */
    versions: versionSchema.nullable().array().max(50000).optional(),
  }),
  z.object({
    type: z.literal("list"),
    slug: z.string(),
    entryIds: z.int32().positive().array().min(1).max(50000),
  }),
]);
export type AddSource = z.infer<typeof addSourceSchema>;

const partnerListMatchSchema = z.object({
  listId: z.number(),
  listSlug: z.string(),
  listName: z.string(),
  profileAddress: z.string().nullable(),
  profileSlug: z.string().nullable(),
  profileNickname: z.string().nullable(),
  theyHaveIWant: z.string().array(),
  iHaveTheyWant: z.string().array(),
});

const tradePartnerSchema = z.object({
  userId: z.string(),
  username: z.string(),
  user: publicUserSchema,
  matches: partnerListMatchSchema.array(),
});
export type TradePartner = z.infer<typeof tradePartnerSchema>;

export const listSlugInputSchema = z.object({
  slug: z.string().meta({ description: "The list's slug, as in its URL" }),
});

export const listExportInputSchema = listSlugInputSchema.extend({
  artist: artistsArraySchema.default([]).meta({ description: artistDescription }),
});

export const listEntriesInputSchema = listExportInputSchema.extend({
  address: addressSchema.optional().meta({
    description: "A Cosmo address: `slug` is then the list's profile slug under it",
  }),
});

export const listDescriptionSchema = z
  .string()
  .max(5000)
  .nullable()
  .transform((text) => (text === null ? null : normalizeUserText(text)));

export const createListInputSchema = z.object({
  name: z.string().min(1).max(256),
  listType: listTypeSchema.default("general"),
  isProfileBind: z.boolean().default(false),
  hideSerial: z.boolean().default(false),
  linkedListId: z.int32().positive().nullable(),
  profileAddress: addressSchema.nullable(),
  description: listDescriptionSchema,
  currency: z.string().max(10).nullable(),
  discoverable: z.boolean().default(false),
  matchSale: z.boolean().default(true),
  matchHave: z.boolean().default(true),
  /** want lists only; a tab from before it sends none, and gets a list with it off */
  removeOnReceive: z.boolean().default(false),
  /** a bound sale list's Sell or swap; a tab from before it sends none, and gets Sell only */
  takesSwaps: z.boolean().default(false),
});

export const copyListInputSchema = createListInputSchema.extend({ sourceSlug: z.string() });

export const copyPreviewInputSchema = z.object({
  sourceSlug: z.string(),
  listType: listTypeSchema,
  isProfileBind: z.boolean(),
  profileAddress: addressSchema.nullable(),
});

/** Collections where entries are carried as collections, copies where each entry is one copy. */
const copyCountsSchema = z.object({
  carried: z.number(),
  leftOut: z.number(),
  unit: z.enum(["collections", "copies"]),
  sets: z.number().int().optional(),
  loosened: z.number().int().optional(),
});

/** Adds a list's entries to another of the caller's lists; the target's settings stay. */
export const copyIntoInputSchema = z.object({ slug: z.string(), sourceSlug: z.string() });
export const copyIntoOutputSchema = copyCountsSchema.extend({
  /** entries the target already held, left out */
  skipped: z.number(),
  rules: z.number().int().optional(),
});
export type CopyIntoResult = z.infer<typeof copyIntoOutputSchema>;

export const copyPreviewOutputSchema = copyCountsSchema;
export const copyListOutputSchema = copyCountsSchema.extend({ slug: z.string() });

export const editListInputSchema = z.object({
  slug: z.string(),
  name: z.string().min(1).max(256),
  gridColumns: z.int().min(2).max(18).nullable(),
  profileAddress: addressSchema.nullable(),
  description: listDescriptionSchema,
  currency: z.string().max(10).nullable(),
  hideSerial: z.boolean(),
  regenerateSlug: z.boolean().default(false),
  /** a have or want list's "Ratio for all"; omitted keeps the stored one, as a tab from before ratios sends it */
  ratio: listRatioSchema.nullable().optional(),
  /** want lists only; omitted keeps the stored one, as a tab from before it sends it */
  removeOnReceive: z.boolean().optional(),
  /** a want list's, taken only while it is off Trade; omitted keeps the stored one, as a tab from before it sends it */
  openTo: z.enum(["swaps", "both", "buying"]).optional(),
  /** a bound sale list's, taken only while it is off Trade; omitted keeps the stored one, as a tab from before it sends it */
  saleOpenTo: z.enum(["sell", "both"]).optional(),
});
export type EditListInput = z.infer<typeof editListInputSchema>;

export const slugPreviewInputSchema = z.object({
  slug: z.string(),
  name: editListInputSchema.shape.name,
});
export const slugPreviewOutputSchema = z.object({ profileSlug: z.string() });

export const listPreviewsInputSchema = z.object({
  slugs: queryArray(z.string())
    .pipe(z.array(z.string()).max(500))
    .meta({ description: "List slugs, up to 500; repeat the key for each" }),
});

export const listPreviewsOutputSchema = z.array(
  z.object({
    slug: z.string(),
    count: z.number().int(),
    objekts: z.array(z.union([ownedObjektSchema, indexedObjektSchema])),
  }),
) satisfies z.ZodType<ListPreview[]>;

/** `{ address }`, and also the `{ profileAddress }` that `/rpc` clients built before it send. */
export const profileListsInputSchema = z.preprocess(
  (value: { address: string } | { profileAddress: string }) =>
    typeof value === "object" && value !== null && !("address" in value)
      ? { address: value.profileAddress }
      : value,
  addressInputSchema,
);

export const addToListInputSchema = z.object({
  slug: z.string(),
  skipDups: z.boolean(),
  /** a want list only: each slug is sent as many times as the list should want it */
  topUp: z.boolean().optional(),
  from: addSourceSchema.refine(
    (from) =>
      from.type !== "collections" ||
      (from.versions?.length ?? from.slugs.length) === from.slugs.length,
    "One version per slug",
  ),
  /** set on the entries this adds, a sale list's only; an entry already there keeps its own */
  price: z.number().min(0).nullish(),
  isQyop: z.boolean().optional(),
  note: z.string().max(255).nullish(),
});

export const addCandidatesInputSchema = z.object({
  slug: z.string(),
  cursor: candidateCursorSchema.optional(),
  filters: collectionFiltersSchema.partial().optional(),
  sort: z.enum(PICKER_SORTS).optional(),
  transferableOnly: z.boolean().optional(),
  extrasOnly: z.boolean().optional(),
});
export type AddCandidatesInput = z.infer<typeof addCandidatesInputSchema>;

export const addCandidatesOutputSchema = z.object({
  items: z
    .object({
      objektId: z.string(),
      collectionSlug: z.string(),
      serial: z.number().nullable(),
      serialEstimated: z.boolean(),
      reprint: reprintSchema,
      transferable: z.boolean(),
      onList: z.boolean(),
    })
    .array(),
  collections: z.record(z.string(), indexedObjektSchema),
  nextCursor: candidateCursorSchema.nullable(),
});
export type AddCandidatesPage = z.infer<typeof addCandidatesOutputSchema>;

export const removeObjektsFromListInputSchema = z.object({
  slug: z.string(),
  entryIds: z.number().int().positive().array().max(50000),
});

/**
 * Take received collections off a want list. `always` turns on the list's switch, and with
 * `tradeId` lowers each want count by what that trade delivered instead of clearing it.
 */
export const dropReceivedInputSchema = z.object({
  slug: z.string(),
  collectionSlugs: z.string().min(1).array().min(1).max(500),
  always: z.boolean().default(false),
  /** only a tab from before want counts sends `always` without it */
  tradeId: z.int32().positive().optional(),
  /** the version of the want to take off; without it, and without `tradeId`, only Any goes */
  version: versionSchema.optional(),
});

export const WANT_COUNT_MAX = 20;
export const SET_COUNT_MAX_COLLECTIONS = 500;

const wantSlugs = z.string().min(1).max(255).array().max(SET_COUNT_MAX_COLLECTIONS);
const wantCount = z.int().min(1).max(WANT_COUNT_MAX);

export const setCountInputSchema = z
  .object({
    slug: z.string(),
    /** the Any tiles; a tab from before versions sends only these */
    collectionSlugs: wantSlugs,
    original: wantSlugs.default([]),
    reprint: wantSlugs.default([]),
    count: wantCount,
    removeOnReceive: z.literal(true).optional(),
  })
  .refine(({ collectionSlugs, original, reprint }) => {
    const collections = new Set([...collectionSlugs, ...original, ...reprint]).size;
    return collections > 0 && collections <= SET_COUNT_MAX_COLLECTIONS;
  });

const versionTargets = { slug: z.string(), collectionSlugs: wantSlugs.min(1) };

export const setVersionInputSchema = z.union([
  z.object({ ...versionTargets, version: versionSchema.nullable() }),
  z.object({ ...versionTargets, original: wantCount, reprint: wantCount }),
]);

/** Set ratio on a have or want list's own entries; null follows the post's or the list's. */
export const setRatioInputSchema = z.object({
  slug: z.string(),
  entryIds: z.int32().positive().array().min(1).max(50000),
  ratio: tradeRatioSchema.nullable(),
});

export const setNoteInputSchema = z.object({
  slug: z.string(),
  entryIds: z.int32().positive().array().min(1).max(50000),
  note: z
    .string()
    .trim()
    .max(255)
    .refine((note) => !note.includes("\0"))
    .transform((note) => note || null),
});

const askSchema = z.object({
  price: z.number().min(0).nullable(),
  isQyop: z.boolean(),
  note: z.string().max(255).optional().nullable(),
});

export const updateEntryPricesInputSchema = z.object({
  slug: z.string(),
  updates: z.array(askSchema.extend({ entryId: z.int32().positive() })).max(50000),
  /** on a list that takes a version, every copy of each named entry's version takes the ask */
  everyCopy: z.literal(true).optional(),
});

/** Null is an empty box, which clears that version's ask; it does not mean unchanged. */
export const setVersionPricesInputSchema = z.object({
  slug: z.string(),
  collectionSlug: z.string().min(1).max(255),
  original: askSchema.nullable(),
  reprint: askSchema.nullable(),
});

const setTermsFields = {
  price: z.number().min(0).max(SET_PRICE_MAX).nullable(),
  asks: z.int().min(1).max(SET_SIZE_MAX).nullable(),
};

export const makeSetsInputSchema = z.object({
  slug: z.string(),
  sets: z
    .object({ entryIds: z.int32().positive().array().min(SET_SIZE_MIN).max(SET_SIZE_MAX) })
    .array()
    .min(1)
    .max(LIST_SETS_MAX)
    .refine((sets) => {
      const ids = sets.flatMap((set) => set.entryIds);
      return new Set(ids).size === ids.length;
    }, "An objekt goes in one set only"),
  ...setTermsFields,
});

export const editSetInputSchema = z.object({
  slug: z.string(),
  setId: z.int32().positive(),
  ...setTermsFields,
});

export const ungroupSetsInputSchema = z.object({
  slug: z.string(),
  setIds: z.int32().positive().array().min(1).max(LIST_SETS_MAX),
});

export const keepSetInputSchema = z.object({
  slug: z.string(),
  setId: z.int32().positive(),
  expectedLeft: z.int().min(SET_SIZE_MIN).max(SET_SIZE_MAX),
  price: setTermsFields.price.optional(),
  asks: setTermsFields.asks.optional(),
});

export const generateDiscordFormatInputSchema = z.object({
  haveListSlug: z.string().optional(),
  wantListSlug: z.string().optional(),
});

/** `data.reason` on a refused list create or edit, price update or entry copy. */
export const LIST_REFUSALS = [
  "list_linked_not_found",
  "list_have_links_want",
  "list_want_links_have",
  "list_pair_buying_only",
  "list_collections_required",
  "list_currency_required",
  "list_profile_required",
  "list_prices_sale_only",
  "list_sale_links_sell_only",
  "list_rule_not_want",
  "list_rule_nothing_to_match",
  "list_rule_no_collections",
  "list_rule_limit",
  "list_ratio_list_type",
  "list_ratio_entry",
  "list_note_list_type",
  "list_note_entry",
  "list_count_list_type",
  "list_count_entry",
  "list_count_versions",
  "list_copy_same",
  "list_set_list",
  "list_set_entries",
  "list_set_many",
  "list_set_changed",
  "list_version",
] as const;
