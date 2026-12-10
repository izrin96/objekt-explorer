import { isStaffRole } from "@repo/api/schemas/moderation";
import { Outlet, createFileRoute, notFound } from "@tanstack/react-router";

import { StaffTabs } from "@/features/moderation/staff-tabs-strip";
import { currentUserOptions } from "@/features/user/queries";

export const Route = createFileRoute("/(container)/mod")({
  beforeLoad: async ({ context: { queryClient } }) => {
    const user = await queryClient.query({ ...currentUserOptions, staleTime: "static" });
    if (!user || !isStaffRole(user.user.role)) throw notFound();
    return { viewerRole: user.user.role ?? null };
  },
  component: StaffLayout,
});

function StaffLayout() {
  const { viewerRole } = Route.useRouteContext();
  return (
    <>
      <StaffTabs role={viewerRole} />
      <Outlet />
    </>
  );
}
