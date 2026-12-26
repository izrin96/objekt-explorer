import { fetchArtist, fetchArtists } from "@repo/cosmo/server/artists";
import type { CosmoArtistWithMembersBFF, CosmoMemberBFF } from "@repo/cosmo/types/artists";
import type { ValidArtist } from "@repo/cosmo/types/common";
import { validArtists } from "@repo/cosmo/types/common";
import { ARTIST_IMAGES_KEY, ARTISTS_CACHE_KEY, withMirroredImages } from "@repo/lib/artist-images";

import snapshot from "../data/artists.json";
import { getStaleCache, redis, redisFailOpen } from "./redis";
import { getAccessToken } from "./token";

const missingMembers: CosmoMemberBFF[] = [
  {
    id: 32,
    name: "MinGyeol",
    units: "unevermet",
    alias: "id3",
    profileImageUrl:
      "https://static.cosmo.fans/uploads/member-profile/idntt-%EB%AF%BC%EA%B2%B0.jpg",
    backgroundImageUrl: "",
    order: 3,
    createdAt: "2025-07-11T15:06:23.618Z",
    updatedAt: "2025-07-11T15:06:23.618Z",
    mainObjektImageUrl: null,
    artistId: "idntt",
    primaryColorHex: "#C4624E",
  },
  {
    id: 35,
    name: "JuHo",
    units: "unevermet",
    alias: "id6",
    profileImageUrl: "https://static.cosmo.fans/uploads/member-profile/idntt-주호.jpg",
    backgroundImageUrl: "",
    order: 6,
    createdAt: "2025-07-11T15:09:29.308Z",
    updatedAt: "2026-12-03T09:46:27.070Z",
    mainObjektImageUrl: null,
    artistId: "idntt",
    primaryColorHex: "#FF833E",
  },
];

/**
 * Every artist and its members. The root loader awaits this on every page, so it never waits on
 * Cosmo once a list is stored (`getStaleCache`), and with none stored and Cosmo down it serves
 * the snapshot in `data/artists.json`.
 */
export async function getArtists() {
  try {
    return await getStaleCache(ARTISTS_CACHE_KEY, 60 * 60, fetchArtistsFromCosmo);
  } catch {
    return structuredClone(snapshot) as CosmoArtistWithMembersBFF[];
  }
}

/** An artist's name as Cosmo writes it, from the snapshot, for a read that must not ask Cosmo. */
export function artistTitle(artist: string): string {
  const id = artist.toLowerCase();
  return snapshot.find((known) => known.name.toLowerCase() === id)?.title ?? artist;
}

async function fetchArtistsFromCosmo() {
  const { accessToken } = await getAccessToken();
  const artists = await fetchArtists(accessToken);
  const artistMembers = await Promise.all(
    artists.map((artist) => fetchArtist(accessToken, artist.name)),
  );

  const idnttArtist = artistMembers.find((a) => a.name === "idntt");
  if (idnttArtist) {
    // Backups for members Cosmo dropped or will drop; skip any it still returns.
    const listed = new Set(idnttArtist.artistMembers.map((m) => m.id));
    idnttArtist.artistMembers.push(...missingMembers.filter((m) => !listed.has(m.id)));
    idnttArtist.artistMembers.sort((a, b) => a.order - b.order);
  }

  artistMembers.sort((a, b) => {
    const aIndex = validArtists.indexOf(a.name as ValidArtist);
    const bIndex = validArtists.indexOf(b.name as ValidArtist);
    return aIndex - bIndex;
  });

  const missing = validArtists.filter(
    (name) => !artistMembers.some((a) => a.name === name && a.artistMembers.length > 0),
  );
  if (missing.length > 0) throw new Error(`Cosmo returned no members for ${missing.join(", ")}`);

  const mirrored = await redisFailOpen("artist images", () => redis.hgetall(ARTIST_IMAGES_KEY));
  return withMirroredImages(artistMembers, mirrored ?? {});
}
