import type { PublicList } from "@repo/api/schemas/list";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import type { SideNear } from "@/features/trade/near";
import { listMatchesOptions } from "@/features/trade/queries";

const NO_COLLECTIONS: Readonly<Record<string, ValidObjekt>> = Object.freeze({});

export function useListMatches(list: PublicList, on: boolean) {
  const { data, isPending, error } = useQuery(listMatchesOptions(list.id, on));
  const slugs = useMemo(() => (on && data ? new Set(data.slugs) : null), [on, data]);
  const skip = useMemo(() => new Set(on ? data?.skip : undefined), [on, data]);
  const near = useMemo(
    () =>
      on && data?.near
        ? {
            slugs: new Set(data.near.slugs),
            skip: new Set(data.near.skip),
            listIdsOf: data.near.listIdsOf,
            side: {
              verb: data.near.verb,
              count: data.near.slugs.length,
              listIds: data.near.listIds,
            } satisfies SideNear,
          }
        : null,
    [on, data],
  );
  const shown = on ? data : undefined;
  return {
    slugs,
    skip,
    count: shown?.count ?? null,
    rules: shown?.rules ?? null,
    collections: shown?.collections ?? NO_COLLECTIONS,
    near,
    listIds: shown?.listIds ?? [],
    pending: on && isPending,
    error: on ? error : null,
  };
}
