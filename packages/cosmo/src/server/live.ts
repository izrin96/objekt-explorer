import type { ValidArtist } from "../types/common";
import type { LiveSession } from "../types/live";
import { cosmo } from "./http";

export async function fetchLiveSessions(token: string, artistId: ValidArtist) {
  return await cosmo<LiveSession[]>("/bff/v3/live-sessions", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    query: {
      skip: 0,
      take: 30,
      artistId,
    },
  });
}

export async function fetchLiveSession(token: string, id: string) {
  return await cosmo<LiveSession>(`/bff/v3/live-sessions/${encodeURIComponent(id)}`, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
