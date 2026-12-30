import { getRequestHeaders } from "@tanstack/react-start/server";

import {
  type LimitedRead,
  READ_WINDOW_SECONDS,
  readBudgets,
  type Surface,
} from "../lib/read-budget";
import { refuse } from "../lib/refuse";
import { overBudget } from "./redis";

const WAIT: Record<LimitedRead, string> = {
  activity:
    "Too many requests from this client or network. Wait the seconds in Retry-After, then go on from your last cursor.",
  holders:
    "Too many requests from this client or network. Wait the seconds in Retry-After. GET /api/v1/collections/{slug}/holders without a cookie is cached for up to about 90 minutes, and an answer from the cache does not count.",
};

/** Refuses a read over its budgets (`readBudgets`) with 429 and `Retry-After`. */
export async function limitRead(
  read: LimitedRead,
  context: { headers?: Headers; surface?: Surface; resHeaders?: Headers },
  userId?: string,
) {
  const headers = context.headers ?? getRequestHeaders();
  const budgets = readBudgets({ read, surface: context.surface, userId, headers });
  if (!(await overBudget(`read-${read}`, budgets, READ_WINDOW_SECONDS))) return;
  context.resHeaders?.set("Retry-After", String(READ_WINDOW_SECONDS));
  refuse("TOO_MANY_REQUESTS", "user_rate_limit", WAIT[read], {
    retryAt: new Date(Date.now() + READ_WINDOW_SECONDS * 1000).toISOString(),
  });
}
