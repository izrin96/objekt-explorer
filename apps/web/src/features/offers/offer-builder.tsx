import { ArrowLeftIcon } from "@phosphor-icons/react";
import { OFFER_SIDE_LIMIT } from "@repo/api/schemas/offer";
import { useQuery } from "@tanstack/react-query";
import { useBlocker, useLocation, useRouter } from "@tanstack/react-router";
import { useCallback, useRef, useState } from "react";

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { type NearGroup, nearPayer, takeNear, withNear } from "@/features/offers/near-picks";
import { type OfferPick, pickKey, toPick } from "@/features/offers/pick";
import { suggestOptions } from "@/features/offers/queries";
import { addSet, objektsIn } from "@/features/offers/set-picks";
import { useMountedRef } from "@/hooks/use-mounted-ref";
import { m } from "@/paraglide/messages";

import { BuilderForm } from "./builder/form";
import { BuilderHeader } from "./builder/header";
import { BuilderBody, BuilderGrid, BuilderTitle, STATUS_AREA } from "./builder/layout";
import { StatusLine } from "./builder/matches-line";
import type { OfferMatches, OfferRequest } from "./builder/types";
import { DetailsSkeleton, SendPending, SidesSkeleton } from "./offer-pending";
import { disarmReturn, forgetOpener } from "./return-focus";
import { useLeaveOffer } from "./use-leave-offer";

type BuilderProps = {
  request: OfferRequest;
  buying: boolean;
  onBuying: (buying: boolean) => void;
  onLeave: () => void;
  onDraft: (holds: (() => boolean) | null) => void;
  onSent: (conversationId: number, ready: Promise<unknown>) => void;
};

function MatchesBuilder({
  request,
  buying,
  onBuying,
  matches,
  onLeave,
  onDraft,
  onSent,
}: BuilderProps & { matches: OfferMatches }) {
  const suggest = useQuery(suggestOptions(matches));
  const [region, setRegion] = useState<HTMLDivElement | null>(null);
  const data = suggest.data;
  const groups: NearGroup[] = (data?.near ?? []).map((group) => ({
    side: group.side,
    verb: group.verb,
    picks: group.items.map(toPick),
    sets: group.sets,
  }));
  const { taken, left } = takeNear(groups, request.addNear);
  const start = (side: "give" | "get", base: OfferPick[]) =>
    taken?.side === side
      ? withNear(
          base,
          {
            side,
            verb: taken.verb,
            picks: taken.pick ? [taken.pick] : [],
            sets: taken.set && [taken.set],
          },
          OFFER_SIDE_LIMIT,
        )
      : { picks: base, added: [] };
  const matchedGet = (data?.sets ?? []).reduce<readonly OfferPick[]>(
    (picks, set) => addSet(picks, set, OFFER_SIDE_LIMIT) ?? picks,
    (data?.get ?? []).map(toPick),
  );
  const give = start("give", (data?.give ?? []).map(toPick));
  const get = start("get", [...matchedGet]);
  const addedAtOpen = [...give.added, ...get.added];
  const inSet = matchedGet.some(
    (pick) => pick.setId !== undefined && pick.collectionSlug === request.addNear,
  );
  const missed =
    data !== undefined && request.addNear !== undefined && addedAtOpen.length === 0 && !inSet;
  return (
    <BuilderGrid>
      <BuilderTitle>
        <BuilderHeader request={request} buying={buying} />
      </BuilderTitle>
      <div ref={setRegion} role="status" className={`${STATUS_AREA} empty:sr-only`}>
        {suggest.isPending ? (
          <p className="text-muted-foreground text-sm">{m.offer_matches_loading()}</p>
        ) : suggest.isError ? (
          <StatusLine tone="warning">{m.offer_matches_failed()}</StatusLine>
        ) : missed ? (
          <StatusLine tone="warning">{m.offer_near_unavailable()}</StatusLine>
        ) : null}
      </div>
      {suggest.isPending ? (
        <BuilderBody
          status
          sides={<SidesSkeleton />}
          details={<DetailsSkeleton />}
          cancel={
            <Button variant="outline" onClick={onLeave}>
              {m.common_modal_cancel()}
            </Button>
          }
          send={<SendPending counter={request.counter !== undefined} />}
        />
      ) : (
        <BuilderForm
          request={
            data
              ? {
                  ...request,
                  prefill: {
                    give: give.picks,
                    get: get.picks,
                    collections: data.collections,
                    sets: [...(data.sets ?? []), ...(taken?.set ? [taken.set] : [])],
                  },
                }
              : request
          }
          region={region}
          added={
            data
              ? {
                  keys: { give: data.give.map(pickKey), get: matchedGet.map((pick) => pick.key) },
                  matched: data.matched,
                  getObjekts: objektsIn(matchedGet),
                  getLeftOut: data.leftOut,
                  postName: data.postName,
                  postSlug: data.postSlug,
                  postId: data.postId ?? null,
                  wantSlug: data.wantSlug ?? null,
                  near: left,
                  nearKeys: {
                    give: give.added.map((pick) => pick.key),
                    get: get.added.map((pick) => pick.key),
                  },
                  nearTopup:
                    taken && nearPayer(taken.verb) && addedAtOpen.length > 0
                      ? { verb: taken.verb, picks: addedAtOpen }
                      : undefined,
                }
              : undefined
          }
          onLeave={onLeave}
          onDraft={onDraft}
          onBuying={onBuying}
          onSent={onSent}
        />
      )}
    </BuilderGrid>
  );
}

export function OfferPage({ request, backHref }: { request: OfferRequest; backHref: string }) {
  const router = useRouter();
  const leave = useLeaveOffer(backHref);
  const openedInApp = useLocation({ select: (location) => location.state.offerBack === true });
  const draft = useRef<(() => boolean) | null>(null);
  const sent = useRef(false);
  const [buying, setBuying] = useState(request.onSale === true);
  const mounted = useMountedRef();
  const setDraft = useCallback((holds: (() => boolean) | null) => {
    draft.current = holds;
  }, []);
  const holds = () => !sent.current && (draft.current?.() ?? false);
  const blocker = useBlocker({
    shouldBlockFn: holds,
    enableBeforeUnload: holds,
    withResolver: true,
  });

  const onSent = (conversationId: number, ready: Promise<unknown>) => {
    sent.current = true;
    forgetOpener();
    void ready.then(() => {
      if (!mounted.current) return;
      const thread = `/messages/${conversationId}`;
      if (
        openedInApp &&
        router.history.canGoBack() &&
        new URL(backHref, window.location.origin).pathname === thread
      ) {
        router.history.back();
        return;
      }
      void router.navigate({
        to: "/messages/$id",
        params: { id: String(conversationId) },
        replace: true,
      });
    });
  };

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="-ms-2 w-fit max-w-full"
        render={
          <a
            href={backHref}
            onClick={(event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
              event.preventDefault();
              leave();
            }}
          />
        }
      >
        <ArrowLeftIcon />
        <span className="truncate">{m.offer_page_back({ name: request.name })}</span>
      </Button>
      {request.matches ? (
        <MatchesBuilder
          request={request}
          matches={request.matches}
          buying={buying}
          onBuying={setBuying}
          onLeave={leave}
          onDraft={setDraft}
          onSent={onSent}
        />
      ) : (
        <BuilderGrid>
          <BuilderTitle>
            <BuilderHeader request={request} buying={buying} />
          </BuilderTitle>
          <BuilderForm
            request={request}
            onLeave={leave}
            onDraft={setDraft}
            onBuying={setBuying}
            onSent={onSent}
          />
        </BuilderGrid>
      )}
      <AlertDialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => {
          if (open) return;
          disarmReturn();
          blocker.reset?.();
        }}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.offer_discard_title()}</AlertDialogTitle>
            <AlertDialogDescription>{m.offer_discard_desc()}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              {m.offer_discard_keep()}
            </AlertDialogClose>
            <Button variant="destructive" onClick={() => blocker.proceed?.()}>
              {m.offer_discard_confirm()}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </>
  );
}
