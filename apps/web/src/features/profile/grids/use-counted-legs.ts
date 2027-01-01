import type { OwnedByFilters } from "@repo/api/schemas/objekts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { orpc } from "@/lib/orpc";

import { ownedCopiesOptions } from "../queries";
import { type GridLegs, legWent, mergeLegs } from "./shape-grids";

type Counted = { legs: GridLegs; copiesAt: number };

/**
 * The legs to count the copies with. A leg that went takes its copy with it, so what it gave stays
 * counted until the copies are read again; `failed` means that read didn't come in.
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
    // a read already under way may have started before the leg went. Then every cached read of
    // this address is stale, so leaving or changing artist reads again; cancelling comes first,
    // as it puts back the state from before that read
    void queryClient.cancelQueries(shared).then(() =>
      queryClient.invalidateQueries({
        queryKey: orpc.objekts.ownedCopies.key({ type: "infinite", input: { address } }),
        refetchType: "none",
      }),
    );
    // read beside the shared query: failing there would take down the whole profile
    queryClient
      .infiniteQuery({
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

  const counting = useMemo(
    () => (waiting && legs ? mergeLegs(waiting.legs, legs) : legs),
    [waiting, legs],
  );
  return { legs: counting, failed, retry: () => setFailedFor(undefined) };
}
