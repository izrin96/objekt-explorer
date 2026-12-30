import type { QueryClient } from "@tanstack/react-query";

import { dropUnshownCopies } from "@/features/list/list-copies";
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
  dropUnshownCopies(queryClient, LIST_QUERY_KEY);
  queryClient.removeQueries({ queryKey: orpc.compare.linkedHeldSlugs.key() });
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: currentUserOptions.queryKey }),
    queryClient.invalidateQueries({ queryKey: PROFILE_PAGE_KEY }),
  ]);
}
