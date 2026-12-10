import { createFileRoute, notFound } from "@tanstack/react-router";

import { canOpenTab } from "@/features/moderation/staff-tabs";

export const Route = createFileRoute("/(container)/mod/trades")({
  beforeLoad: ({ context: { viewerRole } }) => {
    if (!canOpenTab("trades", viewerRole)) throw notFound();
  },
});
