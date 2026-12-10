import { LOADER_READ_STALE_MS, orpc } from "@/lib/orpc";

export const cosmoSessionsOptions = orpc.cosmoSession.list.queryOptions({
  staleTime: LOADER_READ_STALE_MS,
  retry: false,
});

export const SYNC_POLL_MS = 10_000;

export const QR_POLL_MS = 3_000;
