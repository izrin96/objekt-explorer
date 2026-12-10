import { useMemo } from "react";

import { useUserLists } from "@/features/user/hooks";

import { toPlanList } from "./plan-list";

export function usePlanLists() {
  const lists = useUserLists();
  return useMemo(() => lists.map(toPlanList), [lists]);
}
