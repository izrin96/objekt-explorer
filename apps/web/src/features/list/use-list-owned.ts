import { useUserLists } from "@/features/user/hooks";

import { useListTarget } from "./use-list-target";

export function useIsListOwner(slug: string): boolean {
  return useUserLists().some((owned) => owned.slug === slug);
}

export function useListOwned(): boolean {
  return useIsListOwner(useListTarget().slug);
}
