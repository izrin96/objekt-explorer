import { canBeOnTrade, inOwnMatches, type ListType } from "@repo/api/schemas/list";
import { BROWSE_MATCH_MODES, type BrowseMatchMode, type PostType } from "@repo/api/schemas/trade";
import { toIndexedArtist, type ValidArtist } from "@repo/cosmo/types/common";
import { REPRINT_2026 } from "@repo/lib/reprint";
import * as z from "zod";

import { filterSearchSchema } from "@/features/filters/search-schema";

import { comparedList, scopeOf, type TradeList } from "./compare-rule";

const feedSearchSchema = filterSearchSchema.extend({
  type: z.enum(["wtt", "wtb", "wts"]).optional().catch(undefined),
  slug: z.string().min(1).optional().catch(undefined),
  person: z.string().min(1).optional().catch(undefined),
});

export const browseSearchSchema = feedSearchSchema.extend({
  matches: z
    .preprocess((value) => (value === "1" ? 1 : value), z.literal(1))
    .optional()
    .catch(undefined),
  match: z.enum(BROWSE_MATCH_MODES).optional().catch(undefined),
  list: z.string().min(1).optional().catch(undefined),
});

export type BrowseSearch = z.infer<typeof browseSearchSchema>;

export const forYouSearchSchema = feedSearchSchema.extend({
  match: z.enum(["any", "mutual", "they_have", "they_want"]).optional().catch(undefined),
  list: z.string().min(1).optional().catch(undefined),
  partner: z.string().min(1).optional().catch(undefined),
});

export type ForYouSearch = z.infer<typeof forYouSearchSchema>;

export function oldPersonLink<T extends { person?: string; partner?: string }>(search: T) {
  const { person, partner, ...rest } = search;
  const id = person ?? partner;
  return id === undefined ? null : { id, rest };
}

export type BrowseRedirect =
  | { to: "/trade/for-you"; search: Omit<ForYouSearch, "partner" | "person"> }
  | { to: "/trade"; search: Omit<BrowseSearch, "match" | "matches" | "list" | "person"> };

export function browseRedirect(search: BrowseSearch): BrowseRedirect | null {
  const { match, matches, list, person: _person, ...rest } = search;
  if (match === "off") return { to: "/trade", search: rest };
  if (match === "any" || match === "mutual") {
    return { to: "/trade/for-you", search: { ...rest, match, list } };
  }
  if (matches === 1) return { to: "/trade/for-you", search: { ...rest, match: "any", list } };
  if (list !== undefined) return { to: "/trade", search: rest };
  return null;
}

export function forYouNormalise(
  search: ForYouSearch,
): Omit<ForYouSearch, "partner" | "person"> | null {
  const { partner: _partner, person: _person, ...rest } = search;
  const oneWay = rest.match === "they_have" || rest.match === "they_want";
  if (!oneWay) return null;
  return { ...rest, match: "any" };
}

export function forYouFallback(
  search: FeedSearch & { partner?: string },
): Omit<BrowseSearch, "match" | "matches" | "list" | "person"> {
  const { match: _match, list: _list, partner: _partner, person: _person, ...rest } = search;
  return rest;
}

type OwnList = {
  listType: ListType;
  isProfileBind: boolean;
  postOnly?: boolean;
  discoverable?: boolean | null;
};

export function canMatchOf(lists: readonly OwnList[]) {
  return lists.some(
    (list) => inOwnMatches(list) && canBeOnTrade(list.listType, list.isProfileBind),
  );
}

export function matchBlockOf(
  lists: readonly (OwnList & { name: string })[],
  hasProfile: boolean,
):
  | { kind: "none" }
  | { kind: "no_profile"; lists: string[] }
  | { kind: "unbound"; lists: string[] }
  | null {
  if (canMatchOf(lists)) return null;
  const offering = lists
    .filter((list) => inOwnMatches(list) && (list.listType === "have" || list.listType === "sale"))
    .map((list) => list.name);
  if (offering.length === 0) return { kind: "none" };
  return hasProfile
    ? { kind: "unbound", lists: offering }
    : { kind: "no_profile", lists: offering };
}

export function matchModeOf(search: { match?: string }): "any" | "mutual" {
  return search.match === "mutual" ? "mutual" : "any";
}

export function postTypeOf(search: FeedSearch, surface: Surface): PostType {
  const mutual = surface === "forYou" && matchModeOf(search) === "mutual";
  return mutual ? "wtt" : (search.type ?? "all");
}

export type Surface = "browse" | "forYou";

export type FeedSearch = Omit<BrowseSearch, "match" | "matches"> & { match?: string };

const reprintArtists: readonly string[] = REPRINT_2026.artists;

/**
 * Whether the Version filter can do anything. It reads the app's selection, not the `artist`
 * parameter, so it does not come and go while the Artist filter is used. An empty selection is
 * every artist.
 */
export function offersVersion(
  selectedArtistIds: readonly ValidArtist[],
  { slug, version }: Pick<FeedSearch, "slug" | "version">,
) {
  return (
    slug !== undefined ||
    version !== undefined ||
    selectedArtistIds.length === 0 ||
    selectedArtistIds.some((id) => reprintArtists.includes(toIndexedArtist(id)))
  );
}

type Artist = { artistMembers: { name: string }[] };

export function toBrowseInput(
  search: FeedSearch,
  artists: readonly Artist[],
  selectedArtistIds: readonly ValidArtist[],
  surface: Surface,
  tradeLists: readonly TradeList[],
) {
  const memberName = new Map(
    artists.flatMap((artist) =>
      artist.artistMembers.map((member) => [member.name.toLowerCase(), member.name] as const),
    ),
  );
  const type = postTypeOf(search, surface);
  const chosen = search.slug
    ? []
    : (search.artist ?? []).filter((id) => selectedArtistIds.includes(id));
  const artist = search.slug
    ? []
    : search.person
      ? (search.artist ?? [])
      : chosen.length > 0
        ? chosen
        : [...selectedArtistIds];
  const match: BrowseMatchMode = surface === "browse" ? "off" : matchModeOf(search);
  const list = comparedList(search.list, tradeLists, scopeOf(match, type))?.slug;

  return {
    type,
    slug: search.slug,
    person: search.person,
    match,
    list: match === "off" ? undefined : list,
    artist,
    member: (search.member ?? []).map((name) => memberName.get(name.toLowerCase()) ?? name),
    season: search.season ?? [],
    class: search.class ?? [],
    on_offline: search.on_offline ?? [],
    collection: search.collection ?? [],
    version: search.version,
  };
}

export type BrowseInput = ReturnType<typeof toBrowseInput>;
