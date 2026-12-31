import { REPRINTED_SLUGS_KEY, REPRINTED_SLUGS_TTL_SECONDS } from "../../lib/reprinted-slugs";
import { getCache } from "../redis";
import { reprintedSlugs } from "./reprint";

/** Empty while the marks are being rebuilt, so an empty answer is kept for a second only. */
export async function keptReprintedSlugs(): Promise<ReadonlySet<string>> {
  const slugs = await getCache(
    REPRINTED_SLUGS_KEY,
    (read) => (read.length > 0 ? REPRINTED_SLUGS_TTL_SECONDS : 1),
    reprintedSlugs,
  );
  return new Set(slugs);
}
