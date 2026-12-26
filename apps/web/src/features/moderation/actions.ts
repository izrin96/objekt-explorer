import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toastManager } from "@/components/ui/toast";
import { LIST_QUERY_KEY } from "@/features/list/queries";
import { PROFILE_PAGE_KEY } from "@/features/profile/queries";
import { addActionToast } from "@/lib/action-toast";
import { orpc } from "@/lib/orpc";
import { errorReason } from "@/lib/orpc-error";
import { m } from "@/paraglide/messages";

function blockErrorText(error: unknown) {
  const { reason } = errorReason(error);
  if (reason === "daily_limit") return m.mod_error_daily_limit();
  return reason === "self" ? m.mod_error_self() : undefined;
}

function useBlockInvalidation() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [
        orpc.chat.key(),
        orpc.trade.key(),
        orpc.market.key(),
        orpc.moderation.blocked.key(),
        PROFILE_PAGE_KEY,
        LIST_QUERY_KEY,
      ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
}

export function useUnblock() {
  const invalidate = useBlockInvalidation();
  return useMutation(
    orpc.moderation.unblock.mutationOptions({
      onSuccess: () => invalidate(),
      onError: (error) =>
        toastManager.add({
          type: "error",
          title: m.mod_unblock_error(),
          description: blockErrorText(error),
        }),
    }),
  );
}

const FOCUS_SETTLE_MS = 400;

function keepFocus() {
  if (document.activeElement && document.activeElement !== document.body) return;
  const target = document.querySelector<HTMLElement>("main h1") ?? document.querySelector("main");
  if (!target) return;
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

export function useBlock() {
  const invalidate = useBlockInvalidation();
  const unblock = useUnblock();
  const mutation = useMutation(
    orpc.moderation.block.mutationOptions({
      onSuccess: () => invalidate(),
      onError: (error) =>
        toastManager.add({
          type: "error",
          title: m.mod_block_error(),
          description: blockErrorText(error),
        }),
    }),
  );
  // mutateAsync, not per-call callbacks: the blocked row unmounts once the lists refetch,
  // and TanStack drops a per-call onSuccess whose observer is gone
  const block = (userId: string, name: string) =>
    mutation.mutateAsync({ userId }).then(
      () => {
        setTimeout(keepFocus, FOCUS_SETTLE_MS);
        addActionToast(
          { type: "success", title: m.mod_block_success({ name }) },
          { label: m.common_actions_undo(), onClick: () => unblock.mutate({ userId }) },
        );
      },
      () => undefined,
    );
  return { block, isPending: mutation.isPending };
}

export function useReport({ onDone }: { onDone: () => void }) {
  const invalidate = useBlockInvalidation();
  const unblock = useUnblock();
  return useMutation(
    orpc.moderation.report.mutationOptions({
      onSuccess: (_data, { alsoBlock, userId }) => {
        if (alsoBlock) void invalidate();
        if (alsoBlock) {
          addActionToast(
            { type: "success", title: m.mod_report_success_blocked() },
            { label: m.mod_unblock(), onClick: () => unblock.mutate({ userId }) },
          );
        } else {
          toastManager.add({ type: "success", title: m.mod_report_success() });
        }
        onDone();
      },
    }),
  );
}
