import { OBJEKT_VERSIONS } from "@repo/lib/reprint";
import * as z from "zod";

import { addressSchema } from "./common/address";
import { collectionFiltersSchema } from "./common/filters";
import { indexedObjektSchema, ownedObjektSchema } from "./common/objekt";
import { numberCursorDescription, queryBoolean, queryCursor, queryJson } from "./common/query";
import { HIDDEN_CHARS, INVISIBLE_ONLY } from "./common/user-text";
import { listDescriptionSchema, listTypeSchema } from "./list";
import { ruleDefSchema } from "./list-rule";
import { publicUserSchema } from "./profile";
import { reputationSchema } from "./reputation";
import { POST_KINDS } from "./trade-post";
import { postRatioSchema } from "./trade-ratio";

const TRADE_FILTERS = ["all", "mutual", "they_have", "they_want"] as const;
export type TradeFilter = (typeof TRADE_FILTERS)[number];

/** a partner can match on hundreds of collections; past this many per side they are counted, not drawn */
export const CARD_LIMIT = 50;

/** objekts sent per side of a Browse post: enough to fill two lines of thumbnails at the widest layout */
export const PREVIEW_LIMIT = 22;

/** the same for a one-sided post, whose side takes the whole middle column */
export const SOLO_PREVIEW_LIMIT = 46;

/** sets drawn per side of a post in a feed or a preview; the rest are counted */
export const FEED_SETS = 4;

/** collections named per set tile */
export const SET_TILE_SLUGS = 24;

/** Whether `filter` can show anything for these sides: a one-way view needs its own side. */
export function filterFits(filter: TradeFilter, sides: { have: boolean; want: boolean }) {
  switch (filter) {
    case "all":
      return sides.have || sides.want;
    case "mutual":
      return sides.have && sides.want;
    case "they_want":
      return sides.have;
    case "they_have":
      return sides.want;
  }
}

/**
 * A person's counts against the viewer's lists, in collections. A sale list counts only against a
 * want list open to buying. `swap` is what the two can swap inside one post on each side,
 * `swapTheyHave` what they have in that best pairing, and `swapPair` the pairing: the viewer's
 * lists in it and the person's post, by its row (the feed post's `id`).
 */
export type MatchCounts = {
  theyHave: number;
  youHave: number;
  swap: number;
  swapTheyHave: number;
  swapPair: { myListIds: number[]; theirPostId: number } | null;
};

/** The mutual score (Can swap): what the two can swap inside one post on each side. */
export function mutualOf(counts: MatchCounts) {
  return counts.swap;
}

/** Whether `filter` keeps a person with these counts: Mutual on the smaller count, the one-way views on each. */
export function countsFit(filter: TradeFilter, counts: MatchCounts) {
  if (filter === "mutual") return mutualOf(counts) > 0;
  return filterFits(filter, { have: counts.youHave > 0, want: counts.theyHave > 0 });
}

/** The view a list's Matches link opens: Mutual when it compares both ways, else its own way. */
export function fullestFilter(sides: {
  have: boolean;
  want: boolean;
}): Exclude<TradeFilter, "all"> {
  if (sides.have && sides.want) return "mutual";
  return sides.have ? "they_want" : "they_have";
}

export const tabCountsOutputSchema = z.object({ mine: z.number().int() });

export const tradePartnerInputSchema = z.object({ userId: z.string().min(1) });

/** A post, by its row (the feed post's `id`). */
export const tradePostInputSchema = z.object({ postId: z.number().int().positive() });

export const POST_TYPES = ["all", "wtt", "wtb", "wts"] as const;
export type PostType = (typeof POST_TYPES)[number];

export const BROWSE_MATCH_MODES = ["off", "any", "mutual"] as const;
export type BrowseMatchMode = (typeof BROWSE_MATCH_MODES)[number];

const browseFiltersSchema = collectionFiltersSchema.extend({
  type: z.enum(POST_TYPES).default("all").meta({
    description: "Which posts: `wtt` want to trade, `wtb` want to buy, `wts` want to sell, or all",
  }),
  slug: z
    .string()
    .optional()
    .meta({ description: "Only posts holding this collection, by its slug" }),
  version: z.enum(OBJEKT_VERSIONS).optional().meta({
    description:
      "Narrows each post to originals (`original`) or reprints (`reprint`). An objekt whose version is not known is left out. With `type`, `wts` keeps posts that sell one that fits and `wtb` posts that want one",
  }),
  match: z.enum(BROWSE_MATCH_MODES).optional().meta({
    description:
      "Signed in only: `any` keeps people whose posts match your lists, `mutual` those you can swap with both ways. None is `off`",
  }),
  list: z.string().min(1).optional().meta({
    description:
      "Signed in only: the slug of one of your lists to match against, while matching is on. None is all your lists",
  }),
});
export type BrowseFilters = z.infer<typeof browseFiltersSchema>;

/** A person's place in the One way ranking: the sum of both counts, last change, then id. */
export type OneWayRank = { sum: number; at: number; userId: string };

/** The Mutual ranking puts the mutual score before the One way tuple. */
export type MutualRank = OneWayRank & { mutual: number };

/**
 * `trade.people` pages by person: `order` names the server's stored order of people and `at` the
 * next place in it; `bumpedAt` and `userId` are the last person's newest bump and id, which go on
 * past a capped order and find the place again in a rebuilt one. `lead` is the `person` that
 * opened the feed, which later pages keep leaving out.
 */
const peopleCursorSchema = z.object({
  bumpedAt: z.iso.datetime({ offset: true }),
  userId: z.string().min(1),
  lead: z.string().min(1).optional(),
  order: z.string().min(1).max(64),
  at: z.number().int().nonnegative(),
});
export type PeopleCursor = z.infer<typeof peopleCursorSchema>;

/** `person` is a user id whose row leads the first page. */
export const peopleInputSchema = browseFiltersSchema.extend({
  person: z
    .string()
    .min(1)
    .optional()
    .meta({ description: "A user id whose row leads the first page" }),
  /** `/api/v1` sends the previous page's `nextCursor` as JSON */
  cursor: queryJson(peopleCursorSchema).optional(),
});
export type PeopleInput = z.infer<typeof peopleInputSchema>;

/** people a page of `trade.people` holds */
export const PEOPLE_PAGE_SIZE = 12;

/** A page of one post side's objekts, for the strip's "+N" sheet; `list` and `mutual` narrow the rings as For you's Compare with does. */
export const sideItemsInputSchema = z.object({
  listId: z.coerce.number<number>().int().positive().meta({
    description: "A side's `list.id` from `/trade/people`",
  }),
  list: z.string().min(1).optional().meta({
    description:
      "Signed in only: the slug of one of your lists to match against. None is all your lists",
  }),
  mutual: queryBoolean
    .optional()
    .meta({ description: "With `list`: match that list both ways, as `match=mutual` does" }),
  cursor: queryCursor.meta({ description: numberCursorDescription }),
});
export type SideItemsInput = z.infer<typeof sideItemsInputSchema>;

const addressRefSchema = z.object({ address: z.string(), nickname: z.string().nullable() });

/** What the viewer would do to make a near match count: sell, swap or buy. */
export const nearVerbSchema = z.enum(["sell", "swap", "buy"]);
export type NearVerb = z.infer<typeof nearVerbSchema>;

export const pickerTagKey = (slug: string, objektId: string | null) => objektId ?? `${slug}#any`;

/** The offer picker's tag on a copy: a near match's verb, or "loose", kept on none of the viewer's lists. */
export type PickerTag = NearVerb | "loose";

/** A side's near matches: never counted, only shown beside the matches. */
const sideNearSchema = z.object({
  verb: nearVerbSchema,
  count: z.number().int(),
  listIds: z.array(z.number().int()),
});
export type SideNear = z.infer<typeof sideNearSchema>;

const previewItemSchema = z.object({
  entryId: z.number().int(),
  slug: z.string(),
  qty: z.number().int(),
  ringed: z.literal(true).optional(),
  near: z.array(z.number().int()).optional(),
  ratio: z.number().int().optional().meta({
    description:
      "Its own trade ratio, the highest of the copies it folds, or its list's while the post never said one; absent when it follows the post's `ratio`, has none, or is on a side that doesn't swap",
  }),
  /** every copy it folds is a reprint */
  reprint: z.literal(true).optional(),
  /** on a want that asks for one version; absent is Any */
  version: z.enum(OBJEKT_VERSIONS).optional(),
});

const feedCollectionsSchema = z.record(
  z.string(),
  z.union([ownedObjektSchema, indexedObjektSchema]),
);

const setNamePartsSchema = z
  .object({
    members: z.number().int().meta({ description: "How many members its objekts are of" }),
    first: z.string().meta({ description: "The slug of its first objekt" }),
    runs: z.array(z.object({ first: z.string(), last: z.string() })).meta({
      description:
        "Up to two runs of consecutive numbers, by their first and last slugs, which are the first member's; empty when its members have different numbers or more than two runs",
    }),
    rest: z.number().int().meta({
      description:
        "How many of its objekts neither the runs nor, when there are none, the first objekt covers",
    }),
  })
  .meta({ description: "What the set's name is made of, from all its objekts" });

const sideSetSchema = z
  .object({
    id: z.number().int(),
    size: z.number().int().meta({ description: "How many objekts the set holds" }),
    price: z
      .number()
      .optional()
      .meta({ description: "The price of the whole set, on a sale side that names one" }),
    asks: z.number().int().optional().meta({
      description:
        "How many objekts the owner wants for the whole set, on a have side: the set's own number, or what its objekts' trade ratios add up to; absent when it has no number and no objekt has a ratio",
    }),
    name: setNamePartsSchema,
    slugs: z.array(z.string()).meta({
      description:
        "The collection of each of its objekts, those that match first, then by member, season and number; a feed post names up to 24",
    }),
    matched: z.number().int().meta({
      description:
        "How many of the first `slugs` match, or are near matches when it holds only those",
    }),
    reprints: z.array(z.string()).optional().meta({
      description:
        "The collection of each of its objekts from Cosmo's Reprint Series, once per objekt; absent when there is none",
    }),
    ringed: z.literal(true).optional().meta({ description: "One of its objekts matches" }),
    near: z
      .array(z.number().int())
      .optional()
      .meta({ description: "It holds near matches only: the viewer's lists behind them" }),
  })
  .meta({ description: "Objekts of one side that go only together" });

const ruleTileSchema = z.object({
  ruleId: z.number().int(),
  count: z.number().int().meta({
    description: "How many objekts the rule wants among those the feed's filters keep",
  }),
  total: z.number().int().meta({
    description: "How many objekts the rule wants, whatever the filters",
  }),
  samples: z.array(z.string()).meta({
    description:
      "Slugs of up to three objekts that picture the rule, front first, from those `count` counts",
  }),
  matched: z.number().int().nullable(),
  matchedSlugs: z.array(z.string()),
  rule: ruleDefSchema,
  ratio: z.number().int().optional().meta({
    description: "The rule's own trade ratio; read as an item's `ratio`",
  }),
});

const feedSideSchema = z.object({
  role: z.enum(["have", "want", "sale"]),
  list: z.object({
    id: z.number().int(),
    slug: z.string(),
    name: z.string(),
    description: z.string().nullable(),
    listType: listTypeSchema,
    currency: z.string().nullable(),
    profileSlug: z.string().nullable(),
    profile: addressRefSchema.nullable(),
  }),
  /** a have or sale side's first collection in the list's own order, unringed and unfiltered: a share preview's image */
  first: z.string().optional(),
  items: z.array(previewItemSchema).meta({
    description: "The loose objekts, copies stacked by collection; objekts in a set are in `sets`",
  }),
  more: z.number().int(),
  sets: z.array(sideSetSchema).optional().meta({
    description: "The first few sets of the side, ringed ones first; absent on a side with no set",
  }),
  moreSets: z
    .number()
    .int()
    .optional()
    .meta({ description: "Sets after those in `sets`; absent on a side with no set" }),
  setCopies: z.number().int().optional().meta({
    description: "How many of `copyCount` are in a set, shown or not; absent on a side with no set",
  }),
  copyCount: z.number().int(),
  others: z.number().int(),
  collectionCount: z.number().int(),
  shownCount: z.number().int().meta({
    description:
      "What the feed's filters keep, counted as `allCount` counts, plus the objekts its rules want",
  }),
  allCount: z.number().int().meta({
    description:
      "The side's loose objekts, copies stacked, plus its sets: the items and sets of `/trade/lists/{listId}/items`",
  }),
  hasRules: z
    .boolean()
    .meta({ description: "The side has a rule, whether or not the filters keep any of it" }),
  rules: z.array(ruleTileSchema),
  near: sideNearSchema.optional(),
});

export const postTagSchema = z.enum(["wtt", "wtb", "wts"]);

const feedPostSchema = z.object({
  id: z.number().int().meta({
    description:
      "The post's id. A post keeps it while it stays one post, whichever of its lists its owner's edits swap or drop. Its anchor list's id is `sides[0].list.id`.",
  }),
  number: z.int().meta({
    description:
      "The owner's running post number, shown as the label `#P-001`; never reused by that owner",
  }),
  name: z.string().nullable().meta({
    description:
      "The name the owner gave the post, one line of 1 to 60 characters, or null; names are not unique, `number` is the label",
  }),
  openToOffers: z.boolean().meta({
    description:
      'True when the post holds "Open to other offers" on its Want and takes any give; false when it takes only offers that give what is on its want side, or no objekts at all when it has no want list',
  }),
  ratio: postRatioSchema.nullable().meta({
    description:
      "How many of the owner's objekts, any of them, go for how many of the other's, as the owner typed it; null when the post has none, or keeps one on each of its lists from before a post had its own",
  }),
  tags: z.array(postTagSchema),
  narrowed: z.boolean(),
  /** the signed-in viewer hid this post; only the person and post pages return one */
  hidden: z.boolean().default(false),
  bumpedAt: z.string().nullable(),
  updatedAt: z.string(),
  sides: z.array(feedSideSchema).meta({
    description:
      "The post's lists in the order have, sale, want. The first is the anchor list, whose slug addresses the post's page.",
  }),
  match: z
    .object({
      youHave: z.number().int(),
      youWant: z.number().int(),
      haveListIds: z.array(z.number().int()),
      wantListIds: z.array(z.number().int()),
    })
    .optional(),
  ruleMatches: z.array(
    z.object({
      slug: z.string(),
      ruleId: z.number().int(),
      listId: z.number().int(),
      swap: z.boolean(),
      rule: ruleDefSchema,
    }),
  ),
});

export const peopleOutputSchema = z.object({
  people: z.array(
    z.object({
      userId: z.string(),
      identity: z.object({
        name: z.string(),
        address: z.string().nullable(),
        nickname: z.string().nullable(),
        also: z.array(addressRefSchema),
      }),
      /** the person page's `/trade/@<handle>`; null with no linked Cosmo profile */
      handle: z.string().nullable(),
      user: publicUserSchema,
      reputation: reputationSchema.nullable(),
      messageable: z.boolean(),
      counts: z
        .object({
          theyHave: z.number().int(),
          youHave: z.number().int(),
          swap: z.number().int(),
          swapTheyHave: z.number().int(),
          swapPair: z
            .object({
              myListIds: z.array(z.number().int()),
              theirPostId: z.number().int().meta({
                description: "The `id` of the person's post in the pairing, one of `posts`",
              }),
            })
            .nullable(),
        })
        .optional(),
      posts: z.array(feedPostSchema),
      section: z.enum(["mutual", "oneWay"]).optional(),
    }),
  ),
  nextCursor: peopleCursorSchema.optional(),
  collections: feedCollectionsSchema,
});

/** What a sale stack's copies ask; a have or want side's items carry only the notes. */
const sideItemSchema = previewItemSchema.extend({
  /** the lowest and highest of its priced copies */
  price: z.object({ min: z.number(), max: z.number() }).optional(),
  /** a copy is QYOP */
  qyop: z.literal(true).optional(),
  notes: z.array(z.string()).optional().meta({
    description: "The copies' distinct notes, newest first, on a side of any type",
  }),
});

export const sideItemsOutputSchema = z.object({
  items: z.array(sideItemSchema),
  /** collections after this page */
  more: z.number().int(),
  nextCursor: z.number().int().optional(),
  copyCount: z.number().int(),
  matched: z.number().int(),
  near: sideNearSchema.nullable(),
  sets: z.array(sideSetSchema).optional().meta({
    description:
      "Every set of the side, ringed ones first, on the first page only; absent on a side with no set",
  }),
  rules: z.array(ruleTileSchema).optional().meta({
    description:
      "Every rule of the side, whatever the feed's filters, on the first page only; absent on a side with no rule",
  }),
  collections: feedCollectionsSchema,
});

/** A list page's Show my matches. */
export const listMatchesInputSchema = z.object({ listId: z.number().int().positive() });

export const mutualCountInputSchema = z.object({ list: z.string().min(1).optional() });

/** Longest post name, in characters as Postgres counts them (`trade_post_name_length`). */
export const POST_NAME_MAX = 60;
const POST_NAME_FITS = new RegExp(`^.{0,${POST_NAME_MAX}}$`, "su");

/** A post's name as stored: one line, spaces collapsed and trimmed, null when nothing visible is left. */
export const postNameSchema = z
  .string()
  .transform((text) => {
    const line = text
      .replace(/[\p{Cc}\u2028\u2029]/gu, " ")
      .replace(HIDDEN_CHARS, "")
      .replace(/\s+/g, " ")
      .trim();
    return INVISIBLE_ONLY.test(line) ? null : line;
  })
  // code points (`u`), not UTF-16 units, so the CHECK's char_length and this agree on emoji
  .refine((name) => name === null || POST_NAME_FITS.test(name), {
    message: `A post name holds up to ${POST_NAME_MAX} characters`,
  });

/**
 * A post by what it is for and its lists, each by slug. `replaces` names the post being edited by
 * its anchor list's slug, `again` by its number, on Trade or not.
 */
export const savePostInputSchema = z
  .object({
    kind: z.enum(POST_KINDS),
    have: z.string().min(1).nullish(),
    want: z.string().min(1).nullish(),
    sale: z.string().min(1).nullish(),
    alsoPay: z.boolean().default(false),
    /** Sell: whether the sale list takes swaps */
    alsoSwap: z.boolean().default(false),
    unpair: z.boolean().default(false),
    replaces: z.string().min(1).nullish(),
    again: z.int32().positive().optional(),
    /** the post's description, stored on its post-only lead list; an open tab sends none, and none keeps the stored text */
    description: listDescriptionSchema.optional(),
    /** absent keeps the stored name, as an open tab sends none */
    name: postNameSchema.nullish(),
    /** the Want item "Open to other offers"; absent keeps the post's, and a new post is open */
    openToOffers: z.boolean().optional(),
    /**
     * A Swap post's; absent keeps the stored one, as an open tab sends none. 1 and 1 is no ratio
     * unless `typed`: a tab from before 1 for 1 was a ratio sends it for every post without one.
     */
    ratio: postRatioSchema.extend({ typed: z.literal(true).optional() }).optional(),
  })
  .refine((input) => input.again === undefined || !input.replaces, {
    path: ["again"],
    message: "`again` and `replaces` can't both name the post",
  });

/**
 * One composer side's list, made at the side's first edit. `name` is the web's localized "New
 * post", which Post replaces with the post's label; `with` is a list of the same draft.
 */
export const startSideInputSchema = z.object({
  role: z.enum(["have", "sale", "want"]),
  name: z.string().min(1).max(256),
  profileAddress: addressSchema.nullable().default(null),
  currency: z.string().max(10).nullable().default(null),
  hideSerial: z.boolean().default(false),
  removeOnReceive: z.boolean().default(true),
  openTo: z.enum(["swaps", "both", "buying"]).default("swaps"),
  takesSwaps: z.boolean().default(false),
  with: z.string().min(1).max(12).optional(),
});

/** Any post-only list of the post, or of the post not yet posted. */
export const deletePostInputSchema = z.object({ slug: z.string().min(1) });

/** One post's Want item "Open to other offers", by its row. */
export const setOpenToOffersInputSchema = z.object({
  postId: z.number().int().positive(),
  openToOffers: z.boolean(),
});

/** Any list of the post names it. */
export const takeDownPostInputSchema = z.object({ slug: z.string().min(1) });

/** One of the viewer's own lists, for the entries Trade leaves out of its post. */
export const unshownEntriesInputSchema = z.object({ slug: z.string().min(1) });

export const collectionPostCountsInputSchema = z.object({
  slug: z.string().meta({ description: "The collection's slug" }),
});
export const collectionPostCountsOutputSchema = z.object({
  have: z.number().int(),
  want: z.number().int(),
});

/** `data.reason` on a trade partner search the list or mode can't serve. */
export const TRADE_MODE_REFUSALS = [
  "trade_mode_list_type",
  "trade_mode_both_needs_pair",
  "trade_mode_have_to_want",
  "trade_mode_want_to_have",
] as const;

/** `data.reason` on a refused `trade.bump`; `data.retryAt` is when the next bump opens. */
export const TRADE_BUMP_REFUSALS = ["trade_bump_too_soon"] as const;

/** `data.reason` on a refused `trade.savePost`. */
export const TRADE_POST_REFUSALS = [
  "trade_post_list_in_post",
  "trade_post_list_paired",
  "trade_post_needs_profile",
  "trade_post_wrong_type",
  "trade_post_empty",
  "trade_post_not_post_only",
] as const;
export type TradePostRefusal = (typeof TRADE_POST_REFUSALS)[number];
