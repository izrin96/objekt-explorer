import type {
  CandidateItem,
  PartnerList,
  PartnerPost,
  PickerNarrowing,
} from "@repo/api/schemas/offer";
import { givenVersion, wantedKeyOf } from "@repo/api/schemas/offer-ask";
import type { PostTag } from "@repo/api/schemas/trade-post";

import { postPays } from "@/features/offers/card-price";
import type { OfferPick } from "@/features/offers/pick";
import { countOf } from "@/features/offers/quantity";

type Post = { postId?: number | null; slug: string; want?: string | null; buy?: boolean };

export function postKeyOf(post: Pick<Post, "postId" | "slug">): string {
  return post.postId == null ? post.slug : String(post.postId);
}

type Choice = {
  postId: number | null;
  slug: string;
  name: string;
  type: PartnerList["type"] | "want";
  want: string | null;
  buy: boolean;
  tags?: PostTag[];
  number?: number;
};

export function postChoicesOf(
  theirs: {
    lists?: readonly PartnerList[];
    wantLists?: readonly { slug: string; name: string; buy: boolean }[];
    posts?: readonly PartnerPost[];
  },
  with_: { lists: boolean; buy: boolean },
): Choice[] {
  const lists = theirs.lists ?? [];
  const wantLists = theirs.wantLists ?? [];
  if (theirs.posts === undefined) {
    return [
      ...(with_.lists
        ? lists.map((list): Choice => ({
            postId: null,
            slug: list.slug,
            name: list.name,
            type: list.type,
            want: list.want,
            buy: false,
          }))
        : []),
      ...(with_.buy ? buyPostsOf(wantLists) : []),
    ];
  }
  return theirs.posts.flatMap((post): Choice[] => {
    if (post.buy) {
      const list = wantLists.find((want) => want.slug === post.lead && want.buy);
      return with_.buy && list
        ? [
            {
              postId: post.postId,
              slug: post.lead,
              name: list.name,
              type: "want",
              want: null,
              buy: true,
              tags: post.tags,
              number: post.number,
            },
          ]
        : [];
    }
    const list = lists.find((have) => have.slug === post.lead);
    return with_.lists && list
      ? [
          {
            postId: post.postId,
            slug: post.lead,
            name: list.name,
            type: list.type,
            want: post.want,
            buy: false,
            tags: post.tags,
            number: post.number,
          },
        ]
      : [];
  });
}

export function buyPostsOf(wantLists: readonly { slug: string; name: string; buy: boolean }[]) {
  return wantLists.flatMap((list) =>
    list.buy
      ? [
          {
            postId: null,
            slug: list.slug,
            name: list.name,
            type: "want" as const,
            want: null,
            buy: true,
          },
        ]
      : [],
  );
}

export function openPostOf(
  posts: readonly Post[],
  from: {
    startPost?: number;
    matchesPostId?: number;
    addedPostId?: number | null;
    startList?: string;
    matchesPost?: string;
    addedPost?: string | null;
    lead?: string;
    get?: readonly Pick<OfferPick, "listSlug">[];
  },
): string | undefined {
  const byId = (id: number | null | undefined) =>
    id == null ? undefined : posts.find((post) => post.postId === id);
  const asPost = (slug: string | null | undefined, buy: boolean) =>
    slug == null
      ? undefined
      : posts.find(
          (post) =>
            (buy || post.buy !== true) &&
            (post.slug === slug || (post.want != null && post.want === slug)),
        );
  const open =
    byId(from.startPost) ??
    asPost(from.startList, true) ??
    byId(from.matchesPostId) ??
    asPost(from.matchesPost, true) ??
    byId(from.addedPostId) ??
    asPost(from.addedPost, true) ??
    asPost(from.lead, false) ??
    asPost(from.get?.find((pick) => pick.listSlug !== null)?.listSlug, false) ??
    posts.find((post) => post.buy !== true);
  return open && postKeyOf(open);
}

export function chosenPostOf(
  posts: readonly Post[],
  chosen: string | undefined,
  open: string | undefined,
): string | null {
  if (posts.length === 0) return null;
  return posts.some((post) => postKeyOf(post) === chosen) ? chosen! : (open ?? null);
}

export function postProblem(
  pick: Pick<OfferPick, "key" | "listSlug" | "kept" | "setId" | "setGone">,
  hasPosts: boolean,
  post: string | null,
  live: ReadonlyMap<string, Pick<CandidateItem, "listSlug">>,
): "other_post" | null {
  if (!hasPosts || pick.kept || (pick.setGone && pick.listSlug === post)) return null;
  const { listSlug } = (pick.setId === undefined ? live.get(pick.key) : undefined) ?? pick;
  return listSlug !== null && listSlug !== post ? "other_post" : null;
}

export function startWantOf(
  wantLists: readonly { slug: string; buy: boolean }[],
  from: { matchesPost?: string; addedWant?: string | null; target?: string },
): string | undefined {
  const slug = from.matchesPost ?? from.addedWant ?? from.target;
  return slug != null && wantLists.some((list) => list.slug === slug && list.buy)
    ? slug
    : undefined;
}

export function wantPostLineOf(
  tags: readonly PostTag[] | undefined,
): "buying" | "swaps" | "swaps_or_buying" | "untagged" {
  const swaps = tags?.includes("wtt") === true;
  if (postPays(tags)) return swaps ? "swaps_or_buying" : "buying";
  return swaps ? "swaps" : "untagged";
}

export function offerOnOf(i: {
  postKey: string | null;
  posts: readonly Post[];
  startWant: string | undefined;
  newAsk: boolean;
  counter: boolean;
}): {
  gives: { want: string; buy: boolean } | "none" | "every";
  input: { postId?: number; post?: string; wantList?: string };
} {
  const post = i.posts.find((p) => postKeyOf(p) === i.postKey) ?? null;
  const postId = post?.postId == null ? {} : { postId: post.postId };
  if (post?.buy === true) {
    return { gives: { want: post.slug, buy: true }, input: { ...postId, wantList: post.slug } };
  }
  const onPost = (): ReturnType<typeof offerOnOf> =>
    post === null
      ? { gives: "every", input: {} }
      : post.want == null
        ? { gives: "none", input: { ...postId, post: post.slug } }
        : { gives: { want: post.want, buy: false }, input: { ...postId, post: post.slug } };
  if (i.newAsk) return onPost();
  if (i.counter) return { gives: "every", input: {} };
  if (i.startWant !== undefined && i.posts.length === 0) {
    return { gives: { want: i.startWant, buy: true }, input: { wantList: i.startWant } };
  }
  return onPost();
}

export function giveRule(
  rules: { wantedOnly: boolean; wantsOnTrade: boolean } | undefined,
  gives: ReturnType<typeof offerOnOf>["gives"],
  open: boolean | undefined,
): { want: string } | "all" | "none" | null {
  if (gives === "every") return rules?.wantedOnly && rules.wantsOnTrade ? "all" : null;
  const closed = open === undefined ? rules?.wantedOnly === true : !open;
  if (!closed) return null;
  if (gives === "none") return "none";
  return { want: gives.want };
}

export function mayLeaveEmpty(
  post: Pick<PartnerPost, "tags"> | undefined,
  rule: ReturnType<typeof giveRule>,
): { give: boolean; get: boolean } {
  if (!post?.tags) return { give: true, get: true };
  return {
    give: rule === "none" || post.tags.includes("wts"),
    get: postPays(post.tags),
  };
}

export type GiveMatch =
  | { keep: "post"; wantList: string; post: string; locked: boolean }
  | { keep: "closed" }
  | { keep: "every" }
  | { keep: "none" };

export function giveMatch(
  gives: ReturnType<typeof offerOnOf>["gives"],
  rule: ReturnType<typeof giveRule>,
  post: string | null | undefined,
): GiveMatch {
  if (gives === "every") return rule === "all" ? { keep: "closed" } : { keep: "every" };
  if (gives === "none") return { keep: "none" };
  return { keep: "post", wantList: gives.want, post: post ?? gives.want, locked: rule !== null };
}

type MatchInput =
  | { matchOnly: false }
  | ({ matchOnly: true } & Pick<PickerNarrowing, "wantList" | "wantedOnly">);

export function matchInput(give: GiveMatch, matchOnly: boolean): MatchInput {
  if (!matchOnly) return { matchOnly: false };
  if (give.keep === "post") return { matchOnly: true, wantList: give.wantList };
  if (give.keep === "closed") return { matchOnly: true, wantedOnly: true };
  return { matchOnly: true };
}

export const giveLocked = (give: GiveMatch) =>
  give.keep === "closed" || (give.keep === "post" && give.locked);

export function matchOn(give: GiveMatch, chosen: boolean): boolean {
  if (give.keep === "none") return false;
  return giveLocked(give) || chosen;
}

export function heldPostOf<P extends { postId: number; lead: string }>(
  posts: readonly P[] | undefined,
  input: ReturnType<typeof offerOnOf>["input"],
): P | undefined {
  if (input.postId !== undefined) return posts?.find((post) => post.postId === input.postId);
  const slug = input.post ?? input.wantList;
  return slug === undefined ? undefined : posts?.find((post) => post.lead === slug);
}

type MarkLevel = "warn" | "refuse";

export type GiveMark = MarkLevel | { kind: "overCount"; count: number };

export function markLevel(
  rule: ReturnType<typeof giveRule>,
  gives: ReturnType<typeof offerOnOf>["gives"],
  open: boolean | undefined,
): MarkLevel | null {
  if (rule !== null) return "refuse";
  if (gives === "every" || open === undefined) return null;
  return "warn";
}

type Give = Pick<
  OfferPick,
  "key" | "objektId" | "collectionSlug" | "count" | "reprint" | "undecided"
>;

export type Asked = { ids: ReadonlySet<string>; anyCopy: ReadonlyMap<string, number> };

export function askedOf(picks: readonly Omit<Give, "key">[]): Asked {
  const ids = new Set<string>();
  const anyCopy = new Map<string, number>();
  for (const pick of picks) {
    const { objektId, collectionSlug } = pick;
    if (objektId !== null) ids.add(objektId);
    else anyCopy.set(collectionSlug, (anyCopy.get(collectionSlug) ?? 0) + countOf(pick));
  }
  return { ids, anyCopy };
}

export function askedGives(picks: readonly Give[], asked: Asked): Set<string> {
  const open = new Map(asked.anyCopy);
  const keys = new Set<string>();
  for (const pick of picks) {
    const { key, objektId, collectionSlug } = pick;
    if (objektId === null || !asked.ids.has(objektId)) {
      const left = open.get(collectionSlug) ?? 0;
      if (left === 0) continue;
      open.set(collectionSlug, Math.max(0, left - countOf(pick)));
    }
    keys.add(key);
  }
  return keys;
}

export function giveMarks(
  picks: readonly Give[],
  i: {
    level: MarkLevel | null;
    wanted: ReadonlySet<string> | "none" | undefined;
    wantCounts?: Readonly<Record<string, number | undefined>>;
    asked: Asked;
  },
): Map<string, GiveMark> {
  const marks = new Map<string, GiveMark>();
  if (i.level === null || i.wanted === undefined) return marks;
  const given = new Map<string, number>();
  const keyOf = (pick: Give) => wantedKeyOf(i.wantCounts, pick.collectionSlug, givenVersion(pick));
  const give = (pick: Give) => {
    const key = keyOf(pick);
    const count = (given.get(key) ?? 0) + countOf(pick);
    given.set(key, count);
    return count;
  };
  const asked = askedGives(picks, i.asked);
  // what they asked for takes up their count first, wherever it stands in the side
  for (const pick of picks) if (asked.has(pick.key)) give(pick);
  for (const pick of picks) {
    if (pick.objektId === null || asked.has(pick.key)) continue;
    const offWant = i.wanted === "none" || !i.wanted.has(pick.objektId);
    if (offWant && !i.asked.anyCopy.has(pick.collectionSlug)) {
      marks.set(pick.key, i.level);
      continue;
    }
    const count = i.wantCounts?.[keyOf(pick)];
    if (count !== undefined && give(pick) > count) {
      marks.set(pick.key, { kind: "overCount", count });
    }
  }
  return marks;
}
