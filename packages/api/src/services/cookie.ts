import { getCookie } from "@tanstack/react-start/server";

import { artistsArraySchema } from "../schemas/common/artist";

export async function parseSelectedArtists() {
  const value = getCookie("artists");

  if (value === undefined) return [];

  try {
    return artistsArraySchema.catch([]).parse(JSON.parse(value));
  } catch {
    return [];
  }
}
