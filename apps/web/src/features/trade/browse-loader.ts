import type { Outputs } from "@repo/api";
import { type InfiniteData, type QueryClient, noop } from "@tanstack/react-query";

import { currentUserOptions } from "@/features/user/queries";
import { awaitOnServer } from "@/lib/await-on-server";
import { orpc } from "@/lib/orpc";
import { isClientError } from "@/lib/orpc-error";

import { type FeedSearch, oldPersonLink, type Surface, toBrowseInput } from "./browse-search";
import { tradeListsOf } from "./compare-rule";
import { myDraftsOptions, myPostsOptions, peopleOptions, tradePersonOptions } from "./queries";

export async function loadBrowse({
  queryClient,
  search,
  cause,
  surface,
}: {
  queryClient: QueryClient;
  search: FeedSearch;
  cause: string;
  surface: Surface;
}) {
  const [artists, selected, user] = await Promise.all([
    queryClient.query({ ...orpc.config.getArtists.queryOptions(), staleTime: "static" }),
    queryClient.query({ ...orpc.config.getSelectedArtists.queryOptions(), staleTime: "static" }),
    queryClient.query({ ...currentUserOptions, staleTime: "static" }),
  ]);
  const options = peopleOptions(
    toBrowseInput(search, artists, selected, surface, tradeListsOf(user?.lists ?? [])),
  );
  if (cause === "stay") {
    void queryClient.infiniteQuery(options).catch(noop);
    return;
  }
  const feed = queryClient.infiniteQuery({ ...options, staleTime: "static" }).catch(noop);
  // the server sends this page with placeholder rows, and the feed after it in the same response
  if (surface === "forYou") return;
  const mine = user
    ? queryClient.query({ ...myPostsOptions(), staleTime: "static" }).catch(noop)
    : undefined;
  const drafts = user
    ? queryClient.query({ ...myDraftsOptions(), staleTime: "static" }).catch(noop)
    : undefined;
  await awaitOnServer(Promise.all([feed, mine, drafts]));
}

export const personSearch = (userId: string): FeedSearch => ({ person: userId });

export async function loadPersonRow(args: { queryClient: QueryClient; userId: string }) {
  const { options, own } = await personRowOptions(args);
  const [feed] = await Promise.all([
    args.queryClient.infiniteQuery({ ...options, staleTime: "static" }).catch(() => undefined),
    loadOwnPosts(args.queryClient, own),
  ]);
  return feed && rowOf(feed, args.userId);
}

export async function readPersonRow(args: { queryClient: QueryClient; userId: string }) {
  const { options } = await personRowOptions(args);
  const feed = await args.queryClient.infiniteQuery({ ...options, staleTime: "static" });
  return rowOf(feed, args.userId);
}

async function loadOwnPosts(queryClient: QueryClient, own: boolean) {
  if (own) await queryClient.query({ ...myPostsOptions(), staleTime: "static" }).catch(noop);
}

async function personRowOptions({
  queryClient,
  userId,
}: {
  queryClient: QueryClient;
  userId: string;
}) {
  const [artists, selected, user] = await Promise.all([
    queryClient.query({ ...orpc.config.getArtists.queryOptions(), staleTime: "static" }),
    queryClient.query({ ...orpc.config.getSelectedArtists.queryOptions(), staleTime: "static" }),
    queryClient.query({ ...currentUserOptions, staleTime: "static" }),
  ]);
  const options = peopleOptions(
    toBrowseInput(
      personSearch(userId),
      artists,
      selected,
      "browse",
      tradeListsOf(user?.lists ?? []),
    ),
  );
  return { options, own: user?.user.id === userId };
}

function rowOf(feed: InfiniteData<Outputs["trade"]["people"]>, userId: string) {
  const page = feed.pages[0];
  const row = page?.people.find((person) => person.userId === userId) ?? null;
  return { row, collections: page?.collections ?? {} };
}

export async function oldPersonTarget<T extends { person?: string; partner?: string }>(
  queryClient: QueryClient,
  search: T,
) {
  const link = oldPersonLink(search);
  if (!link) return null;
  const person = await queryClient
    .query(tradePersonOptions({ userId: link.id }))
    .catch((error: unknown) => {
      if (isClientError(error)) return null;
      throw error;
    });
  return person?.handle ? { handle: person.handle } : { rest: link.rest };
}
