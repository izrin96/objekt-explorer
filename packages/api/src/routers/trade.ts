import { ORPCError } from "@orpc/server";
import { getRequestHeaders } from "@tanstack/react-start/server";
import * as z from "zod";

import { refuse } from "../lib/refuse";
import { authed, optionalAuthed, pub } from "../orpc";
import { documented, errorResponses, type OperationObject } from "../schemas/common/documented";
import {
  peopleInputSchema,
  peopleOutputSchema,
  collectionPostCountsInputSchema,
  collectionPostCountsOutputSchema,
  listMatchesInputSchema,
  mutualCountInputSchema,
  deletePostInputSchema,
  savePostInputSchema,
  setOpenToOffersInputSchema,
  startSideInputSchema,
  sideItemsInputSchema,
  sideItemsOutputSchema,
  tabCountsOutputSchema,
  takeDownPostInputSchema,
  tradePartnerInputSchema,
  tradePostInputSchema,
  unshownEntriesInputSchema,
} from "../schemas/trade";
import { tradePersonInputSchema, tradePersonOutputSchema } from "../schemas/trade-person";
import { limitListWrites } from "../services/list/shared";
import { tabCounts } from "../services/offer/tab-counts";
import { ipRateLimited, refuseOverUserLimit, userRateLimited } from "../services/redis";
import { collectionPostCounts } from "../services/trade/feed/counts";
import { fetchMyDrafts } from "../services/trade/feed/drafts";
import { bumpPerson, fetchMyPosts, isTradeBlocked } from "../services/trade/feed/mine";
import { peopleFeed } from "../services/trade/feed/people";
import {
  fetchListMatches,
  fetchMarketMatches,
  fetchProfileMatches,
  fetchSideItems,
} from "../services/trade/feed/sides";
import { fetchUnshownEntries } from "../services/trade/feed/unshown";
import {
  fetchHiddenPartners,
  fetchHiddenPosts,
  hidePartner,
  hidePost,
  unhidePartner,
  unhidePost,
} from "../services/trade/hidden";
import { mutualCount } from "../services/trade/matches/mutual";
import { resolveTradePerson } from "../services/trade/person";
import { deletePost, savePost, setOpenToOffers, takeDownPost } from "../services/trade/post";
import { startSide } from "../services/trade/side";

/**
 * A feed page is public and runs several heavy reads, so each viewer gets a budget: by account
 * when signed in, else by IP, more generous since a shared address carries many visitors.
 */
async function limitFeed(userId: string | undefined, headers: Headers | undefined) {
  const limited = userId
    ? await userRateLimited("trade-feed", userId, 60, 60)
    : await ipRateLimited("trade-feed", headers ?? getRequestHeaders(), 120, 60);
  if (limited)
    refuse("TOO_MANY_REQUESTS", "user_rate_limit", "Too many requests, try again shortly");
}

/** The document names `cursor` as the JSON text `/api/v1` sends, not the object `/rpc` does. */
function jsonCursorParam(operation: OperationObject): OperationObject {
  return {
    ...operation,
    parameters: operation.parameters?.map((param) =>
      "name" in param && param.name === "cursor"
        ? {
            ...param,
            description: "The previous page's `nextCursor`, JSON-encoded",
            schema: { type: "string" },
            style: undefined,
            explode: undefined,
          }
        : param,
    ),
  };
}

// a sale list's save moves the market version, which every viewer's trade caches read
const limitPostWrites = (userId: string) => refuseOverUserLimit("trade-post", userId, 60, 3600);

export const tradeRouter = {
  /** Public: the feed as people, 12 a page, each with all of their posts. */
  people: optionalAuthed
    .route({
      method: "GET",
      path: "/trade/people",
      tags: ["Trade"],
      summary: "The Trade feed by person, 12 a page, each with their posts",
      description: "Match fields are filled only for a signed-in viewer.",
      spec: (operation) => jsonCursorParam(errorResponses(400, 429)(operation)),
    })
    .input(peopleInputSchema)
    .output(documented(peopleOutputSchema))
    .handler(async ({ input, context }) => {
      await limitFeed(context.session?.user.id, context.headers);
      return peopleFeed(context.session?.user.id ?? null, input);
    }),

  /** Public like `people`: one post side's objekts a page at a time, for its "+N" sheet. */
  sideItems: optionalAuthed
    .route({
      method: "GET",
      path: "/trade/lists/{listId}/items",
      tags: ["Trade"],
      summary: "One post side's objekts, copies stacked, a page at a time",
      spec: errorResponses(400, 404, 429),
    })
    .input(sideItemsInputSchema)
    .output(documented(sideItemsOutputSchema))
    .handler(async ({ input, context }) => {
      await limitFeed(context.session?.user.id, context.headers);
      return fetchSideItems(context.session?.user.id ?? null, input);
    }),

  /** A list page's Show my matches: which of the list's collections match the viewer's lists. */
  listMatches: authed
    .input(listMatchesInputSchema)
    .handler(async ({ input: { listId }, context }) => {
      await limitFeed(context.session.user.id, context.headers);
      return fetchListMatches(context.session.user.id, listId);
    }),

  /** Market's Show my matches: which collections the viewer's want lists open to buying hold. */
  marketMatches: authed.handler(async ({ context }) => {
    await limitFeed(context.session.user.id, context.headers);
    return fetchMarketMatches(context.session.user.id);
  }),

  /** A profile's Show my matches: which collections the viewer's want lists hold. */
  profileMatches: authed.handler(async ({ context }) => {
    await limitFeed(context.session.user.id, context.headers);
    return fetchProfileMatches(context.session.user.id);
  }),

  bump: authed.handler(async ({ context: { session } }) => bumpPerson(session.user.id)),

  myPosts: authed.handler(async ({ context: { session } }) => fetchMyPosts(session.user.id)),

  /** Drafts and new posts taken off Trade, for Your posts. */
  myDrafts: authed.handler(async ({ context: { session } }) => fetchMyDrafts(session.user.id)),

  /** Whether a trade block hides the viewer's posts, for the composer: `myPosts` carries it only on a post. */
  blocked: authed.handler(async ({ context: { session } }) => ({
    blocked: await isTradeBlocked(session.user.id),
  })),

  /** The composer's note on a have or sale side: which of its entries Trade leaves out. */
  unshownEntries: authed
    .input(unshownEntriesInputSchema)
    .handler(async ({ input: { slug }, context: { session } }) => {
      // its own budget: every list write in the composer refetches it, and it must not spend the feed's
      if (await userRateLimited("trade-unshown", session.user.id, 60, 60))
        refuse("TOO_MANY_REQUESTS", "user_rate_limit", "Too many requests, try again shortly");
      return fetchUnshownEntries(session.user.id, slug);
    }),

  /** Creates or edits a post: its lists, their link, the want list's Open to and Trade state, at once. */
  savePost: authed.input(savePostInputSchema).handler(async ({ input, context: { session } }) => {
    await limitPostWrites(session.user.id);
    return savePost(session.user.id, input);
  }),

  /** Makes the post-only list behind a composer side at its first edit; the list budget `list.create` uses. */
  startSide: authed
    .input(startSideInputSchema)
    .output(z.object({ slug: z.string() }))
    .handler(async ({ input, context: { session } }) => {
      await limitListWrites(session.user.id);
      return startSide(session.user.id, input);
    }),

  /** Deletes a post made without lists, or a draft, with its post-only lists. */
  deletePost: authed
    .input(deletePostInputSchema)
    .handler(async ({ input: { slug }, context: { session } }) => {
      await limitPostWrites(session.user.id);
      return deletePost(session.user.id, slug);
    }),

  /** One post's "Open to other offers": the decline nudge's save. */
  setOpenToOffers: authed
    .input(setOpenToOffersInputSchema)
    .handler(async ({ input, context: { session } }) => {
      await limitPostWrites(session.user.id);
      return setOpenToOffers(session.user.id, input.postId, input.openToOffers);
    }),

  takeDownPost: authed
    .input(takeDownPostInputSchema)
    .handler(async ({ input: { slug }, context: { session } }) => {
      await limitPostWrites(session.user.id);
      return takeDownPost(session.user.id, slug);
    }),

  collectionPostCounts: pub
    .route({
      method: "GET",
      path: "/trade/collections/{slug}/post-counts",
      tags: ["Trade"],
      summary: "How many Trade posts offer and want one collection",
      spec: errorResponses(400),
    })
    .input(collectionPostCountsInputSchema)
    .output(documented(collectionPostCountsOutputSchema))
    .handler(async ({ input: { slug } }) => collectionPostCounts(slug)),

  /**
   * Public: the account a Trade person page names, by handle or by an older link's user id, and
   * its canonical handle.
   */
  person: optionalAuthed
    .route({
      method: "GET",
      path: "/trade/person",
      tags: ["Trade"],
      summary:
        "The account behind a Trade handle or user id (pass exactly one), and its canonical handle",
      spec: errorResponses(400, 404, 429),
    })
    .input(tradePersonInputSchema)
    .output(documented(tradePersonOutputSchema))
    .handler(async ({ input, context }) => {
      await limitFeed(context.session?.user.id, context.headers);
      return resolveTradePerson(input);
    }),

  /** "Mutual N" on Browse, and the list header's count. */
  mutualCount: authed
    .input(mutualCountInputSchema)
    .handler(async ({ input: { list }, context: { session } }) =>
      mutualCount(session.user.id, list),
    ),

  /** The Trade tab badge: offers to answer plus trades in progress. */
  tabCounts: authed
    .output(tabCountsOutputSchema)
    .handler(async ({ context: { session } }) => tabCounts(session.user.id)),

  /**
   * Only a partner with a list For you or Browse can show is hidden; any other id gets the
   * same empty response, so the call never tells whether an account exists.
   */
  hidePartner: authed
    .input(tradePartnerInputSchema)
    .handler(async ({ input: { userId }, context: { session } }) => {
      if (userId === session.user.id) throw new ORPCError("BAD_REQUEST");
      await hidePartner(session.user.id, userId);
    }),

  unhidePartner: authed
    .input(tradePartnerInputSchema)
    .handler(async ({ input: { userId }, context: { session } }) => {
      await unhidePartner(session.user.id, userId);
    }),

  hiddenPartners: authed.handler(({ context: { session } }) =>
    fetchHiddenPartners(session.user.id),
  ),

  /**
   * Only another account's post on Trade is hidden; any other id gets the same empty response,
   * so the call never tells whether a post exists.
   */
  hidePost: authed
    .input(tradePostInputSchema)
    .handler(async ({ input: { postId }, context: { session } }) => {
      await hidePost(session.user.id, postId);
    }),

  unhidePost: authed
    .input(tradePostInputSchema)
    .handler(async ({ input: { postId }, context: { session } }) => {
      await unhidePost(session.user.id, postId);
    }),

  hiddenPosts: authed.handler(({ context: { session } }) => fetchHiddenPosts(session.user.id)),
};
