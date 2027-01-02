import { QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";

import { ErrorComponent } from "./components/router/error-boundary";
import { NotFoundComponent } from "./components/router/not-found";
import { PendingComponent } from "./components/router/pending";
import { parseSearch, stringifySearch } from "./features/filters/search-params";
import { currentUserOptions } from "./features/user/queries";
import { isClientError, isUnauthorized, retryUnlessClientError } from "./lib/orpc-error";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  const queryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (!isUnauthorized(error)) return;
        const { queryKey } = currentUserOptions;
        if (!queryClient.getQueryData(queryKey) || queryClient.isFetching({ queryKey }) > 0) return;
        void queryClient.invalidateQueries({ queryKey }).then(() => router.invalidate());
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        retry: retryUnlessClientError,
      },
      // a read the server streams: a refusal keeps its reason, and a failed one is not tried
      // again, since the retries would all get the same failed promise
      dehydrate: { shouldRedactErrors: (error) => !isClientError(error) },
      hydrate: { queries: { retry: false } },
    },
  });

  const router = createRouter({
    routeTree,
    context: {
      queryClient,
    },
    defaultPreload: "intent",
    parseSearch,
    stringifySearch,
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultStaleTime: 0,
    defaultErrorComponent: ErrorComponent,
    defaultPendingComponent: PendingComponent,
    defaultNotFoundComponent: NotFoundComponent,
  });

  setupRouterSsrQueryIntegration({
    router,
    queryClient,
  });

  return router;
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
  interface StaticDataRouteOption {
    tradeChrome?: boolean;
    previewSizeMayBeUnknown?: boolean;
  }
  interface HistoryState {
    fromMessage?: boolean;
    fromProfile?: string;
    offerBack?: boolean;
    composerBack?: boolean;
  }
}
