import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/(container)/account/trade")({
  beforeLoad: () => {
    throw redirect({ to: "/account/general", replace: true });
  },
});
