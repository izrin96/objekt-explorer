import { noop, useSuspenseQuery } from "@tanstack/react-query";
import { Outlet, createFileRoute, useParams } from "@tanstack/react-router";

import { PageMain } from "@/components/layout/page-main";
import { ProfileHeader } from "@/features/profile/profile-header";
import { ProfileNotFound } from "@/features/profile/profile-not-found";
import { ProfilePending } from "@/features/profile/profile-pending";
import { ProfileProvider } from "@/features/profile/profile-provider";
import { ProfileStats } from "@/features/profile/profile-stats";
import { ProfileTabs } from "@/features/profile/profile-tabs";
import { locksOptions, pinsOptions, profileQuery } from "@/features/profile/queries";
import { useProfileSummary } from "@/features/profile/use-profile-objekts";
import { formatCount } from "@/lib/number";

export const Route = createFileRoute("/@{$nickname}")({
  loader: async ({ params, cause, context: { queryClient } }) => {
    const profile = await queryClient.query({
      ...profileQuery({ nickname: params.nickname }),
      staleTime: "static",
    });
    // the pins and locks mark the owned grid, so a client navigation starts them beside the
    // profile. Never on the server: streamed in before hydration, they would render counts the
    // server's HTML drew as "—". A hover preload leaves them to the click
    if (!import.meta.env.SSR && cause !== "preload") {
      void queryClient.query(pinsOptions(profile.address)).catch(noop);
      void queryClient.query(locksOptions(profile.address)).catch(noop);
    }
    return profile;
  },
  notFoundComponent: ProfileNotFound,
  component: ProfileLayout,
  pendingComponent: ProfilePending,
});

function ProfileLayout() {
  // undefined for a render after leaving the profile drops this match, before the layout unmounts
  const nickname = useParams({
    from: Route.id,
    shouldThrow: false,
    select: (params) => params.nickname,
  });
  if (nickname === undefined) return null;
  return <ProfileBody nickname={nickname} />;
}

function ProfileBody({ nickname }: { nickname: string }) {
  const { data: profile } = useSuspenseQuery(profileQuery({ nickname }));

  return (
    <PageMain className="isolate">
      <ProfileProvider profile={profile}>
        <ProfileHeader key={profile.address} profile={profile} />
        <ProfileSummary />
        <ProfileTabs nickname={nickname} />
        <div className="flex min-h-svh flex-col gap-4.5">
          <Outlet />
        </div>
      </ProfileProvider>
    </PageMain>
  );
}

function ProfileSummary() {
  const summary = useProfileSummary();
  const count = (value: number) =>
    summary.isPending ? "—" : `${formatCount(value)}${summary.partial ? "+" : ""}`;
  const marks = (value: number | undefined) => (value === undefined ? "—" : formatCount(value));

  return (
    <ProfileStats
      counts={{
        owned: count(summary.owned),
        collections: count(summary.collections),
        pins: marks(summary.pins),
        locks: marks(summary.locks),
      }}
    />
  );
}
