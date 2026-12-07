import type { PartnerList, PartnerPost } from "@repo/api/schemas/offer";

import type { OfferPick } from "@/features/offers/pick";

/** An Offer on choice: a post, `slug` its lead's; `postId` is null from a server before post ids. */
type Post = { postId?: number | null; slug: string; want?: string | null; buy?: boolean };

/** The key Offer on keys a choice by: its post id, else its lead's slug from a server before post ids. */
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
};

/**
 * Offer on's choices, have and sale posts (`lists`, when they are what You get asks from) then
 * Buy posts (`buy`, none in a counter): one per post from `posts`, its name and type read from the
 * lists by its lead's slug; from a server before `posts`, one per list, keyed by slug.
 */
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
          },
        ]
      : [];
  });
}

/**
 * The partner's Buy posts as Offer on choices: the want lists that lead their own post, in order.
 */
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

/**
 * Where Offer on opens, as a choice's key: the first of these that is one of the partner's posts,
 * the start, the matches' post and the added matches' post (each by id, then by slug), the row's
 * lead post and the first get pick's list, else their first that is not a Buy post; a want list
 * names the post it pairs with. A Buy post is found only from the start, the matches' post and the
 * added matches' post: a row's lead post and the first get pick's list never open on one.
 */
export function openPostOf(
  posts: readonly Post[],
  from: {
    /** the post the builder starts from */
    startPost?: number;
    /** the post the matches are, by id */
    matchesPostId?: number;
    /** the post the added matches came from, by id */
    addedPostId?: number | null;
    startList?: string;
    matchesPost?: string;
    addedPost?: string | null;
    /** the list the builder is addressed to: a row's lead post, which may be a want list */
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

/**
 * The key of the post the offer is on: the sender's choice (`undefined` not chosen yet), else where
 * it opened; none while the partner has no posts.
 */
export function chosenPostOf(
  posts: readonly Post[],
  chosen: string | undefined,
  open: string | undefined,
): string | null {
  if (posts.length === 0) return null;
  return posts.some((post) => postKeyOf(post) === chosen) ? chosen! : (open ?? null);
}

/** Why a You get pick can't be sent on that post, or null. A kept objekt is the partner's own offer. */
export function postProblem(
  pick: Pick<OfferPick, "listSlug" | "kept">,
  hasPosts: boolean,
  post: string | null,
): "other_post" | null {
  if (!hasPosts || pick.kept) return null;
  return pick.listSlug !== null && pick.listSlug !== post ? "other_post" : null;
}

/**
 * The want list a start names, when it is one of the partner's Buy posts. The matches' post, else
 * the added matches' want list, decides alone when set: a paired one is no start, and the target
 * is read only without either.
 */
export function startWantOf(
  wantLists: readonly { slug: string; buy: boolean }[],
  from: { matchesPost?: string; addedWant?: string | null; target?: string },
): string | undefined {
  const slug = from.matchesPost ?? from.addedWant ?? from.target;
  return slug != null && wantLists.some((list) => list.slug === slug && list.buy)
    ? slug
    : undefined;
}

/**
 * What You give keeps to and what the request names, by `web-trade-offers` Recipients who take
 * only what they want: a Buy post under Offer on to its want list, whatever You get asks; else a
 * new ask goes to the post's want list, a counter asking nothing new to every one, else a start
 * (only with no Offer on choices) to its want list, else the post's. The request names the post by
 * `postId` and by its lead's slug, which a server before post ids reads.
 */
export function offerOnOf(i: {
  /** the chosen post's key (`postKeyOf`) */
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

/**
 * Which want list the rule holds You give to, by `web-trade-offers` Recipients who take only what
 * they want: the held post's want list, or none on a post without one, while that post is closed
 * (`open` false); every closed post's want list on an offer on no post (`partnerRules.wantedOnly`
 * and `wantsOnTrade` are that case's); null where nothing is filtered. A server from before the item
 * sends no `open`, and its account-wide `wantedOnly` decides, as it did.
 */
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

/** The partner's post the offer is held by, found by the request's post id, else its lead's slug. */
export function heldPostOf<P extends { postId: number; lead: string }>(
  posts: readonly P[] | undefined,
  input: ReturnType<typeof offerOnOf>["input"],
): P | undefined {
  if (input.postId !== undefined) return posts?.find((post) => post.postId === input.postId);
  const slug = input.post ?? input.wantList;
  return slug === undefined ? undefined : posts?.find((post) => post.lead === slug);
}

export type GiveMark = "warn" | "refuse";

/**
 * How a give off the post's Want is marked "Not on their Want": a refusal while the rule filters
 * (`giveRule` not null), a warning on an open post, nothing on an offer on no post with every post
 * open, or from a server that says nothing of the post.
 */
export function markLevel(
  rule: ReturnType<typeof giveRule>,
  gives: ReturnType<typeof offerOnOf>["gives"],
  open: boolean | undefined,
): GiveMark | null {
  if (rule !== null) return "refuse";
  if (gives === "every" || open === undefined) return null;
  return "warn";
}

/**
 * The gives marked "Not on their Want", by key. `wanted` holds the objekt ids on the Want the offer
 * is held to, `"none"` for a post without a want list (every give is off it), and is undefined
 * while unknown. A give the recipient asked for in the countered offer (`asked`: its objekt ids,
 * and the collections of its any-copy asks) carries no mark, since every case exempts it.
 */
export function giveMarks(
  picks: readonly Pick<OfferPick, "key" | "objektId" | "collectionSlug">[],
  i: {
    level: GiveMark | null;
    wanted: ReadonlySet<string> | "none" | undefined;
    asked: { ids: ReadonlySet<string>; slugs: ReadonlySet<string> };
  },
): Map<string, GiveMark> {
  const marks = new Map<string, GiveMark>();
  if (i.level === null || i.wanted === undefined) return marks;
  for (const pick of picks) {
    if (pick.objektId === null) continue;
    if (i.asked.ids.has(pick.objektId) || i.asked.slugs.has(pick.collectionSlug)) continue;
    if (i.wanted === "none" || !i.wanted.has(pick.objektId)) marks.set(pick.key, i.level);
  }
  return marks;
}
