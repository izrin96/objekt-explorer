import { createORPCErrorFromJson, isORPCErrorJson } from "@orpc/client";
import { ofetch } from "ofetch";

/** A plain GET of an `/api/v1` URL a route's `head` preloads, so the browser reuses that response. */
export function preloadedGet<T>(url: string, signal?: AbortSignal) {
  return ofetch<T>(url, { retry: 0, signal }).catch((error: unknown) => {
    const body = (error as { data?: unknown }).data;
    throw isORPCErrorJson(body) ? createORPCErrorFromJson(body) : error;
  });
}
