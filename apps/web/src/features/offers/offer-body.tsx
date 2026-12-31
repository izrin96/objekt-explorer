import {
  ArrowDownLeftIcon,
  ArrowsLeftRightIcon,
  ArrowUpRightIcon,
  CaretRightIcon,
  CheckCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import type { AlsoCancelledOffer, OfferItemView, OfferView } from "@repo/api/schemas/offer";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useHydrated } from "@tanstack/react-router";
import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { rich } from "@/components/shared/rich-message";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CautionLine } from "@/features/moderation/caution-line";
import { useUserLists } from "@/features/user/hooks";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { joinList } from "@/lib/text";
import { m } from "@/paraglide/messages";
import { cancelOfferHold, holdOfferAction, useOfferHolds } from "@/stores/offer-holds";

import { acceptEndsText } from "./accept-ends";
import { useOfferActions } from "./actions";
import { cardAskText } from "./ask-text";
import { noPriceNamed } from "./card-price";
import { EndOfferDialog, type EndOfferAsk } from "./end-offer-dialog";
import {
  canFixCard,
  cancelledLines,
  expiresLabel,
  goneMark,
  itemLabel,
  offerNo,
  offerStatusText,
  topupAmount,
  tradeNo,
  tradeStatusText,
} from "./format";
import { type HeldAction, holdLine } from "./hold";
import { bringsNothing, isLopsided } from "./lopsided";
import { Mono, Progress, TopupText } from "./mono";
import { OfferOnPost } from "./offer-post-name";
import { OfferSideList } from "./offer-side-list";
import { type Collections, pickKey } from "./pick";
import { acceptEndsOptions } from "./queries";
import { allSent, endedLine, endWarning } from "./sent";
import { nudgeWantedRule } from "./wanted-rule";

export function OfferBody({
  offer,
  name,
  collections,
  onCounter,
  onFix,
  onOpen,
}: {
  offer: OfferView;
  name: string;
  collections: Collections;
  onCounter?: (offer: OfferView) => void;
  onFix?: (offer: OfferView) => void;
  onOpen: (objekt: ValidObjekt) => void;
}) {
  const hydrated = useHydrated();
  const queryClient = useQueryClient();
  const now = useMinuteClock();
  const actions = useOfferActions(offer.conversationId, (keys) =>
    joinList(
      [...offer.give, ...offer.get]
        .filter((item) => keys.has(pickKey(item)))
        .map((item) => itemLabel(item, collections)),
    ),
  );
  const saleSlugs = useUserLists().flatMap((list) => (list.listType === "sale" ? [list.slug] : []));
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [endAsk, setEndAsk] = useState<EndOfferAsk | null>(null);
  const [endOpen, setEndOpen] = useState(false);
  const held = useOfferHolds((s) => s.holds[offer.id]);
  const undoRef = useRef<HTMLButtonElement>(null);
  const declineRef = useRef<HTMLButtonElement>(null);
  const withdrawRef = useRef<HTMLButtonElement>(null);
  const acceptRef = useRef<HTMLButtonElement>(null);
  const hold = (action: HeldAction) => {
    const origin = action === "decline" ? declineRef : withdrawRef;
    const input = { offerId: offer.id };
    flushSync(() =>
      holdOfferAction(offer.id, action, {
        send: () => (action === "decline" ? decline(input) : actions.withdraw.mutate(input)),
        onUndo: () => requestAnimationFrame(() => origin.current?.focus()),
      }),
    );
    undoRef.current?.focus();
  };
  // a promise, not the mutation's per-call onSuccess, so the nudge survives the thread unmounting
  const decline = (input: { offerId: number }) =>
    void actions.decline
      .mutateAsync(input)
      .then(() => {
        if (offer.suggestWantedOnly) nudgeWantedRule(queryClient, offer.post);
      })
      .catch(() => {});
  const labelOf = (item: OfferItemView) => itemLabel(item, collections);
  const end = (action: HeldAction) => {
    const warning = endWarning(offer, action, { name, labelOf });
    if (!warning) return hold(action);
    setEndAsk({ action, ...warning });
    setEndOpen(true);
  };
  const sentLine = endedLine(offer, labelOf);
  const canAccept = offer.actions.includes("accept");
  // read during a held Decline too, so Undo shows no name that ended meanwhile
  const acceptEnds = useQuery(acceptEndsOptions(offer.id, canAccept));
  // only this card's own read: a cached or failing one may name an offer that has since ended
  const read =
    acceptEnds.isFetchedAfterMount && acceptEnds.failureCount === 0 && !acceptEnds.isError;
  const alsoCancelled = canAccept && !held && read ? (acceptEnds.data ?? []) : [];
  const [first, second, ...others] = alsoCancelled;
  const alsoCancelledLine = first
    ? rich((slots) => acceptEndsText(alsoCancelled, slots) ?? "", {
        a: chatLink(first),
        b: second && chatLink(second),
        more: (
          <Link
            to="/trade/mine"
            aria-label={m.offer_accept_ends_more_label({ count: others.length })}
            className={LINE_LINK}
          >
            {m.offer_accept_ends_more({ count: others.length })}
          </Link>
        ),
      })
    : null;
  const alsoCancelledText = acceptEndsText(alsoCancelled);
  const alsoCancelledId = useId();
  const busy = actions.accept.isPending || actions.decline.isPending || actions.withdraw.isPending;
  const canCounter = offer.actions.includes("counter") && onCounter;
  const fixable = canFixCard(offer) && onFix;
  const nothingBack = bringsNothing(offer);
  const askText = cardAskText(offer);
  const open = offer.status === "open";
  const why = cancelledLines(offer, name, labelOf);
  const goneLabel = goneMark(offer.cancelReason);
  const title = offer.mine
    ? offer.parentId
      ? m.offer_card_your_counter()
      : m.offer_card_yours()
    : offer.parentId
      ? m.offer_card_counter_from({ name })
      : m.offer_card_from({ name });

  return (
    <div className="flex flex-col gap-3 p-3">
      <header className="flex flex-col">
        <div className="flex items-start justify-between gap-2">
          <p className="flex min-w-0 flex-col">
            <span className="text-sm font-medium break-words">{title}</span>
            <Mono className="text-muted-foreground text-xs">{offerNo(offer.id)}</Mono>
          </p>
          <Badge variant={open && !offer.mine ? "secondary" : "outline"} className="shrink-0">
            {offerStatusText(offer)}
          </Badge>
        </div>
        {offer.post ? (
          <p>
            <OfferOnPost post={offer.post} className="text-muted-foreground text-xs" />
          </p>
        ) : null}
      </header>

      <div className="grid gap-3 @md:grid-cols-[1fr_auto_1fr]">
        <OfferSideList
          label={m.offer_side_get()}
          mark={ArrowDownLeftIcon}
          items={offer.get}
          collections={collections}
          showSent={offer.status !== "accepted"}
          goneLabel={goneLabel}
          onOpen={onOpen}
        />
        <ArrowsLeftRightIcon
          aria-hidden
          className="text-muted-foreground mt-6 hidden size-4 @md:block"
        />
        <OfferSideList
          label={m.offer_side_give()}
          mark={ArrowUpRightIcon}
          items={offer.give}
          collections={collections}
          showSent={offer.status !== "accepted"}
          goneLabel={goneLabel}
          onOpen={onOpen}
        />
      </div>

      {offer.topup ? (
        <p className="text-warning-foreground flex items-start gap-1.5 text-xs text-pretty">
          <WarningIcon aria-hidden weight="fill" className="mt-px size-3.5 shrink-0" />
          <TopupText topup={offer.topup} />
        </p>
      ) : null}

      {askText ? <p className="text-muted-foreground text-xs text-pretty">{askText}</p> : null}

      {noPriceNamed(offer, saleSlugs) ? (
        <p className="text-muted-foreground text-xs text-pretty">
          {offer.note ? m.offer_card_no_price_note() : m.offer_card_no_price()}
        </p>
      ) : null}

      {offer.note ? (
        <div className="flex flex-col gap-1">
          <p className="bg-secondary rounded-md px-2.5 py-1.5 text-sm wrap-anywhere whitespace-pre-wrap">
            {offer.note}
          </p>
          {offer.caution && offer.caution.length > 0 ? (
            <CautionLine categories={offer.caution} />
          ) : null}
        </div>
      ) : null}

      {open && allSent(offer) ? (
        <p className="text-success-foreground flex items-start gap-1.5 text-xs text-pretty">
          <CheckCircleIcon aria-hidden weight="fill" className="mt-px size-3.5 shrink-0" />
          {offer.mine ? m.offer_sent_hint_wait({ name }) : m.offer_sent_hint_accept()}
        </p>
      ) : null}

      {why.length > 0 ? (
        <div className="text-muted-foreground flex flex-col gap-0.5 text-xs text-pretty">
          {why.map((line) => (
            <p key={line} className="wrap-anywhere">
              {line}
            </p>
          ))}
        </div>
      ) : null}

      {sentLine ? <p className="text-xs text-pretty">{sentLine}</p> : null}

      {offer.tradeId !== null ? (
        <Link
          to="/trade/mine/$tradeId"
          params={{ tradeId: String(offer.tradeId) }}
          className="hover:bg-secondary/60 focus-visible:ring-ring flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-sm outline-none focus-visible:ring-2"
        >
          <span>
            <Mono className="font-medium">{tradeNo(offer.tradeId)}</Mono>
            {offer.tradeStatus ? (
              <span className="text-muted-foreground"> · {tradeStatusText(offer.tradeStatus)}</span>
            ) : null}
            {offer.tradeProgress ? (
              <span className="text-muted-foreground block text-xs">
                <Progress {...offer.tradeProgress} />
              </span>
            ) : null}
          </span>
          <CaretRightIcon aria-hidden className="text-muted-foreground size-4" />
        </Link>
      ) : null}

      {alsoCancelledLine ? (
        <>
          <p className="text-warning-foreground flex items-start gap-1.5 text-xs text-pretty">
            <WarningIcon aria-hidden weight="fill" className="mt-px size-3.5 shrink-0" />
            <span className="min-w-0 wrap-anywhere">{alsoCancelledLine}</span>
          </p>
          {/* Accept is described by the plain text: the count link's longer name would break the sentence */}
          <span id={alsoCancelledId} hidden>
            {alsoCancelledText}
          </span>
        </>
      ) : null}

      {(open && hydrated) || offer.actions.length > 0 ? (
        <footer className="flex flex-wrap items-center justify-between gap-2">
          {open && hydrated ? (
            <p className="text-muted-foreground text-xs">{expiresLabel(offer.expiresAt, now)}</p>
          ) : null}
          {held ? (
            <div className="ms-auto flex flex-wrap items-center justify-end gap-2">
              <p className="text-muted-foreground text-sm">{holdLine(held)}</p>
              <Button
                ref={undoRef}
                variant="outline"
                size="sm"
                onClick={() => cancelOfferHold(offer.id)}
              >
                {m.chat_undo()}
              </Button>
            </div>
          ) : offer.actions.length > 0 ? (
            <div className="ms-auto flex flex-wrap justify-end gap-2">
              {offer.actions.includes("withdraw") ? (
                <Button
                  ref={withdrawRef}
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  loading={actions.withdraw.isPending}
                  onClick={() => end("withdraw")}
                >
                  {m.offer_withdraw()}
                </Button>
              ) : null}
              {offer.actions.includes("decline") ? (
                <Button
                  ref={declineRef}
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  loading={actions.decline.isPending}
                  onClick={() => end("decline")}
                >
                  {m.offer_decline()}
                </Button>
              ) : null}
              {canCounter ? (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => onCounter(offer)}
                >
                  {m.offer_counter()}
                </Button>
              ) : null}
              {offer.actions.includes("accept") ? (
                <Button
                  ref={acceptRef}
                  aria-describedby={alsoCancelledLine ? alsoCancelledId : undefined}
                  size="sm"
                  disabled={busy}
                  loading={actions.accept.isPending}
                  onClick={() =>
                    nothingBack || isLopsided(offer)
                      ? setConfirmOpen(true)
                      : actions.accept.mutate({ offerId: offer.id })
                  }
                >
                  {m.offer_accept()}
                </Button>
              ) : null}
            </div>
          ) : null}
        </footer>
      ) : null}

      {fixable ? (
        <Button variant="outline" size="sm" className="self-end" onClick={() => onFix(offer)}>
          {m.offer_fix()}
        </Button>
      ) : null}

      <EndOfferDialog
        ask={endAsk}
        open={endOpen && endAsk !== null && offer.actions.includes(endAsk.action)}
        onOpenChange={setEndOpen}
        onConfirm={(action) => {
          setEndOpen(false);
          hold(action);
        }}
        finalFocus={() =>
          undoRef.current ?? (endAsk?.action === "withdraw" ? withdrawRef : declineRef).current
        }
      />

      <AlertDialog
        open={confirmOpen && offer.actions.includes("accept")}
        onOpenChange={setConfirmOpen}
      >
        {/* Safari doesn't focus a clicked button, so focus would not come back to Accept by itself */}
        <AlertDialogPopup finalFocus={acceptRef}>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {nothingBack ? m.offer_accept_nothing_title() : m.offer_lopsided_title()}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {!nothingBack
                ? m.offer_lopsided_desc({ get: offer.get.length, give: offer.give.length })
                : offer.topup
                  ? m.offer_accept_nothing_pay_desc({
                      give: offer.give.length,
                      amount: topupAmount(offer.topup),
                    })
                  : m.offer_accept_nothing_desc({ give: offer.give.length })}
              {askText ? <span className="block">{askText}</span> : null}
              {alsoCancelledText ? (
                <span className="block wrap-anywhere">{alsoCancelledText}</span>
              ) : null}
              {canCounter ? (
                <span className="block">
                  {nothingBack
                    ? m.offer_accept_nothing_counter_hint()
                    : m.offer_lopsided_counter_hint()}
                </span>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              {m.common_modal_cancel()}
            </AlertDialogClose>
            {canCounter ? (
              <Button
                variant="outline"
                disabled={actions.accept.isPending}
                onClick={() => {
                  setConfirmOpen(false);
                  onCounter(offer);
                }}
              >
                {m.offer_counter()}
              </Button>
            ) : null}
            <Button
              loading={actions.accept.isPending}
              onClick={() =>
                actions.accept.mutate(
                  { offerId: offer.id },
                  { onSettled: () => setConfirmOpen(false) },
                )
              }
            >
              {m.offer_accept()}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </div>
  );
}

const LINE_LINK = "font-medium underline underline-offset-2";

const chatLink = ({ conversationId, partnerName }: AlsoCancelledOffer) => (
  <Link to="/messages/$id" params={{ id: String(conversationId) }} className={LINE_LINK}>
    {partnerName}
  </Link>
);
