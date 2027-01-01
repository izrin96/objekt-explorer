import { createFileRoute } from "@tanstack/react-router";

import { GridsView } from "@/features/profile/grids/grids-view";
import { gridsSearchSchema } from "@/features/profile/grids/search-schema";
import { loadProfile, profileTabHead } from "@/features/profile/tab-route";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/@{$nickname}/grids")({
  validateSearch: gridsSearchSchema,
  loader: loadProfile,
  head: profileTabHead(m.page_titles_profile_grids, "grids"),
  component: GridsView,
});
