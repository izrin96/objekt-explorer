import { type QueryClient, type QueryKey, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

const STREAM_WAIT_MS = 15_000;

export async function readAgainIfUnsettled(queryClient: QueryClient, queryKey: QueryKey) {
  const state = queryClient.getQueryState(queryKey);
  // a read that failed and is pending again is the page's own
  if (state?.status !== "pending" || state.errorUpdateCount > 0) return;
  await queryClient.cancelQueries({ queryKey, exact: true });
  await queryClient.refetchQueries({ queryKey, exact: true, type: "active" });
}

export function useCutFeed(queryKey: QueryKey, streamed: boolean) {
  const queryClient = useQueryClient();
  const [streamedKey] = useState(streamed ? queryKey : undefined);
  useEffect(() => {
    if (!streamedKey) return;
    // a streamed read never settles once the connection drops, and the browser fires no event for
    // that. Not cleared on unmount: the viewer can leave and come back to the same dead read
    setTimeout(() => void readAgainIfUnsettled(queryClient, streamedKey), STREAM_WAIT_MS);
  }, [queryClient, streamedKey]);
}
