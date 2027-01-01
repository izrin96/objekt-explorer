import type { OwnedByFilters } from "@repo/api/schemas/objekts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { ownedCopiesOptions } from "../queries";
import { type GridLegs, legWent } from "./shape-grids";

type Counted = { legs: GridLegs; copiesAt: number };

/**
 * The legs to count the copies with. A leg that went takes its copy with it, so the old legs stay
 * until the copies are read again; `failed` means that read didn't come in.
 */
export function useCountedLegs(
  address: string,
  artist: OwnedByFilters["artist"],
  legs: GridLegs | undefined,
  /** when the copies last changed, 0 until they are all in */
  copiesAt: number,
) {
  const queryClient = useQueryClient();
  const [counted, setCounted] = useState<Counted>();
  const [failedFor, setFailedFor] = useState<GridLegs>();

  const waiting =
    legs && counted?.copiesAt === copiesAt && legWent(counted.legs, legs) ? counted : undefined;
  if (!waiting && legs && copiesAt && (counted?.legs !== legs || counted.copiesAt !== copiesAt)) {
    setCounted({ legs, copiesAt });
  }
  const failed = waiting !== undefined && failedFor === legs;
  const reading = waiting !== undefined && !failed;

  useEffect(() => {
    if (!reading) return;
    let stale = false;
    const options = ownedCopiesOptions(address, { artist });
    const shared = { queryKey: options.queryKey, exact: true };
    // a read already under way may have started before the leg went
    void queryClient.cancelQueries(shared);
    // read beside the shared query: failing there would take down the whole profile
    queryClient
      .fetchInfiniteQuery({
        ...options,
        // its own key, so the read is neither shared nor deduplicated
        queryKey: [...options.queryKey, Date.now()] as unknown as typeof options.queryKey,
        pages: Number.MAX_SAFE_INTEGER,
        staleTime: 0,
        gcTime: 0,
      })
      .then(
        (data) => {
          if (!stale) queryClient.setQueryData(options.queryKey, data);
        },
        () => {
          if (!stale) setFailedFor(legs);
        },
      );
    return () => {
      stale = true;
    };
  }, [reading, legs, address, artist, queryClient]);

  return { legs: waiting?.legs ?? legs, failed, retry: () => setFailedFor(undefined) };
}
