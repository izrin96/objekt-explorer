import { promisify } from "node:util";
import { brotliCompress, constants, gzip } from "node:zlib";

import { FULL_LIST_TTL_MS, fetchCollectionList } from "@repo/api/services/objekt/collection";

import {
  chooseAnswer,
  type Encoding,
  isNotModified,
  jsonEncoding,
  listCacheKey,
  unfilteredListUrl,
} from "./collection-list-cache-rules";

// Matching the service's row cache: a rebuild inside it would only re-encode the same rows.
const MAX_AGE_MS = FULL_LIST_TTL_MS;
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

function notModified(entry: Entry): Response {
  return new Response(null, {
    status: 304,
    headers: { "Last-Modified": new Date(entry.lastModifiedMs).toUTCString() },
  });
}

function answer(entry: Entry, request: Request, encoding: Encoding): Response {
  if (isNotModified(request.headers.get("if-modified-since"), entry.lastModifiedMs, Date.now())) {
    return notModified(entry);
  }
  return respond(entry, encoding);
}

async function isCurrent(entry: Entry): Promise<boolean> {
  const current = await fetchCollectionList({ artist: [] }, entry.lastModifiedMs).catch(() => null);
  return current?.notModified ?? false;
}

/** The unfiltered collection list, kept serialized and compressed until it changes. */
export async function cachedCollectionList(
  request: Request,
  handle: (request: Request) => Promise<Response>,
): Promise<Response> {
  const key = request.method === "GET" ? listCacheKey(new URL(request.url)) : null;
  if (key === null) return handle(request);
  const encoding = jsonEncoding(request.headers.get("accept-encoding"), COMPRESSION_ON);

  // a refill must be unconditional, or it would answer 304 to itself
  const conditional = request.headers.has("if-modified-since");
  const fill = () => {
    const url = unfilteredListUrl(new URL(request.url));
    if (!conditional && url.href === request.url) return handle(request);
    const headers = new Headers(request.headers);
    headers.delete("if-modified-since");
    // `new Request(request, { headers })` keeps the source headers when the new ones are empty
    return handle(new Request(url, { headers, signal: request.signal }));
  };

  const seen = slots.get(key);
  const entry = await seen?.catch(() => null);
  if (entry) {
    const choice = chooseAnswer(
      request.headers.get("if-modified-since"),
      { lastModifiedMs: entry.lastModifiedMs, ageMs: Date.now() - entry.storedAt },
      await isCurrent(entry),
      MAX_AGE_MS,
      Date.now(),
    );
    if (choice === "not-modified") return notModified(entry);
    if (choice === "serve") return respond(entry, encoding);
  }

  const moved = slots.get(key);
  if (moved && moved !== seen) {
    const built = await moved.catch(() => null);
    return built ? answer(built, request, encoding) : handle(request);
  }

  let unread: Response | undefined;
  const slot = fill().then(async (response) => {
    const built = await build(response);
    if (!built) unread = response;
    return built;
  });
  slots.set(key, slot);
  const built = await slot.catch(() => null);
  if (!built && slots.get(key) === slot) slots.delete(key);
  if (built) return answer(built, request, encoding);
  if (!unread || conditional) return handle(request);
  return unread;
}
