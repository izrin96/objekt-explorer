import { artistsArraySchema } from "@repo/api/schemas/common/artist";
import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";

import { orpc } from "@/lib/orpc";

export function useSelectedArtists() {
  return useSuspenseQuery(
    orpc.config.getSelectedArtists.queryOptions({
      staleTime: Infinity,
      refetchOnWindowFocus: false,
    }),
  );
}

export function useSetSelectedArtists() {
  const queryClient = useQueryClient();

  return useMutation(
    orpc.config.setArtists.mutationOptions({
      onSuccess: (_, artists) => {
        queryClient.setQueryData(
          orpc.config.getSelectedArtists.queryKey(),
          artistsArraySchema.catch([]).parse(artists),
        );
      },
    }),
  );
}
