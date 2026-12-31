import { OBJEKT_VERSIONS } from "@repo/lib/reprint";
import * as z from "zod";

import { collectionSlugInputSchema } from "./common/collection";
import { reprintSchema } from "./common/objekt";
import { PRICE_HISTORY_RANGES } from "./price-history";

const sortBySchema = z.enum(["price", "createdAt"]);
export type SortBy = z.infer<typeof sortBySchema>;

const sortDirSchema = z.enum(["asc", "desc"]);
export type SortDir = z.infer<typeof sortDirSchema>;

const marketListInfoSchema = z.object({
  slug: z.string(),
  profileSlug: z.string().nullable(),
  profile: z
    .object({
      nickname: z.string().nullable(),
      address: z.string(),
    })
    .nullable(),
});

const marketListingSchema = z.object({
  id: z.number(),
  price: z.number().nullable(),
  isQyop: z.boolean(),
  note: z.string().nullable(),
  createdAt: z.string(),
  currency: z.string().nullable(),
  usdPrice: z.number().nullable(),
  serial: z.number().nullable(),
  transferable: z.boolean().nullable(),
  reprint: reprintSchema,
  /** null when the list hides serials */
  objektId: z.string().nullable(),
  list: marketListInfoSchema,
});

export type MarketListing = z.infer<typeof marketListingSchema>;

const viewerMarketListingSchema = marketListingSchema.extend({ messageable: z.boolean() });

export type ViewerMarketListing = z.infer<typeof viewerMarketListingSchema>;

const OVER_BOTH = "over originals and reprints together";

const versionsOf = <T extends z.ZodType>(figures: T) =>
  z.object({ original: figures, reprint: figures }).optional().meta({
    description:
      "The same figures for originals alone and for reprints alone. Absent when every listing is an original. A copy too new to tell counts in neither",
  });

const summaryFiguresSchema = z.object({
  count: z.number(),
  minPrice: z.number().nullable().meta({
    description: "Cheapest listing in USD; null when none has a price",
  }),
  hasQyop: z.boolean(),
  listedAt: z.number().nullable().meta({
    description: "When the newest was listed, in unix seconds; null with no listing",
  }),
});

const marketSummaryEntrySchema = z.object({
  slug: z.string(),
  ...summaryFiguresSchema.shape,
  minPrice: z
    .number()
    .nullable()
    .meta({
      description: `Cheapest listing in USD, ${OVER_BOTH}; null when every listing is QYOP or unpriced`,
    }),
  listedAt: z.number().meta({ description: "When the newest was listed, in unix seconds" }),
  versions: versionsOf(summaryFiguresSchema),
});

export type MarketSummaryEntry = z.infer<typeof marketSummaryEntrySchema>;

export const marketSummaryOutputSchema = z.array(marketSummaryEntrySchema);

/** USD value of one unit of each known currency, keyed by ISO 4217 code */
export const currencyRatesOutputSchema = z.record(z.string(), z.number());

const statsFiguresSchema = z.object({
  total: z.number(),
  floorPrice: z.number().nullable().meta({
    description: "Cheapest listing in USD; null when none has a price",
  }),
  medianPrice: z.number().nullable().meta({
    description: "Middle priced listing in USD; null when none has a price",
  }),
  maxPrice: z.number().nullable().meta({
    description: "Dearest listing in USD; null when none has a price",
  }),
  sellers: z.number(),
});

export const marketStatsOutputSchema = statsFiguresSchema.extend({
  floorPrice: z
    .number()
    .nullable()
    .meta({
      description: `Cheapest listing in USD, ${OVER_BOTH}; null when every listing is QYOP or unpriced`,
    }),
  versions: versionsOf(statsFiguresSchema),
});

export type MarketStatsOutput = z.infer<typeof marketStatsOutputSchema>;

export const marketListingsOutputSchema = z.object({
  items: z.array(marketListingSchema),
  hasMore: z.boolean(),
  nextOffset: z.number().optional(),
});

export const viewerMarketListingsOutputSchema = marketListingsOutputSchema.extend({
  items: z.array(viewerMarketListingSchema),
});

export type ViewerMarketListingsOutput = z.infer<typeof viewerMarketListingsOutputSchema>;

export const marketListingsInputSchema = z.object({
  ...collectionSlugInputSchema.shape,
  sortBy: sortBySchema
    .default("createdAt")
    .meta({ description: "Sort by price in USD or by when the copy was listed" }),
  sortDir: sortDirSchema.default("desc").meta({ description: "`asc` or `desc`" }),
  version: z.enum(OBJEKT_VERSIONS).optional().meta({
    description:
      "Only originals (`original`) or only reprints (`reprint`). A copy too new to tell is left out of both",
  }),
  offset: z.coerce
    .number<number>()
    .int()
    .min(0)
    .default(0)
    .meta({ description: "How many listings to skip" }),
  limit: z.coerce
    .number<number>()
    .int()
    .min(1)
    .max(100)
    .default(20)
    .meta({ description: "How many listings to return" }),
});

export type MarketListingsInput = z.output<typeof marketListingsInputSchema>;

export const priceHistoryInputSchema = z.object({
  collectionSlug: collectionSlugInputSchema.shape.collectionSlug.max(255),
  range: z
    .enum(PRICE_HISTORY_RANGES)
    .default("30d")
    .meta({ description: "How far back: 7, 30 or 90 days, or all days" }),
  version: z.enum(OBJEKT_VERSIONS).optional().meta({
    description:
      "Only the records of originals (`original`) or of reprints (`reprint`). Without it, both together",
  }),
});

export const priceHistoryOutputSchema = z.object({
  /** ascending by date, one per UTC day the collection had a priced listing */
  points: z.array(
    z.object({
      date: z.string(),
      floorUsd: z.number(),
      medianUsd: z.number(),
      listingCount: z.number(),
    }),
  ),
  /** the first recorded date and how many days are recorded, of the asked version; null with none */
  tracking: z
    .object({
      since: z.string(),
      snapshots: z.number(),
      hasReprint: z.boolean().meta({
        description: "Whether a record of this collection has counted a reprint",
      }),
    })
    .nullable(),
  mixed: z.object({ from: z.string(), to: z.string() }).nullable().meta({
    description:
      "With `version`, the first and last day in the range left out because originals and reprints were recorded together; otherwise null",
  }),
});

export type PriceHistoryOutput = z.infer<typeof priceHistoryOutputSchema>;
