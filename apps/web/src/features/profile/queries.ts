import type {
  HeldByOutput,
  OwnedByFilters,
  OwnedByOutput,
  OwnedCopiesOutput,
} from "@repo/api/schemas/objekts";
import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import type * as z from "zod";

import { mapObjektWithTag } from "@/features/objekt/objekt-utils";
import { getProfile, type profileInputSchema } from "@/lib/functions/profile";
import { client, orpc } from "@/lib/orpc";
import { preloadedGet } from "@/lib/preloaded-get";

import { ownedCopiesUrl } from "./owned-copies-url";

export const PROFILE_PAGE_KEY = ["profile"] as const;

export const profileQuery = (data: z.infer<typeof profileInputSchema>) =>
  queryOptions({
    queryKey: [...PROFILE_PAGE_KEY, data.nickname],
    queryFn: () => getProfile({ data }),
    staleTime: 30_000,
  });

export const ownedCollectionOptions = (address: string, filters?: OwnedByFilters) =>
  infiniteQueryOptions({
    queryKey: orpc.objekts.ownedBy.key({ type: "infinite", input: { ...filters, address } }),
    queryFn: ({ pageParam }) =>
      client.objekts.ownedBy({ ...filters, address, cursor: pageParam }).then((result) => ({
        objekts: result.objekts.map(mapObjektWithTag),
        nextCursor: result.nextCursor,
      })),
    initialPageParam: undefined as OwnedByOutput["nextCursor"],
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    refetchOnWindowFocus: false,
    staleTime: filters?.at ? Infinity : 1000 * 60 * 5,
    throwOnError: true,
  });

export const ownedCopiesOptions = (address: string, filters?: OwnedByFilters) =>
  infiniteQueryOptions({
    queryKey: orpc.objekts.ownedCopies.key({ type: "infinite", input: { ...filters, address } }),
    queryFn: async ({ pageParam, signal }) => {
      // when the page was asked for: nothing in it is newer
      const readAt = Date.now();
      const page = await (pageParam === undefined
        ? preloadedGet<OwnedCopiesOutput>(ownedCopiesUrl(address, filters), signal)
        : client.objekts.ownedCopies({ ...filters, address, cursor: pageParam }, { signal }));
      return { ...page, readAt };
    },
    initialPageParam: undefined as OwnedCopiesOutput["nextCursor"],
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    refetchOnWindowFocus: false,
    staleTime: filters?.at ? Infinity : 1000 * 60 * 5,
    throwOnError: true,
  });

const heldRows = (result: HeldByOutput) => result.collections.map(mapObjektWithTag);

export const heldCollectionsOptions = (address: string, artist?: OwnedByFilters["artist"]) =>
  orpc.objekts.heldBy.queryOptions({
    input: { address, artist },
    select: heldRows,
    refetchOnWindowFocus: false,
    staleTime: 1000 * 60 * 5,
    throwOnError: true,
  });

export const pinsOptions = (address: string) =>
  orpc.pins.list.queryOptions({
    input: { address },
    refetchOnWindowFocus: false,
    select: (data) => new Map(data.map((pin) => [pin.tokenId, pin.order])),
  });

export const openLegsOptions = (address: string) =>
  orpc.offer.openLegs.queryOptions({ input: { address }, staleTime: 30_000 });

// one function, so a re-render doesn't make a new set and recount what reads it
const lockedIds = (data: readonly { tokenId: string }[]) =>
  new Set(data.map((lock) => lock.tokenId));

export const locksOptions = (address: string) =>
  orpc.lockedObjekt.list.queryOptions({
    input: { address },
    refetchOnWindowFocus: false,
    select: lockedIds,
  });
