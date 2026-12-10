import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";

import { fetchCollectionList } from "@repo/api/services/objekt/collection";

import { type Encoding, jsonEncoding, listCacheKey } from "./collection-list-cache-rules";

const MAX_AGE_MS = 60_000;
const COMPRESSION_ON = (process.env.ASSET_PRELOAD_ENABLE_GZIP ?? "true") === "true";

const brotli = promisify(brotliCompress);
const gzipAsync = promisify(gzip);

type Entry = {
  lastModifiedMs: number;
  storedAt: number;
  headers: [string, string][];
  bodies: Record<Encoding, Uint8Array<ArrayBuffer>>;
};

const slots = new Map<string, Promise<Entry | null>>();

async function build(response: Response): Promise<Entry | null> {
  const lastModified = response.headers.get("last-modified");
  if (response.status !== 200 || !lastModified || response.headers.has("content-encoding")) {
    return null;
  }
  const raw = new Uint8Array(await response.arrayBuffer());
  const [br, gz] = await Promise.all([
    brotli(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }),
    gzipAsync(raw),
  ]);
  return {
    lastModifiedMs: new Date(lastModified).getTime(),
    storedAt: Date.now(),
    headers: [...response.headers].filter(([name]) => name !== "content-length"),
    bodies: { identity: raw, br: new Uint8Array(br), gzip: new Uint8Array(gz) },
  };
}

function respond(entry: Entry, encoding: Encoding): Response {
  const body = entry.bodies[encoding];
  const headers = new Headers(entry.headers);
  headers.set("Content-Length", String(body.byteLength));
  headers.append("Vary", "Accept-Encoding");
  if (encoding !== "identity") headers.set("Content-Encoding", encoding);
  return new Response(body, { status: 200, headers });
}

async function isCurrent(entry: Entry): Promise<boolean> {
  if (Date.now() - entry.storedAt >= MAX_AGE_MS) return false;
  const current = await fetchCollectionList({ artist: [] }, entry.lastModifiedMs).catch(() => null);
  return current?.notModified ?? false;
}

/** The unfiltered collection list, kept serialized and compressed until it changes. */
export async function cachedCollectionList(
  request: Request,
  handle: () => Promise<Response>,
): Promise<Response> {
  const key = request.method === "GET" ? listCacheKey(new URL(request.url), request.headers) : null;
  if (key === null) return handle();
  const encoding = jsonEncoding(request.headers.get("accept-encoding"), COMPRESSION_ON);

  const seen = slots.get(key);
  const entry = await seen?.catch(() => null);
  if (entry && (await isCurrent(entry))) return respond(entry, encoding);

  const moved = slots.get(key);
  if (moved && moved !== seen) {
    const built = await moved.catch(() => null);
    return built ? respond(built, encoding) : handle();
  }

  let unread: Response | undefined;
  const slot = handle().then(async (response) => {
    const built = await build(response);
    if (!built) unread = response;
    return built;
  });
  slots.set(key, slot);
  const built = await slot.catch(() => null);
  if (!built && slots.get(key) === slot) slots.delete(key);
  return built ? respond(built, encoding) : (unread ?? handle());
}
