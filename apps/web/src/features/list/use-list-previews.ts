import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { listPreviewsOptions, profilePreviewsOptions } from "./queries";

export function useListPreviews(slugs: string[]) {
  const { data, isPending } = useQuery({
    ...listPreviewsOptions(slugs),
    placeholderData: keepPreviousData,
  });
  return (slug: string) => (isPending ? undefined : (data?.get(slug) ?? null));
}

export function useProfilePreviews(address: string) {
  const { data, isPending } = useQuery(profilePreviewsOptions(address));
  return (slug: string) => (isPending ? undefined : (data?.get(slug) ?? null));
}
