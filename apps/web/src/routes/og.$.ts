import { createFileRoute } from "@tanstack/react-router";

import { ogImageResponse } from "@/lib/server/og/response";

export const Route = createFileRoute("/og/$")({
  server: {
    handlers: {
      // the undecoded path, so a name with a slash or a dot reads back as it was written
      GET: ({ request }) => ogImageResponse(new URL(request.url).pathname),
    },
  },
});
