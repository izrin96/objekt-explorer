import { createFileRoute } from "@tanstack/react-router";

import { loadPersonRow } from "@/features/trade/browse-loader";
import { pagePreview, personPageHead } from "@/features/trade/person-page-head";
import {
  PersonPagePending,
  PersonPageRefused,
  PersonPageView,
} from "@/features/trade/person-page-view";
import { sharePreview } from "@/features/trade/share-preview";

export const Route = createFileRoute("/(container)/trade/@{$handle}/")({
  loader: async ({ context: { queryClient, person } }) => {
    if (!person) return { preview: null };
    const loaded = await loadPersonRow({ queryClient, userId: person.userId });
    const { handle } = person;
    return {
      preview: loaded?.row
        ? pagePreview(
            sharePreview({ handle, posts: loaded.row.posts }),
            `/trade/@${encodeURIComponent(handle)}`,
            { kind: "person", handle },
          )
        : null,
    };
  },
  head: ({ loaderData }) => personPageHead(loaderData),
  component: PersonPage,
  pendingComponent: PersonPagePending,
});

function PersonPage() {
  const { person, refusal } = Route.useRouteContext();
  if (!person) return <PersonPageRefused refusal={refusal} />;
  return <PersonPageView userId={person.userId} handle={person.handle} />;
}
