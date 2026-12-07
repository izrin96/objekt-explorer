import { createFileRoute, redirect } from "@tanstack/react-router";

// offer rules moved onto each post, so an old link to this section opens the first one
export const Route = createFileRoute("/(container)/account/trade")({
  beforeLoad: () => {
    throw redirect({ to: "/account/general", replace: true });
  },
});
