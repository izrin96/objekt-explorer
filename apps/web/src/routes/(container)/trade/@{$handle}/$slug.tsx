import { createFileRoute, redirect } from "@tanstack/react-router";

import { loadPersonRow } from "@/features/trade/browse-loader";
import { slugTarget } from "@/features/trade/person-page";
import { pagePreview, personPageHead } from "@/features/trade/person-page-head";
import {
  PersonPagePending,
  PersonPageRefused,
  PersonPageView,
} from "@/features/trade/person-page-view";
import { sharePreview } from "@/features/trade/share-preview";

export const Route = createFileRoute("/(container)/trade/@{$handle}/$slug")({
  loader: async ({ context: { queryClient, person }, params }) => {
    if (!person) return { preview: null };
    const loaded = await loadPersonRow({ queryClient, userId: person.userId });
    const row = loaded?.row;
    const target = row ? slugTarget(row.posts, params.slug) : undefined;
    if (target?.kind === "anchor") {
      throw redirect({
        to: "/trade/@{$handle}/$slug",
        params: { handle: person.handle, slug: target.slug },
        replace: true,
      });
    }
    const { handle } = person;
    const { slug } = params;
    return {
      preview:
        row && target?.kind === "post"
          ? pagePreview(
              sharePreview({ handle, posts: row.posts }, target.post),
              `/trade/@${encodeURIComponent(handle)}/${encodeURIComponent(slug)}`,
              { kind: "post", handle, slug },
            )
          : null,
    };
  },
  head: ({ loaderData }) => personPageHead(loaderData),
  component: PostPage,
  pendingComponent: PersonPagePending,
});

function PostPage() {
  const { person, refusal } = Route.useRouteContext();
  const { slug } = Route.useParams();
  if (!person) return <PersonPageRefused refusal={refusal} />;
  return <PersonPageView userId={person.userId} handle={person.handle} slug={slug} />;
}
