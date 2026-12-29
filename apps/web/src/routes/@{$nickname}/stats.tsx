import { createFileRoute, redirect } from "@tanstack/react-router";

import { filterSearchSchema } from "@/features/filters/search-schema";

export const Route = createFileRoute("/@{$nickname}/stats")({
  validateSearch: filterSearchSchema,
  beforeLoad: ({ params, search }) => {
    throw redirect({ to: "/@{$nickname}/progress", params, search, replace: true });
  },
});
