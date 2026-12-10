import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { linkedPreviewsOptions } from "./queries";

export function useLinkedPreviews(addresses: string[]) {
  const { data, isPending } = useQuery({
    ...linkedPreviewsOptions(addresses),
    placeholderData: keepPreviousData,
  });
  return (address: string) => (isPending ? undefined : (data?.get(address.toLowerCase()) ?? null));
}
