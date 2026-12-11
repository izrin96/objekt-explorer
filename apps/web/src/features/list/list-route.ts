import { noop, type QueryClient } from "@tanstack/react-query";

import { orpc } from "@/lib/orpc";

import { LIST_QUERY_KEY, listEntriesOptions, profileListEntries } from "./queries";
import { listRulesOptions } from "./rules/queries";

type ListRead = Promise<{ slug: string; listType: string }>;

type ListAddress =
  | { kind: "list"; slug: string }
  | { kind: "profile"; at: Promise<{ slug: string; address: string }> };

/**
 * Starts the reads a list page renders from inside its loader, so they download beside the list
 * instead of after the render. The browser only: on the server the entries would stream into the
 * HTML (11 MB for a 12k list), and a want list's rules would reach the browser before hydration
 * and draw a strip the server's HTML left out (#418). Never on a hover preload, which would
 * download them for a link only pointed at.
 */
export function startListReads(
  queryClient: QueryClient,
  {
    list,
    address,
    cause,
    comparing,
  }: {
    list: ListRead;
    address: ListAddress;
    cause: "preload" | "enter" | "stay";
    comparing: boolean;
  },
) {
  if (import.meta.env.SSR || cause === "preload") return;

  if (!comparing) {
    const artists = queryClient.query({
      ...orpc.config.getSelectedArtists.queryOptions(),
      staleTime: "static",
    });
    const cached = (at: { slug: string; address: string }) =>
      queryClient
        .getQueriesData<{ profileSlug: string | null; profileAddress: string | null }>({
          queryKey: LIST_QUERY_KEY,
        })
        .some(
          ([, read]) =>
            read?.profileSlug === at.slug &&
            read.profileAddress?.toLowerCase() === at.address.toLowerCase(),
        );
    const early =
      address.kind === "profile"
        ? Promise.all([artists, address.at])
            .then(([artist, at]) =>
              cached(at) ? null : profileListEntries(at.slug, at.address, artist),
            )
            .catch(() => null)
        : null;
    const entriesSlug = address.kind === "list" ? address.slug : list.then((read) => read.slug);
    void Promise.all([artists, entriesSlug])
      .then(([artist, entriesSlug]) => {
        const options = listEntriesOptions(entriesSlug, artist);
        let first = early;
        return queryClient.query({
          ...options,
          queryFn: async (context) => {
            const entries = await first;
            first = null;
            return entries ?? options.queryFn!(context);
          },
          staleTime: "static",
        });
      })
      .catch(noop);
  }

  void list
    .then((read) =>
      read.listType === "want" ? queryClient.query(listRulesOptions(read.slug)) : null,
    )
    .catch(noop);
}
