import type { OwnedByFilters } from "@repo/api/schemas/objekts";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";

import { orpc } from "@/lib/orpc";

import { ownedCopiesOptions } from "../queries";
import { type GridLegs, legWent, mergeLegs } from "./shape-grids";

type Counted = { legs: GridLegs; copiesAt: number };

/** Marks the profile's copies as stale and reads them afresh; the caller stores what comes in. */
export function readCopiesAgain(
  queryClient: QueryClient,
  address: string,
  artist: OwnedByFilters["artist"],
) {
  const options = ownedCopiesOptions(address, { artist });
  const shared = { queryKey: options.queryKey, exact: true };
  // a read already under way may have started before a copy went. Then every cached read of
  // this address is stale, so leaving or changing artist reads again; cancelling comes first,
  // as it puts back the state from before that read
  void queryClient.cancelQueries(shared).then(() =>
    queryClient.invalidateQueries({
      queryKey: orpc.objekts.ownedCopies.key({ type: "infinite", input: { address } }),
      refetchType: "none",
    }),
  );
  // read beside the shared query: failing there would take down the whole profile
  return queryClient.infiniteQuery({
    ...options,
    // new each time: a read already running may have started before that copy went
    queryKey: [...options.queryKey, Date.now()] as unknown as typeof options.queryKey,
    pages: Number.MAX_SAFE_INTEGER,
    staleTime: 0,
    gcTime: 0,
  });
}

/**
 * The legs to count the copies with. A leg that went takes its copy with it, so what it gave stays
 * counted until the copies are read again; `failed` means that read didn't come in.
 */
export function useCountedLegs(
  address: string,
  artist: OwnedByFilters["artist"],
  legs: GridLegs | undefined,
  copiesAt: number | undefined,
) {
  const queryClient = useQueryClient();
  const [counted, setCounted] = useState<Counted>();
  const [failedFor, setFailedFor] = useState<GridLegs>();

  const waiting =
    legs && counted && counted.copiesAt === copiesAt && legWent(counted.legs, legs)
      ? counted
      : undefined;
  if (!waiting && legs && copiesAt && (counted?.legs !== legs || counted.copiesAt !== copiesAt)) {
    setCounted({ legs, copiesAt });
  }
  const failed = waiting !== undefined && failedFor === legs;
  const reading = waiting !== undefined && !failed;

  useEffect(() => {
    if (!reading) return;
    let stale = false;
    readCopiesAgain(queryClient, address, artist).then(
      (data) => {
        if (!stale) {
          queryClient.setQueryData(ownedCopiesOptions(address, { artist }).queryKey, data);
        }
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
