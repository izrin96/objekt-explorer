import { serverEnv } from "@repo/api/env";
import { createIsomorphicFn } from "@tanstack/react-start";

/** The site's public origin wherever it runs. */
export const siteOrigin = createIsomorphicFn()
  .server(() => new URL(serverEnv.SITE_URL).origin)
  .client(() => window.location.origin);
