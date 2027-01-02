import {
  ArrowClockwiseIcon,
  ChatCircleIcon,
  ClockCountdownIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import type { TradeView as Trade } from "@repo/api/schemas/offer";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { Link, useHydrated } from "@tanstack/react-router";
import { type MouseEvent, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { PendingStatus } from "@/components/router/pending";
import { EmptyState } from "@/components/shared/empty-state";
import { rich } from "@/components/shared/rich-message";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSafetyDialogs } from "@/features/moderation/safety-dialogs";
import { ObjektDrawer } from "@/features/objekt/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { untilLabel } from "@/lib/time";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { useUserSocketLive } from "@/stores/user-socket";

import { AnswerCancelActions, AskCancel, CancelTrade } from "./cancel-trade";
import { type ExchangeFilter, needsYouCount, openingSide } from "./exchange";
import { offerNo, tradeNo } from "./format";
import { Mono } from "./mono";
import { type Leg, nextStep } from "./next-step";
import { CARD_COLUMN, NextStepBanner } from "./next-step-banner";
import type { Collections } from "./pick";
import { tradeOptions } from "./queries";
import { SelectedPanel, SelectedSheet } from "./selected-objekt";
import { type ExchangeState, type ExchangeView, TradeExchange } from "./trade-exchange";
import { TradeMenu } from "./trade-menu";
import { TradePartnerCard, TradePartnerRow } from "./trade-partner-card";
import { TradeTimeline } from "./trade-timeline";
import { DecideActions } from "./wrong-copy";

const GRID = "grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_--spacing(85)] lg:gap-5";

export function TradeView({ id }: { id: number }) {
  const live = useUserSocketLive((state) => state.live);
  const query = useQuery(tradeOptions(id, live));

  if (query.isPending) return <TradeViewSkeleton id={id} />;

  if (query.isError && !query.data) {
    return (
      <>
        <TradeBreadcrumb id={id} />
        <EmptyState
          icon={WarningIcon}
          title={m.common_error_loading_data()}
          action={
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              <ArrowClockwiseIcon />
              {m.common_error_retry()}
            </Button>
          }
        />
      </>
    );
  }

  return <TradeDetail trade={query.data.trade} collections={query.data.collections} />;
}

function TradeBreadcrumb({ id, trade }: { id: number; trade?: Trade }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
      <nav aria-label={m.offer_breadcrumb()}>
        <ol className="text-muted-foreground flex items-center gap-2">
          <li>
            <Link to="/trade" className="hover:text-foreground">
              {m.nav_trade()}
            </Link>
          </li>
          <li aria-hidden className="text-muted-foreground/60">
            /
          </li>
          <li>
            <Link to="/trade/mine" className="hover:text-foreground">
              {m.page_titles_trade_mine()}
            </Link>
          </li>
          <li aria-hidden className="text-muted-foreground/60">
            /
          </li>
          <li aria-current="page" className="text-foreground font-mono font-medium">
            {tradeNo(id)}
          </li>
        </ol>
      </nav>
      {trade ? (
        <p className="text-muted-foreground ms-auto">
          {rich(m.offer_trade_from_offer, {
            offer: (
              <Link
                to="/messages/$id"
                params={{ id: String(trade.conversationId) }}
                className="text-foreground decoration-muted-foreground/60 underline underline-offset-3"
              >
                <Mono>{offerNo(trade.offerId)}</Mono>
              </Link>
            ),
          })}
        </p>
      ) : null}
    </div>
  );
}

function IndexerStrip({ trade }: { trade: Trade }) {
  const hydrated = useHydrated();
  if (trade.status !== "in_progress" || !trade.indexerBehind) return null;
  return (
    <div
      role="status"
      className="bg-card flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm"
    >
      <ClockCountdownIcon aria-hidden className="text-muted-foreground mt-0.5 size-4 shrink-0" />
      <p className="text-pretty">
        {trade.seenUntil && hydrated
          ? m.offer_indexer_behind({ time: untilLabel(trade.seenUntil) })
          : m.offer_indexer_behind_unknown()}
      </p>
    </div>
  );
}

function TradeDetail({ trade, collections }: { trade: Trade; collections: Collections }) {
  const name = trade.partner.identity.name;
  const now = useMinuteClock();
  const step = nextStep(trade, now);
  const [active, setActive] = useState<ValidObjekt | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [askOpen, setAskOpen] = useState(false);
  const [filter, setFilter] = useState<ExchangeFilter>("all");
  const [find, setFind] = useState("");
  const [view, setView] = useState<ExchangeView>("grid");
  const [side, setSide] = useState(() => openingSide(trade));
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const exchangeRef = useRef<HTMLElement>(null);
  const exchangeHeading = useRef<HTMLHeadingElement>(null);
  const selectedHeading = useRef<HTMLHeadingElement>(null);
  const cardHeading = useRef<HTMLHeadingElement>(null);
  const pickedTile = useRef<HTMLElement | null>(null);
  const wide = useMediaQuery("(min-width: 64rem)");
  const ended = trade.status !== "in_progress";
  const selected = trade.legs.find((leg) => leg.id === selectedId) ?? null;
  const exchange: ExchangeState = {
    filter,
    setFilter,
    find,
    setFind,
    view,
    setView,
    side,
    setSide,
    selectedId,
    onSelect: (leg: Leg, event: MouseEvent<HTMLButtonElement>) => {
      pickedTile.current = event.currentTarget;
      const next = selectedId === leg.id ? null : leg.id;
      flushSync(() => setSelectedId(next));
      if (next !== null && wide) selectedHeading.current?.focus({ preventScroll: true });
    },
  };
  const showNeeds = () => {
    flushSync(() => {
      setFilter("needsYou");
      setFind("");
      setSide(openingSide(trade));
    });
    exchangeRef.current?.scrollIntoView({ block: "start" });
    exchangeHeading.current?.focus({ preventScroll: true });
  };
  const selectedProps = {
    conversationId: trade.conversationId,
    ended,
    collections,
    name,
    onOpen: setActive,
  };
  const safety = useSafetyDialogs({
    userId: trade.partner.userId,
    name,
    trade: {
      id: trade.id,
      attachment: m.offer_report_attached({ trade: tradeNo(trade.id) }),
      reason: "scam",
    },
  });
  const menuProps = {
    trade,
    onReport: safety.openReport,
    onCancel: () => setCancelOpen(true),
    onAskCancel: () => setAskOpen(true),
  };
  const chatLink = <Link to="/messages/$id" params={{ id: String(trade.conversationId) }} />;

  return (
    <>
      <TradeBreadcrumb id={trade.id} trade={trade} />
      <div className={GRID}>
        <div className="flex min-w-0 flex-col gap-4">
          <IndexerStrip trade={trade} />
          <NextStepBanner
            trade={trade}
            step={step}
            collections={collections}
            name={name}
            needsYou={needsYouCount(trade)}
            onCancel={() => setCancelOpen(true)}
            onReport={safety.openReport}
            onAskCancel={() => setAskOpen(true)}
            onShowNeeds={showNeeds}
            headingRef={cardHeading}
          />
          <TradeExchange
            ref={exchangeRef}
            headingRef={exchangeHeading}
            trade={trade}
            collections={collections}
            state={exchange}
          />
        </div>
        <aside className="flex min-w-0 flex-col gap-4 lg:self-stretch">
          {selected ? (
            <div className="max-lg:hidden lg:sticky lg:top-18 lg:z-10">
              <SelectedPanel
                {...selectedProps}
                leg={selected}
                headingRef={selectedHeading}
                onClose={() => {
                  setSelectedId(null);
                  pickedTile.current?.focus();
                }}
              />
            </div>
          ) : null}
          <div className="max-sm:hidden">
            <TradePartnerCard {...menuProps} primary={step.primary} />
          </div>
          <div className="sm:hidden">
            <TradePartnerRow trade={trade} />
          </div>
          <TradeTimeline trade={trade} collections={collections} name={name} />
        </aside>
      </div>

      <div
        data-trade-bar
        className="bg-background sticky bottom-0 -mx-5 -mb-10 flex flex-col gap-2 border-t px-5 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+--spacing(4))] sm:hidden"
      >
        {step.kind === "youDecide" ? (
          <div className="flex gap-2">
            <DecideActions trade={trade} leg={step.leg} copyId={step.copy.id} size="xl" />
          </div>
        ) : step.kind === "theyAskCancel" ? (
          <div className="flex gap-2">
            <AnswerCancelActions trade={trade} size="xl" />
          </div>
        ) : null}
        <div className="flex items-center gap-2">
          <Button
            variant={step.primary ? "outline" : "default"}
            size="xl"
            className="min-w-0 flex-1"
            render={chatLink}
          >
            <ChatCircleIcon />
            {m.offer_open_chat()}
          </Button>
          <TradeMenu {...menuProps} size="icon-xl" />
        </div>
      </div>

      <CancelTrade
        trade={trade}
        collections={collections}
        open={cancelOpen}
        onOpenChange={setCancelOpen}
      />
      <AskCancel
        trade={trade}
        open={askOpen}
        onOpenChange={setAskOpen}
        // once asked, the button that opened this is gone from the card
        finalFocus={() => (trade.cancelRequest ? cardHeading.current : true)}
      />
      <SelectedSheet
        {...selectedProps}
        leg={selected}
        open={selected !== null && !wide}
        returnFocus={pickedTile}
        onClose={() => setSelectedId(null)}
      />
      <ObjektDrawer objekt={active} onClose={() => setActive(null)} />
      {safety.dialogs}
    </>
  );
}

export function TradeViewSkeleton({ id }: { id: number }) {
  return (
    <>
      <PendingStatus />
      <TradeBreadcrumb id={id} />
      <div className={GRID}>
        <div className="flex min-w-0 flex-col gap-4">
          <div className="bg-card overflow-hidden rounded-xl border">
            <div className="grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_auto_1fr] gap-x-4 p-4 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-rows-[auto_1fr] sm:p-5">
              <Skeleton className="col-start-1 row-span-3 row-start-1 size-11 rounded-lg max-[20.375rem]:row-span-1 max-[20.375rem]:mb-4 sm:row-span-2" />
              <div className={CARD_COLUMN}>
                <Skeleton className="h-5.5 w-40 max-w-full rounded-md sm:h-4.5" />
              </div>
              <div
                className={cn(
                  CARD_COLUMN,
                  "mt-1.5 sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:flex sm:w-36 sm:flex-col sm:items-end sm:gap-1.5",
                )}
              >
                <Skeleton className="h-5 w-44 max-w-full sm:h-4 sm:w-12" />
                <Skeleton className="h-7 w-24 max-sm:hidden" />
                <Skeleton className="h-4 w-14 max-sm:hidden" />
              </div>
              <div className={cn(CARD_COLUMN, "mt-1.5 flex flex-col gap-2")}>
                <Skeleton className="h-7 w-4/5" />
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="mt-2 h-8 w-36 sm:h-7" />
              </div>
            </div>
            <div className="grid grid-cols-4 gap-1.5 border-t px-4 pt-3.5 pb-4 sm:gap-3 sm:px-5">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="flex flex-col gap-1.5">
                  <Skeleton className="h-1.5 rounded-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              ))}
            </div>
          </div>
          <div className="bg-card rounded-xl border">
            <div className="flex flex-col gap-3 border-b px-4 py-3.5 sm:px-5">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-8 w-72 rounded-full max-sm:hidden" />
              <Skeleton className="h-8" />
            </div>
            <div className="grid sm:grid-cols-2">
              {[0, 1].map((index) => (
                <div
                  key={index}
                  className={
                    index === 1
                      ? "flex flex-col gap-3.5 px-4 pt-4 pb-5 max-sm:border-t sm:border-s sm:px-5"
                      : "flex flex-col gap-3.5 px-4 pt-4 pb-5 sm:px-5"
                  }
                >
                  <Skeleton className="h-5 w-24" />
                  <div className="grid grid-cols-[repeat(auto-fill,minmax(--spacing(18),1fr))] gap-1">
                    {[0, 1, 2, 3].map((tile) => (
                      <div key={tile} className="flex flex-col gap-1.5 p-1">
                        <Skeleton className="aspect-photocard rounded-md" />
                        <Skeleton className="h-3 w-3/4" />
                        <Skeleton className="h-3 w-full" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Skeleton className="h-56 rounded-xl max-sm:h-18" />
          <Skeleton className="h-72 rounded-xl max-sm:h-12" />
        </div>
      </div>
    </>
  );
}
