import type { CreateOfferInput, OfferRefusal } from "@repo/api/schemas/offer";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { toastManager } from "@/components/ui/toast";
import { fetchNewer, invalidateChatLists } from "@/features/chat/queries";
import { itemLabel } from "@/features/offers/format";
import type { Collections, OfferPick } from "@/features/offers/pick";
import { invalidateOfferLists } from "@/features/offers/queries";
import { offerRefusalOf, offerRefusalText, refusedPickKeys } from "@/features/offers/refusal";
import { useMountedRef } from "@/hooks/use-mounted-ref";
import { orpc } from "@/lib/orpc";
import { joinList } from "@/lib/text";
import { m } from "@/paraglide/messages";

import { refusalOutdated, type SentDraft } from "./draft";
import type { SendFailure } from "./refused";

export function useSendOffer({
  onSent,
  fixing,
  give,
  get,
  estimatedOf,
  reprintOf,
  collections,
  draft,
  onSetPartial,
}: {
  onSent: (conversationId: number, ready: Promise<unknown>) => void;
  fixing: boolean;
  give: readonly OfferPick[];
  get: readonly OfferPick[];
  estimatedOf: (pick: OfferPick) => boolean;
  reprintOf: (pick: OfferPick) => true | undefined;
  collections: Collections;
  draft: SentDraft;
  onSetPartial: () => void;
}) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<SendFailure | null>(null);
  const [refused, setRefused] = useState<ReadonlySet<string>>(new Set());
  const [refusedBy, setRefusedBy] = useState<OfferRefusal | null>(null);
  const [sent, setSent] = useState(draft);
  // the message waits for the new numbers, or they would move it after it scrolls into view
  const [reading, setReading] = useState(false);
  const mounted = useMountedRef();
  const sendRef = useRef<HTMLButtonElement>(null);
  const refocus = useRef(false);
  const action = fixing ? "fix" : "send";
  const create = useMutation(
    orpc.offer.create.mutationOptions({
      onSuccess: async ({ conversationId }) => {
        const ready = Promise.allSettled([
          invalidateChatLists(queryClient),
          invalidateOfferLists(queryClient),
          fetchNewer(queryClient, conversationId),
        ]);
        onSent(conversationId, ready);
        await ready;
      },
    }),
  );

  // the browser drops focus from a button that turns disabled while the offer is sent
  useEffect(() => {
    if (!refocus.current || create.isPending || reading) return;
    if (document.activeElement !== document.body) refocus.current = false;
    else if (sendRef.current?.disabled === false) {
      sendRef.current.focus({ preventScroll: true });
      refocus.current = false;
    }
  });

  const fail = (failure: unknown) => {
    refocus.current = true;
    const refusal = offerRefusalOf(failure);
    if (!refusal) {
      setError({ text: m.offer_send_error(), remove: false, link: false });
      return;
    }
    const picks = [...give, ...get];
    const keys = refusedPickKeys(refusal, picks);
    const named = joinList(
      picks
        .filter((pick) => keys.has(pick.key))
        .map((pick) =>
          itemLabel(
            { ...pick, serialEstimated: estimatedOf(pick), reprint: reprintOf(pick) },
            collections,
          ),
        ),
    );
    setRefused(keys);
    setRefusedBy(refusal.reason);
    const text =
      offerRefusalText(refusal, named || m.offer_refused_some(), action) ?? m.offer_send_error();
    const partial = refusal.reason === "set_partial";
    setError({ text, remove: named !== "" && !partial, link: refusal.reason === "no_address" });
    if (partial) {
      onSetPartial();
      void queryClient.invalidateQueries({
        queryKey: orpc.offer.candidates.key({ input: { side: "theirs" } }),
      });
    }
    if (refusal.reason === "below_ratio") {
      setReading(true);
      // the post's ratio is in their side's read, the Want's in mine
      void queryClient
        .invalidateQueries({ queryKey: orpc.offer.candidates.key() })
        .finally(() => setReading(false));
    }
  };

  const send = (input: CreateOfferInput) => {
    setSent(draft);
    create.mutateAsync(input).catch((failure: unknown) => {
      if (mounted.current) {
        fail(failure);
        return;
      }
      const refusal = offerRefusalOf(failure);
      const text = refusal ? offerRefusalText(refusal, m.offer_refused_some(), action) : null;
      toastManager.add({ type: "error", title: text ?? m.offer_send_error() });
    });
  };

  const clearFailure = () => {
    setError(null);
    setRefused(new Set());
    setRefusedBy(null);
  };

  if (refusalOutdated(refusedBy, sent, draft)) clearFailure();

  return {
    sending: create.isPending,
    busy: create.isPending || reading,
    send,
    sendRef,
    error: reading ? null : error,
    refused,
    refusedBy,
    clearFailure,
  };
}
