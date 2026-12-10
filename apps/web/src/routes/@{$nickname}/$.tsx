import { createFileRoute, notFound } from "@tanstack/react-router";

import { NotFoundComponent } from "@/components/router/not-found";
import { loadProfile } from "@/features/profile/tab-route";

export const Route = createFileRoute("/@{$nickname}/$")({
  loader: async (match) => {
    await loadProfile(match);
    throw notFound();
  },
  notFoundComponent: NotFoundComponent,
});
