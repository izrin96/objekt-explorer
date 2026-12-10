import type { CosmoErrorKind, TicketStatus } from "@repo/cosmo/session-parse";

export const MAX_COSMO_SESSIONS = 3;

/** What `qrPoll` tells the browser, from one status read. Times are epoch milliseconds. */
export function pollState(status: TicketStatus, now: number) {
  if (status.status === "wait_for_user_action") {
    return status.ticketRemainingMs > 0
      ? ({ state: "waiting", expiresAt: now + status.ticketRemainingMs } as const)
      : ({ state: "expired" } as const);
  }
  if (status.status === "wait_for_certify") {
    return status.ticketRemainingMs > 0 && status.ticketOtpRemainingMs > 0
      ? ({
          state: "code",
          nickname: status.nickname,
          codeExpiresAt: now + status.ticketOtpRemainingMs,
        } as const)
      : ({ state: "expired" } as const);
  }
  if (status.status === "certified") return null;
  return { state: "expired" } as const;
}

export function withRemaining(state: PollState, now: number) {
  if (state.state === "waiting") {
    return { ...state, expiresInMs: Math.max(0, state.expiresAt - now) };
  }
  if (state.state === "code") {
    return { ...state, codeExpiresInMs: Math.max(0, state.codeExpiresAt - now) };
  }
  return state;
}

/**
 * A refusal means the code was wrong while its time remains and too late after. Anything else
 * is Cosmo's fault: after a timeout we cannot tell whether it made a session.
 */
export function certifyOutcome(kind: CosmoErrorKind, codeExpiresAt: number | null, now: number) {
  if (kind === "refused" || kind === "dead") {
    return codeExpiresAt !== null && codeExpiresAt > now ? "wrong_code" : "expired";
  }
  return "cosmo_error";
}

export function connectAllowed(
  existingAddresses: readonly string[],
  address: string,
  max = MAX_COSMO_SESSIONS,
) {
  const wanted = address.toLowerCase();
  return (
    existingAddresses.some((a) => a.toLowerCase() === wanted) || existingAddresses.length < max
  );
}

export type PollState = NonNullable<ReturnType<typeof pollState>>;

export const MAX_COOKIE_AGE_MS = 180 * 24 * 60 * 60 * 1000;

/** The earlier of Cosmo's expiry and the max age; a missing or unusable Cosmo expiry is ignored. */
export function cookieExpiry(cosmoExpiresAt: Date | null, now: number) {
  const cap = now + MAX_COOKIE_AGE_MS;
  const cosmo = cosmoExpiresAt?.getTime();
  return new Date(cosmo === undefined || Number.isNaN(cosmo) ? cap : Math.min(cosmo, cap));
}

export function pollFallback(
  last: PollState | null,
  ticketExpiresAt: number,
  now: number,
): PollState {
  if (ticketExpiresAt <= now) return { state: "expired" };
  if (!last) return { state: "waiting", expiresAt: ticketExpiresAt };
  if (last.state === "waiting") return last.expiresAt > now ? last : { state: "expired" };
  if (last.state === "code") return last.codeExpiresAt > now ? last : { state: "expired" };
  return last;
}

export function startRefusal(kind: CosmoErrorKind) {
  if (kind === "busy") return "cosmo_session_busy" as const;
  // a 4xx on the ticket call is Cosmo refusing the token (INVALID_RECAPTCHA)
  if (kind === "refused" || kind === "dead") return "cosmo_session_captcha" as const;
  return "cosmo_session_unavailable" as const;
}

export function connectBlocked(
  user: { banned: boolean | null; banExpires: Date | null; deletedAt: Date | null },
  now: number,
) {
  if (user.deletedAt) return true;
  return !!user.banned && (user.banExpires === null || user.banExpires.getTime() > now);
}

export function logoutConfirmed(result: { ok: true } | { ok: false; kind: CosmoErrorKind }) {
  return result.ok || result.kind === "dead";
}

export const MAX_CERTIFY_TRIES = 3;

/** Whether `tries` reserved calls (this one included) leave none for another code. */
export const lastCertifyTry = (tries: number, max = MAX_CERTIFY_TRIES) => tries >= max;

export function codeDeadline(last: PollState | null, ticketExpiresAt: number) {
  return last?.state === "code" ? last.codeExpiresAt : ticketExpiresAt;
}
