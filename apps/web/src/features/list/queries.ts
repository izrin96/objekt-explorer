import type { Outputs } from "@repo/api";
import type { ValidArtist } from "@repo/cosmo/types/common";
import { type QueryClient, queryOptions } from "@tanstack/react-query";
import type * as z from "zod";

import { type CompareSearch, isComparing } from "@/features/compare/search-schema";
import { mapObjektWithTag } from "@/features/objekt/objekt-utils";
import type { listBySlugInputSchema } from "@/lib/functions/list";
import { getListBySlug } from "@/lib/functions/list";
import { orpc } from "@/lib/orpc";
import { preloadedGet } from "@/lib/preloaded-get";

import { listEntriesUrl } from "./list-entries-url";
import { listRulesOptions } from "./rules/queries";

export const LIST_QUERY_KEY = ["list"] as const;

export const listBySlugQuery = (data: z.infer<typeof listBySlugInputSchema>) =>
  queryOptions({
    queryKey: [...LIST_QUERY_KEY, data],
    queryFn: () => getListBySlug({ data }),
    staleTime: 30_000,
  });

type ListEntries = Outputs["list"]["listEntries"];

export const profileListEntries = (profileSlug: string, address: string, artist: ValidArtist[]) =>
  preloadedGet<ListEntries>(listEntriesUrl(profileSlug, artist, address)).catch(() => null);

export const listEntriesOptions = (slug: string, artist: ValidArtist[]) =>
  orpc.list.listEntries.queryOptions({
    input: { slug, artist },
    queryFn: ({ signal }) => preloadedGet<ListEntries>(listEntriesUrl(slug, artist), signal),
    select: (data) => data.map(mapObjektWithTag),
    staleTime: 0,
  });

/**
 * The list routes' `<link rel="preload">` for the entries `ListView` asks for, so they download
 * beside the scripts instead of after hydration. Only the first document carries it (a link added
 * on a client navigation is fetched again beside the query), and not in Compare, which reads no
 * entries.
 */
export function listEntriesPreload(queryClient: QueryClient, slug: string, search: CompareSearch) {
  if (!import.meta.env.SSR || isComparing(search)) return [];
  const artist = queryClient.getQueryData(orpc.config.getSelectedArtists.queryKey());
  if (!artist) return [];
  return [
    {
      rel: "preload",
      as: "fetch",
      href: listEntriesUrl(slug, artist),
      crossOrigin: "anonymous" as const,
    },
  ];
}

export function refetchStaleList(queryClient: QueryClient, slug: string) {
  for (const queryKey of [
    orpc.list.listEntries.key({ input: { slug } }),
    listRulesOptions(slug).queryKey,
  ])
    void queryClient.refetchQueries(
      { queryKey, type: "active", stale: true },
      { cancelRefetch: false },
    );
}

export const listFindOptions = (slug: string, enabled: boolean) =>
  orpc.list.find.queryOptions({ input: { slug }, staleTime: 0, enabled });

export const profileListsOptions = (address: string) =>
  orpc.list.profileLists.queryOptions({ input: { address } });

const previewOptions = {
  staleTime: 30_000,
  select: (data: Outputs["list"]["listPreviews"]) =>
    new Map(data.map((preview) => [preview.slug, preview])),
};

export const listPreviewsOptions = (slugs: string[]) =>
  orpc.list.listPreviews.queryOptions({ input: { slugs }, ...previewOptions });

export const profilePreviewsOptions = (address: string) =>
  orpc.list.profilePreviews.queryOptions({ input: { address }, ...previewOptions });
