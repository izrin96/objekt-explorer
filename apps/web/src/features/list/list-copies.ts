import type { QueryClient, QueryKey } from "@tanstack/react-query";

export function moveListCopy(
  queryClient: QueryClient,
  { from, to, list }: { from: QueryKey; to: QueryKey; list: unknown },
) {
  queryClient.setQueryData(to, list);
  queryClient.removeQueries({ queryKey: from, exact: true, type: "inactive" });
}

export function dropUnshownCopies(queryClient: QueryClient, queryKey: QueryKey) {
  queryClient.removeQueries({
    queryKey,
    type: "inactive",
    // removing a read still on its way fails the page that waits for it
    predicate: (query) => query.state.data !== undefined,
  });
}
