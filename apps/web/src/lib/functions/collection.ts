import { artistTitle } from "@repo/api/services/artist";
import { fetchCollectionsBySlug } from "@repo/api/services/list/collections";
import { createServerFn } from "@tanstack/react-start";
import * as z from "zod";

import { collectionName } from "@/features/objekt/collection-name";

const PREVIEW_WAIT_MS = 1000;

/** What the preview of a link to one collection says, or null when there is none by that slug, or the read is slow: the page waits for it. */
export const getCollectionPreview = createServerFn({ method: "GET" })
  .validator(z.object({ slug: z.string().min(1).max(200) }))
  .handler(async ({ data: { slug } }) => {
    const timeout = new Promise<[]>((resolve) => setTimeout(resolve, PREVIEW_WAIT_MS, []));
    const [collection] = await Promise.race([fetchCollectionsBySlug([slug], []), timeout]);
    if (!collection) return null;
    const { artist, season } = collection;
    return {
      slug,
      name: collectionName(slug, collection),
      description: [artistTitle(artist), season, collection.class].join(" · "),
    };
  });
