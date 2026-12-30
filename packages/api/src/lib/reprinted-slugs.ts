/**
 * Where Redis keeps what `reprintedSlugs` read, as a JSON array of slugs. The worker writes it, and
 * the API when it is gone.
 */
export const REPRINTED_SLUGS_KEY = "list:reprinted-slugs:1";
export const REPRINTED_SLUGS_TTL_SECONDS = 3 * 60 * 60;
