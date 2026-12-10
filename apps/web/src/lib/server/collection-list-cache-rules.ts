import { collectionListInputSchema } from "@repo/api/schemas/collections";

export type Encoding = "br" | "gzip" | "identity";

const shapeSchema = collectionListInputSchema.pick({ originals: true, ids: true }).strict();

/** The cache key for a collection list request worth caching, or null. */
export function listCacheKey(url: URL, headers: Headers): string | null {
  if (headers.has("if-modified-since")) return null;
  const names = [...url.searchParams.keys()];
  if (new Set(names).size !== names.length) return null;
  const shape = shapeSchema.safeParse(Object.fromEntries(url.searchParams));
  if (!shape.success) return null;
  return `originals=${String(shape.data.originals)}&ids=${String(shape.data.ids)}`;
}

/** The encoding the server's own compression would choose for JSON (`bun-server/compress.ts`). */
export function jsonEncoding(acceptEncoding: string | null, enabled: boolean): Encoding {
  if (!enabled || !acceptEncoding) return "identity";
  if (acceptEncoding.includes("br")) return "br";
  if (acceptEncoding.includes("gzip")) return "gzip";
  return "identity";
}
