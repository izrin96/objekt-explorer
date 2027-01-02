import type { OwnedByFilters } from "@repo/api/schemas/objekts";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { toastManager } from "@/components/ui/toast";
import { NEW_POST } from "@/features/trade/composer/link";
import { useOpenComposer } from "@/features/trade/composer/use-open-composer";
import { currentUserOptions } from "@/features/user/queries";
import { focusIfLost } from "@/lib/a11y";
import { formatCount } from "@/lib/number";
import { client, orpc } from "@/lib/orpc";
import { refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

import { ownedCopiesOptions } from "../queries";
import { type DraftInput, makeDraft, NoSparesLeftError } from "./draft-post";
import { readCopiesAgain } from "./use-counted-legs";

export type DraftPick = Pick<DraftInput, "tokenIds" | "wants" | "wantOnly">;

export function useDraftPost(address: string, artist: OwnedByFilters["artist"]) {
  const queryClient = useQueryClient();
  const openComposer = useOpenComposer();
  // a second press can arrive before the button is drawn as busy
  const making = useRef(false);
  const onTab = useRef(false);
  useEffect(() => {
    onTab.current = true;
    return () => {
      onTab.current = false;
    };
  }, []);

  const leftOutText = (leftOut: number) => m.grids_draft_left_out({ count: formatCount(leftOut) });
  const readCopies = () =>
    void readCopiesAgain(queryClient, address, artist).then(
      (data) => {
        queryClient.setQueryData(ownedCopiesOptions(address, { artist }).queryKey, data);
      },
      // the cached copies stay marked stale, so the next visit reads them
      () => {},
    );

  const { mutate, isPending, error, variables } = useMutation({
    mutationFn: async ({ rowId: _, ...pick }: DraftPick & { rowId: string }) => {
      const made = await makeDraft(
        {
          startSide: (input) => client.trade.startSide(input),
          addToList: (input) => client.list.addToList(input),
          deletePost: (input) => client.trade.deletePost(input),
          readLists: async () => {
            const { queryKey } = currentUserOptions;
            await queryClient.invalidateQueries({ queryKey }, { throwOnError: true });
            return queryClient.getQueryData(queryKey)?.lists ?? [];
          },
        },
        { ...pick, address, listName: m.trade_draft_list_name() },
      );
      const { have, want } = made;
      // awaited: the button stays busy until the composer is there
      if (onTab.current) await openComposer({ ...NEW_POST, kind: "swap", have, want });
      return made;
    },
    onSuccess: ({ leftOut }) => {
      if (leftOut === 0) return;
      toastManager.add({ type: "info", title: leftOutText(leftOut) });
      readCopies();
    },
    onError: (failure) => {
      const noneLeft = failure instanceof NoSparesLeftError;
      toastManager.add({
        type: "error",
        title: m.grids_draft_error(),
        description: noneLeft ? leftOutText(failure.leftOut) : refusalText(failure),
      });
      if (noneLeft) readCopies();
    },
    onSettled: () => {
      making.current = false;
      void queryClient.invalidateQueries({ queryKey: currentUserOptions.queryKey });
      void queryClient.invalidateQueries({ queryKey: orpc.trade.key() });
    },
  });

  // an effect: the button is still disabled, so unfocusable, when the failure comes in
  useEffect(() => {
    if (!error || !variables) return;
    const { rowId } = variables;
    focusIfLost(
      () =>
        (error instanceof NoSparesLeftError
          ? null
          : document.getElementById(`${rowId}-open-draft`)) ?? document.getElementById(rowId),
      { preventScroll: true },
    );
  }, [error, variables]);

  return {
    drafting: isPending,
    draft: (rowId: string, pick: DraftPick) => {
      if (making.current) return;
      making.current = true;
      mutate({ rowId, ...pick });
    },
  };
}
