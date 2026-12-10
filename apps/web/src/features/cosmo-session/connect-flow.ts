import type { Outputs } from "@repo/api";
import { RENEW_NOTICE_DAYS } from "@repo/api/schemas/cosmo-session";

type QrPoll = Outputs["cosmoSession"]["qrPoll"];
type QrStart = Outputs["cosmoSession"]["qrStart"];

export type FlowState =
  | { kind: "minting" }
  | { kind: "qr"; qr: string; expiresAt: number }
  | { kind: "code"; nickname: string | null; codeExpiresAt: number }
  | { kind: "submitting"; nickname: string | null; codeExpiresAt: number }
  | { kind: "wrongCode"; nickname: string | null; codeExpiresAt: number }
  | { kind: "connected"; nickname: string }
  | { kind: "expired" }
  | { kind: "cosmoError" }
  | { kind: "unavailable" }
  | { kind: "busy" }
  | { kind: "limit" }
  | { kind: "notAllowed" }
  | { kind: "rateLimited" };

type Kind = FlowState["kind"];
type CodeStep = Extract<FlowState, { kind: "code" | "wrongCode" }>;

const isCodeStep = (state: FlowState): state is CodeStep =>
  state.kind === "code" || state.kind === "wrongCode";

export const minting = (): FlowState => ({ kind: "minting" });

export const started = ({ qr, expiresInMs }: QrStart, now: number): FlowState => ({
  kind: "qr",
  qr,
  expiresAt: now + expiresInMs,
});

export const connected = (nickname: string): FlowState => ({ kind: "connected", nickname });

export function submitting(state: FlowState): FlowState {
  if (!isCodeStep(state)) return state;
  return {
    kind: "submitting",
    nickname: state.nickname,
    codeExpiresAt: state.codeExpiresAt,
  };
}

export function pollResult(state: FlowState, poll: QrPoll, now: number): FlowState {
  if (state.kind !== "qr" && !isCodeStep(state)) return state;
  if (poll.state === "expired") return { kind: "expired" };
  if (poll.state === "waiting") {
    return state.kind === "qr" ? { ...state, expiresAt: now + poll.expiresInMs } : state;
  }
  const codeExpiresAt = now + poll.codeExpiresInMs;
  if (state.kind === "wrongCode") return { ...state, codeExpiresAt };
  return { kind: "code", nickname: poll.nickname, codeExpiresAt };
}

export function pollRefused(state: FlowState, reason: string | null): FlowState {
  if (reason === "cosmo_session_expired" && (state.kind === "qr" || isCodeStep(state))) {
    return { kind: "expired" };
  }
  return state;
}

export function clockTick(state: FlowState, now: number): FlowState {
  if (state.kind === "qr" && state.expiresAt <= now) return { kind: "expired" };
  if (isCodeStep(state) && state.codeExpiresAt <= now) return { kind: "expired" };
  return state;
}

const REASON_KIND: Record<string, Kind> = {
  cosmo_session_expired: "expired",
  cosmo_session_cosmo_error: "cosmoError",
  cosmo_session_unavailable: "unavailable",
  cosmo_session_captcha: "unavailable",
  cosmo_session_busy: "busy",
  cosmo_session_limit: "limit",
  cosmo_session_not_allowed: "notAllowed",
  user_rate_limit: "rateLimited",
};

type Terminal = Extract<
  FlowState,
  {
    kind:
      | "expired"
      | "cosmoError"
      | "unavailable"
      | "busy"
      | "limit"
      | "notAllowed"
      | "rateLimited";
  }
>;

export function refused(state: FlowState, reason: string | null): FlowState {
  if (reason === "cosmo_session_wrong_code" && state.kind === "submitting") {
    return {
      kind: "wrongCode",
      nickname: state.nickname,
      codeExpiresAt: state.codeExpiresAt,
    };
  }
  const kind = reason === null ? undefined : REASON_KIND[reason];
  if (kind) return { kind } as Terminal;
  return { kind: state.kind === "submitting" ? "cosmoError" : "unavailable" };
}

export const isPolling = (state: FlowState) => state.kind === "qr" || isCodeStep(state);

export function retryLabel(state: FlowState): "new" | "again" | null {
  switch (state.kind) {
    case "expired":
      return "new";
    case "cosmoError":
    case "unavailable":
    case "busy":
    case "rateLimited":
      return "again";
    default:
      return null;
  }
}

export function remaining(expiresAt: number, now: number) {
  const seconds = Math.max(0, Math.ceil((expiresAt - now) / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export const codeInput = (raw: string) => raw.replaceAll(/\D/g, "").slice(0, 2);

export function parseCode(value: string) {
  return /^\d{2}$/.test(value) ? Number(value) : null;
}

const DAY_MS = 86_400_000;

export function expiryNotice(expiresAt: number, now: number) {
  const left = expiresAt - now;
  if (left <= 0 || left >= RENEW_NOTICE_DAYS * DAY_MS) return null;
  return Math.floor(left / DAY_MS);
}
