import type { QueryClient } from "@tanstack/react-query";

import { LIST_QUERY_KEY } from "@/features/list/queries";
import { PROFILE_PAGE_KEY } from "@/features/profile/queries";
import { currentUserOptions } from "@/features/user/queries";
import { orpc } from "@/lib/orpc";

export function profileOptions(address: string, enabled: boolean) {
  return orpc.profile.find.queryOptions({ input: address, staleTime: 0, enabled });
}

export const PROFILE_QUERY_KEY = orpc.profile.key();

export const linkedPreviewsOptions = (addresses: string[]) =>
  orpc.cosmoLink.linkedPreviews.queryOptions({
    input: { addresses },
    staleTime: 30_000,
    select: (data) => new Map(data.map((preview) => [preview.address.toLowerCase(), preview])),
  });

export function invalidateLinkChange(queryClient: QueryClient) {
  // the list routes read any copy they hold, stale or not, and its address may have changed
  queryClient.removeQueries({
    queryKey: LIST_QUERY_KEY,
    type: "inactive",
    // removing a read still on its way fails the page that waits for it
    predicate: (query) => query.state.data !== undefined,
  });
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: currentUserOptions.queryKey }),
    queryClient.invalidateQueries({ queryKey: PROFILE_PAGE_KEY }),
  ]);
}
