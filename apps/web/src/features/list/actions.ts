import { partialMatchKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";

import { toastManager } from "@/components/ui/toast";
import { currentUserOptions } from "@/features/user/queries";
import { formatCount } from "@/lib/number";
import { orpc } from "@/lib/orpc";
import { refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

import { LIST_QUERY_KEY } from "./queries";

function useListInvalidation() {
  const queryClient = useQueryClient();

  return (slug?: string, { deleted = false }: { deleted?: boolean } = {}) => {
    const own = deleted ? ("none" as const) : undefined;
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: currentUserOptions.queryKey }),
      queryClient.invalidateQueries({ queryKey: LIST_QUERY_KEY, refetchType: own }),
      queryClient.invalidateQueries({ queryKey: orpc.trade.key() }),
      queryClient.invalidateQueries({ queryKey: orpc.market.key() }),
      queryClient.invalidateQueries({ queryKey: orpc.compare.compare.key(), refetchType: own }),
      ...(slug !== undefined
        ? [
            queryClient.invalidateQueries({
              queryKey: orpc.list.listEntries.key({ input: { slug } }),
              refetchType: own,
            }),
            queryClient.invalidateQueries({
              queryKey: orpc.list.find.key({ input: { slug } }),
              refetchType: own,
            }),
            queryClient.invalidateQueries({
              queryKey: orpc.list.addCandidates.key({ input: { slug } }),
              refetchType: own,
            }),
            ...(deleted
              ? [
                  queryClient.invalidateQueries({
                    queryKey: orpc.list.rules.key({ input: { slug } }),
                    refetchType: own,
                  }),
                  queryClient.invalidateQueries({
                    queryKey: orpc.list.ruleObjekts.key({ input: { slug } }),
                    refetchType: own,
                  }),
                ]
              : []),
            queryClient.invalidateQueries({ queryKey: orpc.list.listPreviews.key() }),
            queryClient.invalidateQueries({ queryKey: orpc.list.profilePreviews.key() }),
            queryClient.invalidateQueries({ queryKey: orpc.list.profileLists.key() }),
          ]
        : [
            queryClient.invalidateQueries({
              queryKey: orpc.list.key(),
              predicate: (query) => !partialMatchKey(query.queryKey, orpc.list.copyPreview.key()),
            }),
          ]),
    ]);
  };
}

export function useCreateList() {
  const invalidate = useListInvalidation();

  return useMutation(
    orpc.list.create.mutationOptions({
      onSuccess: async () => {
        toastManager.add({ type: "success", title: m.list_create_success() });
        await invalidate();
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.list_create_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

export function useCopyList({ opensCopy = true }: { opensCopy?: boolean } = {}) {
  const invalidate = useListInvalidation();
  const navigate = useNavigate();

  return useMutation(
    orpc.list.copy.mutationOptions({
      onSuccess: async ({ slug, carried, leftOut, unit }) => {
        const counts = {
          carried: formatCount(carried),
          leftOut: formatCount(leftOut),
        };
        toastManager.add({
          type: "success",
          title:
            unit === "copies"
              ? m.list_copy_success_copies(counts)
              : m.list_copy_success_collections(counts),
        });
        await invalidate();
        if (opensCopy) await navigate({ to: "/list/$slug", params: { slug } });
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.list_copy_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

export function useEditList(successTitle: () => string = m.list_edit_success) {
  const invalidate = useListInvalidation();

  return useMutation(
    orpc.list.edit.mutationOptions({
      onSuccess: async (_data, { slug }) => {
        toastManager.add({ type: "success", title: successTitle() });
        await invalidate(slug);
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.list_edit_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

export function useDeleteList() {
  const invalidate = useListInvalidation();

  return useMutation(
    orpc.list.delete.mutationOptions({
      onSuccess: async (_data, { slug }) => {
        toastManager.add({ type: "success", title: m.list_delete_success() });
        await invalidate(slug, { deleted: true });
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.list_delete_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

export function useForgetDeletedList() {
  const queryClient = useQueryClient();

  return (slug: string) => {
    queryClient.removeQueries({
      queryKey: LIST_QUERY_KEY,
      predicate: (query) => (query.state.data as { slug?: unknown } | undefined)?.slug === slug,
    });
    for (const key of [
      orpc.list.listEntries.key({ input: { slug } }),
      orpc.list.find.key({ input: { slug } }),
      orpc.list.rules.key({ input: { slug } }),
      orpc.list.ruleObjekts.key({ input: { slug } }),
    ]) {
      queryClient.removeQueries({ queryKey: key });
    }
  };
}

export function useAddToList() {
  const invalidate = useListInvalidation();

  return useMutation(
    orpc.list.addToList.mutationOptions({
      onSuccess: async (_result, { slug }) => {
        await invalidate(slug);
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.actions_add_to_list_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

// TanStack holds a save started offline until the network is back; the dialog can close meanwhile
export function isSaving(add: ReturnType<typeof useAddToList>) {
  return add.isPending && !add.isPaused;
}

export function useImportEntries() {
  const invalidate = useListInvalidation();

  return useMutation(
    orpc.list.importEntries.mutationOptions({
      onSuccess: ({ added }, { rows }) => {
        const fewer = rows.length - added;
        toastManager.add({
          type: added > 0 ? "success" : "info",
          title:
            added > 0
              ? m.list_import_added({ count: formatCount(added) })
              : m.actions_add_to_list_nothing(),
          description:
            fewer > 0 ? m.list_import_added_fewer({ count: formatCount(fewer) }) : undefined,
        });
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.list_import_error(),
          description: refusalText(error),
        });
      },
      onSettled: (_result, _error, { slug }) => invalidate(slug),
    }),
  );
}

export function useRemoveObjektsFromList() {
  const invalidate = useListInvalidation();

  return useMutation(
    orpc.list.removeObjektsFromList.mutationOptions({
      onSuccess: async ({ removed }, { slug }) => {
        toastManager.add({
          type: "success",
          title:
            removed === 1
              ? m.actions_remove_from_list_success_one()
              : m.actions_remove_from_list_success_multiple({
                  count: formatCount(removed),
                }),
        });
        await invalidate(slug);
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.actions_remove_from_list_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

export function useSetRatio() {
  const invalidate = useListInvalidation();

  return useMutation(
    orpc.list.setRatio.mutationOptions({
      onSuccess: async (_data, { slug }) => {
        toastManager.add({ type: "success", title: m.ratio_set_success() });
        await invalidate(slug);
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.ratio_set_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

export function useSetCount() {
  const invalidate = useListInvalidation();

  return useMutation(
    orpc.list.setCount.mutationOptions({
      onSuccess: async (_data, { slug }) => {
        toastManager.add({ type: "success", title: m.want_count_success() });
        await invalidate(slug);
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.want_count_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

export function useUpdateEntryPrices() {
  const invalidate = useListInvalidation();

  return useMutation(
    orpc.list.updateEntryPrices.mutationOptions({
      onSuccess: async (_data, { slug }) => {
        toastManager.add({ type: "success", title: m.list_manage_objekt_set_price_success() });
        await invalidate(slug);
      },
      onError: (error) => {
        toastManager.add({
          type: "error",
          title: m.list_manage_objekt_set_price_error(),
          description: refusalText(error),
        });
      },
    }),
  );
}

function useSetWrite() {
  const invalidate = useListInvalidation();

  return {
    onSuccess: () => {
      toastManager.add({ type: "success", title: m.list_edit_success() });
    },
    onError: (error: Error) => {
      toastManager.add({
        type: "error",
        title: m.list_edit_error(),
        description: refusalText(error),
      });
    },
    onSettled: (_data: unknown, _error: unknown, { slug }: { slug: string }) => invalidate(slug),
  };
}

export function useMakeSets() {
  return useMutation(orpc.list.makeSets.mutationOptions(useSetWrite()));
}

export function useEditSet() {
  return useMutation(orpc.list.editSet.mutationOptions(useSetWrite()));
}

export function useUngroupSets() {
  return useMutation(orpc.list.ungroupSets.mutationOptions(useSetWrite()));
}

export function useKeepSet() {
  return useMutation(orpc.list.keepSet.mutationOptions(useSetWrite()));
}
