export const ARTIST_IMAGES_KEY = "artist-images";

export const ARTISTS_CACHE_KEY = "artists";

type ArtistImages = {
  logoImageUrl: string;
  artistMembers: { profileImageUrl: string }[];
};

export function artistImageSources(
  artists: ArtistImages[],
  mirrored: Record<string, string>,
  bucketPrefix: string,
) {
  const sourceOf = new Map(Object.entries(mirrored).map(([source, copy]) => [copy, source]));
  const sources = new Set<string>();
  const add = (url: string) => sources.add(sourceOf.get(url) ?? url);
  for (const artist of artists) {
    add(artist.logoImageUrl);
    for (const member of artist.artistMembers) add(member.profileImageUrl);
  }
  return [...sources].filter((url) => url !== "" && !url.startsWith(bucketPrefix));
}

export function withMirroredImages<T extends ArtistImages>(
  artists: T[],
  mirrored: Record<string, string>,
): T[] {
  return artists.map((artist) => ({
    ...artist,
    logoImageUrl: mirrored[artist.logoImageUrl] ?? artist.logoImageUrl,
    artistMembers: artist.artistMembers.map((member) => ({
      ...member,
      profileImageUrl: mirrored[member.profileImageUrl] ?? member.profileImageUrl,
    })),
  }));
}
