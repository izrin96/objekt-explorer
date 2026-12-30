import { getRequestHeaders } from "@tanstack/react-start/server";
import * as z from "zod";

import { COLLECTION_LIST_CACHE_CONTROL, ifModifiedSinceMs } from "../lib/not-modified";
import { optionalAuthed, pub } from "../orpc";
import {
  collectionListInputSchema,
  collectionListOutputSchema,
  slimCollectionListOutputSchema,
  collectionMetadataOutputSchema,
  collectionRarityOutputSchema,
  holdersInputSchema,
  holdersOutputSchema,
  serialsOutputSchema,
  serialTransfersInputSchema,
  serialTransfersOutputSchema,
} from "../schemas/collections";
import { collectionSlugInputSchema } from "../schemas/common/collection";
import { documented, errorResponses } from "../schemas/common/documented";
import {
  fetchCollectionList,
  fetchCollectionMetadata,
  fetchLeadCollections,
  fetchSerialList,
  fetchSerialTransfers,
} from "../services/objekt/collection";
import { fetchHolders } from "../services/objekt/holders";
import { fetchCollectionRarity } from "../services/objekt/rarity";
import { limitRead } from "../services/read-limit";

const collectionListOutput = z.union([
  z.object({
    status: z.literal(200),
    headers: z.object({ "last-modified": z.string().optional(), "cache-control": z.string() }),
    body: documented(z.union([collectionListOutputSchema, slimCollectionListOutputSchema])),
  }),
  z.object({
    status: z.literal(304).meta({ description: "Not modified since If-Modified-Since" }),
    headers: z.object({ "last-modified": z.string().optional(), "cache-control": z.string() }),
  }),
]);

export const collectionsRouter = {
  rarity: pub
    .route({
      method: "GET",
      path: "/collections/rarity",
      tags: ["Collections"],
      summary: "Copies minted of every collection",
    })
    .output(documented(collectionRarityOutputSchema))
    .handler(() => fetchCollectionRarity()),

  holders: optionalAuthed
    .route({
      method: "GET",
      path: "/collections/{collectionSlug}/holders",
      tags: ["Collections"],
      summary: "Who holds a collection, ranked by copies",
      description:
        "An answer to a request without a cookie may be up to about 90 minutes old. All pages of a collection expire together. An answer the cache does not hold counts towards a limit of 60 calls a minute from one client, its network and user agent together, and 300 from one network. Over that the answer is 429, and `Retry-After` gives the seconds to wait.",
      spec: errorResponses(400, 429),
    })
    .input(holdersInputSchema)
    .output(documented(holdersOutputSchema))
    .handler(async ({ input, context }) => {
      const userId = context.session?.user.id;
      await limitRead("holders", context, userId);
      return fetchHolders(input, userId);
    }),

  lead: pub
    .input(collectionListInputSchema.pick({ artist: true }))
    .handler(({ input }) => fetchLeadCollections(input.artist)),

  /** Answers a conditional GET with 304, so a browser revalidates its copy instead of downloading it again. */
  list: pub
    .route({
      method: "GET",
      path: "/collections",
      tags: ["Collections"],
      summary: "Every collection, newest first",
      outputStructure: "detailed",
      spec: errorResponses(400),
    })
    .input(collectionListInputSchema)
    .output(collectionListOutput)
    .handler(async ({ input, context }) => {
      const sinceMs = ifModifiedSinceMs(
        (context.headers ?? getRequestHeaders()).get("if-modified-since"),
        Date.now(),
      );

      const list = await fetchCollectionList(input, sinceMs);
      const lastModified =
        list.lastModifiedMs > 0 ? new Date(list.lastModifiedMs).toUTCString() : undefined;

      if (list.notModified) {
        return {
          status: 304 as const,
          headers: {
            "last-modified": lastModified,
            "cache-control": COLLECTION_LIST_CACHE_CONTROL,
          },
        };
      }

      return {
        status: 200 as const,
        headers: {
          "last-modified": lastModified,
          "cache-control": COLLECTION_LIST_CACHE_CONTROL,
        },
        body: list.result,
      };
    }),

  metadata: pub
    .route({
      method: "GET",
      path: "/collections/{collectionSlug}/metadata",
      tags: ["Collections"],
      summary: "Copies minted, spun and transferable, and the serial estimate",
    })
    .input(collectionSlugInputSchema)
    .output(documented(collectionMetadataOutputSchema))
    .handler(({ input }) => fetchCollectionMetadata(input.collectionSlug)),

  serials: pub
    .route({
      method: "GET",
      path: "/collections/{collectionSlug}/serials",
      tags: ["Collections"],
      summary: "Every minted serial, and which were spun, can't be transferred or are reprints",
    })
    .input(collectionSlugInputSchema)
    .output(documented(serialsOutputSchema))
    .handler(({ input }) => fetchSerialList(input.collectionSlug)),

  serialTransfers: pub
    .route({
      method: "GET",
      path: "/collections/{collectionSlug}/serials/{serial}/transfers",
      tags: ["Collections"],
      summary: "The transfer history of every objekt with one serial",
      spec: errorResponses(400),
    })
    .input(serialTransfersInputSchema)
    .output(documented(serialTransfersOutputSchema))
    .handler(({ input }) => fetchSerialTransfers(input.collectionSlug, input.serial)),
};
