import { serverEnv } from "@repo/api/env";
import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

import type { ErrorTrackingConfig } from "@/lib/error-tracking";

const getErrorTrackingConfig = createServerFn({ method: "GET" }).handler(
  (): ErrorTrackingConfig | null =>
    serverEnv.SENTRY_DSN
      ? {
          dsn: serverEnv.SENTRY_DSN,
          environment: serverEnv.SENTRY_ENVIRONMENT ?? null,
          release: serverEnv.SENTRY_RELEASE ?? null,
        }
      : null,
);

export const errorTrackingOptions = queryOptions({
  queryKey: ["error-tracking"],
  queryFn: () => getErrorTrackingConfig(),
  staleTime: "static",
  gcTime: Infinity,
});
