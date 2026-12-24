import { useMutation, useQueryClient } from "@tanstack/react-query";

import { toastManager } from "@/components/ui/toast";
import { fetchNewer, invalidateChatLists } from "@/features/chat/queries";
import { useStartGate } from "@/features/user/start-gate";
import { orpc } from "@/lib/orpc";
import { isNotFound } from "@/lib/orpc-error";
import { m } from "@/paraglide/messages";

import { invalidateOfferLists } from "./queries";
import { offerRefusalOf, offerRefusalText, refusedKeys } from "./refusal";

export function useOfferActions(
  conversationId: number,
  named: (keys: ReadonlySet<string>) => string,
) {
  const queryClient = useQueryClient();
  const { offerLink } = useStartGate("offer");
  const refresh = () =>
    Promise.all([
      fetchNewer(queryClient, conversationId),
      invalidateChatLists(queryClient),
      invalidateOfferLists(queryClient),
    ]);
  const options = {
    onSuccess: refresh,
    onError: (error: Error) => {
      void refresh();
      const refusal = offerRefusalOf(error);
      const keys = refusedKeys(refusal ?? { objektIds: [], collectionSlugs: [] });
      toastManager.add({
        type: "error",
        title:
          (refusal
            ? offerRefusalText(refusal, named(keys) || m.offer_refused_some())
            : isNotFound(error)
              ? m.offer_not_available()
              : null) ?? m.offer_action_error(),
      });
    },
  };

  const onAcceptError = (error: Error) => {
    const refusal = offerRefusalOf(error);
    if (refusal?.reason !== "no_address") {
      options.onError(error);
      return;
    }
    void refresh();
    offerLink(offerRefusalText(refusal, "", "accept"));
  };

  return {
    accept: useMutation(orpc.offer.accept.mutationOptions({ ...options, onError: onAcceptError })),
    decline: useMutation(orpc.offer.decline.mutationOptions(options)),
    withdraw: useMutation(orpc.offer.withdraw.mutationOptions(options)),
    cancelTrade: useMutation(orpc.offer.cancelTrade.mutationOptions(options)),
    acceptSubstitute: useMutation(orpc.offer.acceptSubstitute.mutationOptions(options)),
    declineSubstitute: useMutation(orpc.offer.declineSubstitute.mutationOptions(options)),
    confirmLeg: useMutation(orpc.offer.confirmLeg.mutationOptions(options)),
    askCancel: useMutation(orpc.offer.askCancel.mutationOptions(options)),
    answerCancel: useMutation(orpc.offer.answerCancel.mutationOptions(options)),
    withdrawCancel: useMutation(orpc.offer.withdrawCancel.mutationOptions(options)),
    setReceiveAt: useMutation(orpc.offer.setReceiveAt.mutationOptions(options)),
  };
}
