import { createFileRoute, redirect } from "@tanstack/react-router";

import { pageHead } from "@/features/og/page-head";
import { loadBrowse, oldPersonTarget } from "@/features/trade/browse-loader";
import { browseRedirect, browseSearchSchema } from "@/features/trade/browse-search";
import { BrowseView } from "@/features/trade/browse-view";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/(container)/trade/")({
  validateSearch: browseSearchSchema,
  loaderDeps: ({ search }) => search,
  beforeLoad: async ({ search, context: { queryClient } }) => {
    const old = await oldPersonTarget(queryClient, search);
    if (old?.handle) {
      throw redirect({ to: "/trade/@{$handle}", params: { handle: old.handle }, replace: true });
    }
    if (old) throw redirect({ to: "/trade", search: old.rest, replace: true });
    const target = browseRedirect(search);
    if (target) throw redirect({ ...target, replace: true });
  },
  loader: ({ context: { queryClient }, deps, cause }) =>
    loadBrowse({ queryClient, search: deps, cause, surface: "browse" }),
  head: () => pageHead("trade", m.page_titles_trade()),
  component: BrowsePage,
});

function BrowsePage() {
  const search = Route.useSearch();
  return <BrowseView surface="browse" search={search} />;
}
