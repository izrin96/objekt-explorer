import { createFileRoute } from "@tanstack/react-router";

import { API_RULES } from "@/lib/server/api-rules";
import { siteOrigin } from "@/lib/site-origin";
import { SITE_NAME } from "@/lib/utils";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(
          `# ${SITE_NAME}

> A fan-made site for exploring Cosmo objekts: collections, holders, transfers, market prices, lists and trades. Its public API is read-only and needs no key.

## API rules

${API_RULES}

## Docs

- [OpenAPI document](${siteOrigin()}/api/v1/spec.json): every operation, its parameters and its answers
- [API reference](${siteOrigin()}/api/v1/): the same document as a page
`,
          { headers: { "Content-Type": "text/plain; charset=utf-8" } },
        ),
    },
  },
});
