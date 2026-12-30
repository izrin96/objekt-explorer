import * as z from "zod";

import { artistDescription, artistsArraySchema } from "./common/artist";
import { checkpointSchema } from "./common/checkpoint";
import { collectionSlugInputSchema } from "./common/collection";
import { indexedObjektSchema, reprintSchema } from "./common/objekt";
import { queryBoolean } from "./common/query";
import { transferRowSchema } from "./common/transfer";

export const collectionMetadataOutputSchema = z.object({
  transferable: z.number(),
  total: z.number(),
  spin: z.number(),
  serialEstimate: z.object({ min: z.number(), max: z.number().nullable() }).nullable().meta({
    description:
      "How many serials an offline collection has, estimated from its reserved token ranges. min equal to max is exact; max null means at least min, which is also how a recent A drop reads while members of it may still be minting; null means no estimate (online collections and Atom01).",
  }),
  // the Cosmo-hosted images, which the web's collection list leaves out
  originalFrontImage: z.string().optional(),
  originalBackImage: z.string().optional(),
  originalFrontMedia: z.string().optional().meta({
    description:
      "Cosmo's URL of the motion or voice file, known once a connected account has synced the collection; frontMedia is the site's copy.",
  }),
});
export type CollectionMetadataOutput = z.infer<typeof collectionMetadataOutputSchema>;

export const collectionRarityOutputSchema = z.array(
  z.object({ slug: z.string(), count: z.number() }),
);

const serialTransferSchema = transferRowSchema
  .pick({ id: true, to: true, timestamp: true })
  .extend({
    tokenId: z.string().meta({ description: "The objekt that moved" }),
    nickname: z.string().nullish(),
  });
export type SerialTransfer = z.infer<typeof serialTransferSchema>;

export const serialTransfersOutputSchema = z.object({
  hide: z.boolean().optional(),
  tokenId: z.string().optional(),
  owner: z.string().optional(),
  transferable: z.boolean().optional(),
  reprint: reprintSchema,
  objekts: z
    .array(
      z.object({
        tokenId: z.string(),
        owner: z.string(),
        transferable: z.boolean(),
        reprint: reprintSchema,
      }),
    )
    .meta({
      description:
        "Every objekt with this serial, the last one to move first. Cosmo can give two objekts of a collection the same serial; tokenId, owner, transferable and reprint above are the first one's.",
    }),
  transfers: z.array(serialTransferSchema).meta({
    description: "The transfers of every objekt with this serial, newest first",
  }),
});
export type SerialTransfersOutput = z.infer<typeof serialTransfersOutputSchema>;

export const collectionListOutputSchema = z.object({
  collections: z.array(indexedObjektSchema),
});
export type CollectionListOutput = z.infer<typeof collectionListOutputSchema>;

/** The list as `ids: false` sends it. */
export const slimCollectionListOutputSchema = z.object({
  collections: z.array(indexedObjektSchema.omit({ id: true })),
});
export type SlimCollectionListOutput = z.infer<typeof slimCollectionListOutputSchema>;

/** Every minted serial of a collection. Each list is ascending and has one entry per copy. */
export const serialsOutputSchema = z.object({
  serials: z.array(z.number().int()),
  spun: z.array(z.number().int()),
  untransferable: z
    .array(z.number().int())
    .meta({ description: "Copies that can't be transferred. Spun copies are in `spun` only" }),
  reprints: z.array(z.number().int()).meta({ description: "Copies marked as reprints (RS)" }),
});
export type SerialsOutput = z.infer<typeof serialsOutputSchema>;

export const holdersInputSchema = z.object({
  ...collectionSlugInputSchema.shape,
  offset: z.coerce
    .number<number>()
    .int()
    .min(0)
    .default(0)
    .meta({ description: "How many holders to skip, in rank order" }),
  limit: z.coerce
    .number<number>()
    .int()
    .min(1)
    .max(50)
    .default(10)
    .meta({ description: "How many holders to return" }),
});

const holderBucketKeySchema = z.enum(["1", "2-4", "5-9", "10+"]);
export type HolderBucketKey = z.infer<typeof holderBucketKeySchema>;

const holderRowSchema = z.object({
  rank: z.number(),
  copies: z.number(),
  lowestSerial: z.number().nullable(),
  /** `kind` stays for `/api/v1` callers written when a holder could be private */
  holder: z.object({
    kind: z.literal("public"),
    address: z.string(),
    nickname: z.string().nullable(),
  }),
  isViewer: z.boolean(),
});
export type HolderRow = z.infer<typeof holderRowSchema>;

export const holdersOutputSchema = z.object({
  summary: z.object({
    holders: z.number(),
    copies: z.number(),
    buckets: z.array(
      z.object({ key: holderBucketKeySchema, holders: z.number(), copies: z.number() }),
    ),
  }),
  rows: z.array(holderRowSchema),
  /** the viewer's own holding addresses, filled on the first page only */
  viewer: z.array(holderRowSchema),
  nextOffset: z.number().optional(),
});
export type HoldersOutput = z.infer<typeof holdersOutputSchema>;

export const collectionListInputSchema = z.object({
  artist: artistsArraySchema.default([]).meta({ description: artistDescription }),
  at: checkpointSchema.optional().meta({
    description: "Only collections created on or before this time, as ISO 8601",
  }),
  originals: queryBoolean
    .default(true)
    .meta({ description: "false leaves out originalFrontImage and originalBackImage" }),
  ids: queryBoolean.default(true).meta({ description: "false leaves out each collection's id" }),
});

export type CollectionListInput = z.infer<typeof collectionListInputSchema>;

export const serialTransfersInputSchema = collectionSlugInputSchema.extend({
  serial: z.coerce.number().pipe(z.int32()).meta({ description: "The copy's serial number" }),
});
