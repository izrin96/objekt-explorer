import { type QueryClient, type QueryKey, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

const STREAM_WAIT_MS = 15_000;

export async function readAgainIfUnsettled(queryClient: QueryClient, queryKey: QueryKey) {
  if (queryClient.getQueryState(queryKey)?.status !== "pending") return;
  await queryClient.cancelQueries({ queryKey, exact: true });
  await queryClient.refetchQueries({ queryKey, exact: true, type: "active" });
}

export function useCutFeed(queryKey: QueryKey, streamed: boolean) {
  const queryClient = useQueryClient();
  const [streamedKey] = useState(streamed ? queryKey : undefined);
  useEffect(() => {
    if (!streamedKey) return;
    // a streamed read never settles once the connection drops, and the browser fires no event for that
    const timer = setTimeout(
      () => void readAgainIfUnsettled(queryClient, streamedKey),
      STREAM_WAIT_MS,
    );
    return () => clearTimeout(timer);
  }, [queryClient, streamedKey]);
}
