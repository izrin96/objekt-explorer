import { peopleInputSchema } from "@repo/api/schemas/trade";
import { handleName } from "@repo/api/schemas/trade-person";
import { artistTitle } from "@repo/api/services/artist";
import { fetchCollectionsBySlug } from "@repo/api/services/list/collections";
import { fetchListForCard, fetchListPreviews, ownsList } from "@repo/api/services/list/read";
import { fetchRuleAdditions } from "@repo/api/services/list/rules/index";
import { leadRows } from "@repo/api/services/objekt/collection";
import { fetchShowcase } from "@repo/api/services/objekt/owned";
import { fetchProfileCounts, fetchStoredProfile } from "@repo/api/services/profile";
import { peopleFeed } from "@repo/api/services/trade/feed/people";
import { resolveTradePerson } from "@repo/api/services/trade/person";
import { isAddress } from "@repo/lib";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import { listOwnerName } from "@/features/list/list-owner";
import { collectionName } from "@/features/objekt/collection-name";
import type { OgArt, OgCard } from "@/features/og/card";
import { pageText } from "@/features/og/page-text";
import type { OgTarget } from "@/features/og/target";
import { slugTarget } from "@/features/trade/person-page";
import type { PersonPostData, PostSideData } from "@/features/trade/post-types";
import { presentTags } from "@/features/trade/share-preview";
import { displayNickname } from "@/lib/address";
import { isNotFound } from "@/lib/orpc-error";

const CARD_ART = 6;
const SIDE_ART = 4;
const LIST_SCAN = 4 * CARD_ART;

type Collections = Record<string, ValidObjekt>;

const toArt = (
  collection: Pick<ValidObjekt, "thumbnailImage" | "frontImage" | "backgroundColor">,
): OgArt => ({
  src: collection.thumbnailImage || collection.frontImage,
  backgroundColor: collection.backgroundColor,
});

const distinctArt = (art: OgArt[]) =>
  [...new Map(art.map((each) => [each.src, each])).values()].slice(0, CARD_ART);

async function pageCard(page: Extract<OgTarget, { kind: "page" }>["page"]): Promise<OgCard> {
  const { collections } = await leadRows([]);
  const { title, description } = pageText(page, "en");
  return { kind: "page", title, description, art: collections.slice(0, CARD_ART).map(toArt) };
}

async function profileCard(nickname: string): Promise<OgCard | null> {
  const stored = await fetchStoredProfile(nickname);
  const profile = stored ?? (isAddress(nickname) ? { address: nickname, nickname: null } : null);
  if (!profile) return null;
  const [counts, showcase] = await Promise.all([
    fetchProfileCounts(profile.address),
    fetchShowcase(profile.address, CARD_ART),
  ]);
  if (!stored && counts?.objekts === 0) return null;
  return {
    kind: "profile",
    name: displayNickname(profile.address, profile.nickname),
    counts: counts && { owned: counts.objekts, collections: counts.collections },
    art: showcase.map(toArt),
  };
}

async function listCard(lookup: Parameters<typeof fetchListForCard>[0]): Promise<OgCard | null> {
  const list = await fetchListForCard(lookup);
  if (!list) return null;
  const [[preview], rules] = await Promise.all([
    fetchListPreviews([list.slug], LIST_SCAN),
    list.listType === "want" ? fetchRuleAdditions(list.id) : null,
  ]);
  return {
    kind: "list",
    name: list.name,
    owner: listOwnerName(list),
    listType: list.listType,
    count: (preview?.count ?? 0) + (rules?.count ?? 0),
    art: distinctArt([...(preview?.objekts ?? []), ...(rules?.samples ?? [])].map(toArt)),
  };
}

async function profileListCard(nickname: string, slug: string) {
  const profile = await fetchStoredProfile(nickname);
  return profile ? listCard({ profileSlug: slug, profileAddress: profile.address }) : null;
}

function sideArt(side: PostSideData, collections: Collections, limit: number) {
  const slugs = new Set([
    ...(side.first ? [side.first] : []),
    ...side.items.map((item) => item.slug),
    ...side.rules.flatMap((rule) => rule.samples),
  ]);
  return [...slugs]
    .flatMap((slug) => collections[slug] ?? [])
    .slice(0, limit)
    .map(toArt);
}

async function readPosts(handle: string, slug?: string) {
  const person = await resolveTradePerson({ handle }).catch((error: unknown) => {
    if (isNotFound(error)) return null;
    throw error;
  });
  if (!person || (slug !== undefined && !(await ownsList(slug, person.userId)))) return null;
  const { people, collections } = await peopleFeed(
    null,
    peopleInputSchema.parse({ person: person.userId }),
  );
  const row = people[0];
  return row ? { name: handleName(person.handle), posts: row.posts, collections } : null;
}

async function personCard(handle: string): Promise<OgCard | null> {
  const found = await readPosts(handle);
  if (!found) return null;
  const sides = found.posts.flatMap((post) => post.sides);
  const offered = sides.filter((side) => side.role !== "want");
  const art = [...offered, ...sides.filter((side) => side.role === "want")].flatMap((side) =>
    sideArt(side, found.collections, CARD_ART),
  );
  return {
    kind: "person",
    name: found.name,
    postCount: found.posts.length,
    tags: presentTags(found.posts.flatMap((post) => post.tags)),
    art: distinctArt(art),
  };
}

function postCard(name: string, { tags, sides }: PersonPostData, collections: Collections): OgCard {
  return {
    kind: "post",
    name,
    tags: presentTags(tags),
    sides: sides.map((side) => ({
      role: side.role,
      count: side.copyCount,
      art: sideArt(side, collections, SIDE_ART),
    })),
  };
}

async function objektCard(slug: string): Promise<OgCard | null> {
  const [collection] = await fetchCollectionsBySlug([slug], []);
  if (!collection) return null;
  return {
    kind: "objekt",
    name: collectionName(slug, collection),
    artist: artistTitle(collection.artist),
    season: collection.season,
    class: collection.class,
    art: { src: collection.frontImage, backgroundColor: collection.backgroundColor },
  };
}

/**
 * What a card shows, read from the database as a signed-out visitor, or null when its page shows
 * such a visitor nothing.
 */
export async function loadOgCard(target: OgTarget): Promise<OgCard | null> {
  switch (target.kind) {
    case "page":
      return pageCard(target.page);
    case "profile":
      return profileCard(target.nickname);
    case "list":
      return listCard({ slug: target.slug });
    case "profile-list":
      return profileListCard(target.nickname, target.slug);
    case "person":
      return personCard(target.handle);
    case "post": {
      const found = await readPosts(target.handle, target.slug);
      if (!found) return null;
      const post = slugTarget(found.posts, target.slug);
      return post.kind === "post" ? postCard(found.name, post.post, found.collections) : null;
    }
    case "objekt":
      return objektCard(target.slug);
  }
}
