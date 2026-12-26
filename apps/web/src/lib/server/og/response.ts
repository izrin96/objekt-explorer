import type { OgCard } from "@/features/og/card";
import { pageText } from "@/features/og/page-text";
import { ogCacheKey, ogPath, parseOgPath } from "@/features/og/target";

import { captureServerError } from "../error-tracking";
import { createImageCache, ImageCacheBusyError } from "./image-cache";
import { loadOgCard } from "./load-card";

const KEPT_S = 5 * 60;
const MAX_AGE_S = 60 * 60;
const EDGE_S = MAX_AGE_S - KEPT_S;
const SOON_S = 60;

const LIMITS = {
  ttlMs: KEPT_S * 1000,
  maxEntries: 60,
  missing: { ttlMs: SOON_S * 1000, maxEntries: 1000 },
  concurrency: 3,
  maxWaiting: 30,
  deadlineMs: 20_000,
  abandonMs: 60_000,
};
const readImage = createImageCache<Uint8Array<ArrayBuffer>>(LIMITS);
// apart, so cards stuck on a slow database can't hold the place their fallback needs
const readFallback = createImageCache<Uint8Array<ArrayBuffer>>({ ...LIMITS, concurrency: 1 });

// loaded on first use: the renderer is a native module, and one that fails to load must cost the
// images, not the server's start
async function render(card: OgCard) {
  const { renderOgCard } = await import("./render");
  return new Uint8Array(await renderOgCard(card));
}

const cacheFor = (seconds: number) => `public, max-age=${seconds}, s-maxage=${seconds}`;

const png = (body: Uint8Array<ArrayBuffer>, seconds: number) =>
  new Response(body, {
    headers: {
      "Content-Type": "image/png",
      "Content-Length": String(body.byteLength),
      "Cache-Control": cacheFor(seconds),
    },
  });

function report(error: unknown) {
  console.warn("[og image]", error);
  captureServerError(error, { area: "og-image" });
}

const redirect = (path: string) =>
  new Response(null, {
    status: 302,
    headers: { Location: path, "Cache-Control": cacheFor(SOON_S) },
  });

async function fallback(): Promise<Response> {
  try {
    const card: OgCard = { kind: "page", ...pageText("home", "en"), art: [] };
    const body = await readFallback("home", () => render(card));
    if (body) return png(body, SOON_S);
  } catch (error) {
    if (error instanceof ImageCacheBusyError) return busy();
    report(error);
  }
  return redirect("/android-chrome-512x512.png");
}

const busy = () =>
  new Response("Busy", {
    status: 503,
    headers: { "Content-Type": "text/plain", "Cache-Control": "no-store", "Retry-After": "10" },
  });

/**
 * Answers a card image's URL: its PNG, or the home card's address when a visitor may see no such
 * card. That answer is the same whether the card is unknown, hidden or unlinked, so it tells no one
 * which. A path that names no kind of card is a 404.
 */
export async function ogImageResponse(pathname: string): Promise<Response> {
  const target = parseOgPath(pathname);
  if (!target)
    return new Response("Not found", {
      status: 404,
      headers: { "Content-Type": "text/plain", "Cache-Control": cacheFor(SOON_S) },
    });
  try {
    const body = await readImage(ogCacheKey(target), async () => {
      const card = await loadOgCard(target);
      return card && render(card);
    });
    return body ? png(body, EDGE_S) : redirect(ogPath({ kind: "page", page: "home" }));
  } catch (error) {
    // not the fallback: a crawler keeps the picture it was given
    if (error instanceof ImageCacheBusyError) return busy();
    report(error);
    return fallback();
  }
}
