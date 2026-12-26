import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";

import { compareSearchSchema, isComparing } from "@/features/compare/search-schema";
import { filterSearchSchema } from "@/features/filters/search-schema";
import { listDetailHead } from "@/features/list/list-head";
import { ListHeader, ListPageSkeleton } from "@/features/list/list-header";
import { ListNotFound } from "@/features/list/list-not-found";
import { ListProvider } from "@/features/list/list-provider";
import { startListReads } from "@/features/list/list-route";
import { ListView } from "@/features/list/list-view";
import { listBySlugQuery } from "@/features/list/queries";
import { ProfileProvider } from "@/features/profile/profile-provider";
import { profileQuery } from "@/features/profile/queries";

export const Route = createFileRoute("/(container)/@{$nickname}_/list/$slug")({
  validateSearch: filterSearchSchema.extend(compareSearchSchema.shape),
  loaderDeps: ({ search }) => ({ comparing: isComparing(search) }),
  loader: async ({ params, deps, cause, context: { queryClient } }) => {
    const scoped = queryClient
      .query({ ...profileQuery({ nickname: params.nickname }), staleTime: "static" })
      .then((profile) => ({ slug: params.slug, address: profile.address }));
    const read = scoped.then((at) =>
      queryClient.query({ ...listBySlugQuery(at), staleTime: "static" }),
    );
    startListReads(queryClient, {
      list: read,
      address: { kind: "profile", at: scoped },
      cause,
      comparing: deps.comparing,
    });
    const list = await read;
    // its owner no longer holds this profile, so the list is not the profile's
    if (!list.profileSlug) {
      // an older copy under the plain address would redirect back here
      queryClient.setQueryData(listBySlugQuery({ slug: list.slug }).queryKey, list);
      // kept here, it would replace a newer plain copy once the profile is linked again
      const { queryKey } = listBySlugQuery(await scoped);
      queryClient.removeQueries({ queryKey, exact: true, type: "inactive" });
      throw redirect({ to: "/list/$slug", params: { slug: list.slug }, search: true });
    }
    return { list };
  },
  head: listDetailHead,
  component: ProfileListDetailPage,
  notFoundComponent: ListNotFound,
  pendingComponent: ListPageSkeleton,
});

function ProfileListDetailPage() {
  const { nickname, slug } = Route.useParams();
  const { data: profile } = useSuspenseQuery(profileQuery({ nickname }));
  const { data: list } = useSuspenseQuery(listBySlugQuery({ slug, address: profile.address }));

  return (
    <ProfileProvider profile={profile}>
      <ListProvider list={list}>
        <ListHeader />
        <ListView key={list.slug} />
      </ListProvider>
    </ProfileProvider>
  );
}
