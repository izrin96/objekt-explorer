import { errorKindOf, objektSummariesSchema, sessionUserSchema } from "../session-parse";
import {
  CosmoSessionError,
  cosmoSessionApi,
  cosmoShop,
  guard,
  parseBody,
  sessionCookieHeader,
} from "./shop";

export async function fetchSessionUser(cookie: string) {
  const data = await guard(true, () =>
    cosmoSessionApi("/bff/v4/users/me", { headers: sessionCookieHeader(cookie) }),
  );
  return parseBody(sessionUserSchema, data);
}

/**
 * Uses the session once so Cosmo keeps it active. Reads only the status, never the body. A
 * redirect is not followed and not a success: ofetch throws only from 400 up, so any other
 * non-2xx is mapped here (`errorKindOf` gives `unexpected` below 400).
 */
export async function touchSession(cookie: string) {
  const res = await guard(true, () =>
    cosmoSessionApi.raw("/bff/v4/users/me", {
      headers: sessionCookieHeader(cookie),
      responseType: "text",
      redirect: "manual",
    }),
  );
  if (res.status < 200 || res.status >= 300) {
    throw new CosmoSessionError(errorKindOf(res.status, null, true), res.status);
  }
}

export async function logoutSession(cookie: string) {
  await guard(true, () =>
    cosmoShop("/bff/v3/users/logout-from-session", {
      method: "POST",
      headers: sessionCookieHeader(cookie),
      responseType: "text",
    }),
  );
}

export async function fetchObjektSummaries(
  cookie: string,
  params: { artistId: string; page: number; size?: number; className?: string },
) {
  const data = await guard(true, () =>
    cosmoSessionApi("/bff/v3/objekt-summaries", {
      headers: sessionCookieHeader(cookie),
      query: {
        artistId: params.artistId,
        "class[]": params.className,
        order: "newest",
        page: params.page,
        size: params.size ?? 30,
      },
    }),
  );
  return parseBody(objektSummariesSchema, data);
}
