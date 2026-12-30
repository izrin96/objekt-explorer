import { createFileRoute } from "@tanstack/react-router";

import { ProgressView } from "@/features/profile/progress/progress-view";
import { progressSearchSchema } from "@/features/profile/progress/search-schema";
import { loadProfile, profileTabHead } from "@/features/profile/tab-route";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/@{$nickname}/progress")({
  validateSearch: progressSearchSchema,
  loader: loadProfile,
  head: profileTabHead(m.page_titles_profile_progress, "progress"),
  component: ProgressView,
});
