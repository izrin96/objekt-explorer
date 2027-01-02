import {
  ArrowsLeftRightIcon,
  GridFourIcon,
  ListIcon,
  MagnifyingGlassIcon,
  WarningIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { TradeView } from "@repo/api/schemas/offer";
import { type MouseEvent, type Ref, type RefObject, useId } from "react";

import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { TogglePrimitive } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem, ToggleGroupPrimitive } from "@/components/ui/toggle-group";
import { FOCUS_RING } from "@/lib/a11y";
import { formatCount } from "@/lib/number";
import { TONE_INK, type Tone } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { EstimatedSerialNote } from "./estimated-serial-note";
import { type ExchangeFilter, decideCount, exchangeGroups, filterCounts } from "./exchange";
import { Group } from "./exchange-group";
import { topupAmount } from "./format";
import { Progress, TopupText } from "./mono";
import { type Leg, type SideStatus, sideStatus } from "./next-step";
import { unverifiedText } from "./next-step-text";
import type { Collections, OfferSide } from "./pick";
import { TradeReceiveAt } from "./receive-at-select";
import { StillWanted } from "./still-wanted";

export type ExchangeView = "grid" | "list";

const SIDE_STATUS: Record<SideStatus, { text: () => string; tone: Tone }> = {
  sentVerified: { text: m.offer_side_sent_verified, tone: "success" },
  verified: { text: m.offer_leg_verified, tone: "success" },
  waitingOnThem: { text: m.offer_side_waiting_them, tone: "warning" },
  differentCopy: { text: m.offer_side_different, tone: "warning" },
  youOwe: { text: m.offer_side_you_owe, tone: "progress" },
  afterYouSend: { text: m.offer_side_after_you, tone: "neutral" },
  notSent: { text: m.offer_side_not_sent, tone: "neutral" },
};

const FILTER_LABEL: Record<ExchangeFilter, () => string> = {
  all: m.offer_filter_all,
  needsYou: m.offer_filter_needs_you,
  waiting: m.offer_leg_waiting_short,
  verified: m.offer_leg_verified,
};

export type ExchangeState = {
  filter: ExchangeFilter;
  setFilter: (filter: ExchangeFilter) => void;
  find: string;
  setFind: (find: string) => void;
  view: ExchangeView;
  setView: (view: ExchangeView) => void;
  side: OfferSide;
  setSide: (side: OfferSide) => void;
  selectedId: number | null;
  onSelect: (leg: Leg, event: MouseEvent<HTMLButtonElement>) => void;
};

function FilterChips({
  legs,
  ended,
  state,
  className,
}: {
  legs: Leg[];
  ended: boolean;
  state: ExchangeState;
  className?: string;
}) {
  const counts = filterCounts(legs, ended);
  return (
    <ToggleGroupPrimitive
      value={[state.filter]}
      onValueChange={([next]: ExchangeFilter[]) => {
        if (next) state.setFilter(next);
      }}
      aria-label={m.offer_filter_label()}
      data-overflow-ok
      className={cn("flex min-w-0 gap-1.5 overflow-x-auto", className)}
    >
      {(Object.keys(FILTER_LABEL) as ExchangeFilter[]).map((filter) => (
        <TogglePrimitive
          key={filter}
          value={filter}
          render={
            <Button
              variant={state.filter === filter ? "default" : "outline"}
              size="sm"
              className="shrink-0 rounded-full"
            />
          }
        >
          {FILTER_LABEL[filter]()}
          <span className="text-xs">{counts[filter]}</span>
        </TogglePrimitive>
      ))}
    </ToggleGroupPrimitive>
  );
}

function Toolbar({ state }: { state: ExchangeState }) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <InputGroup className="min-w-0 flex-1 basis-48">
        <InputGroupInput
          size="sm"
          type="search"
          aria-label={m.offer_exchange_find()}
          placeholder={m.offer_exchange_find()}
          value={state.find}
          onChange={(event) => state.setFind(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || state.find === "") return;
            event.preventDefault();
            state.setFind("");
          }}
        />
        <InputGroupAddon>
          <MagnifyingGlassIcon />
        </InputGroupAddon>
        {state.find !== "" ? (
          <InputGroupAddon align="inline-end">
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label={m.chat_search_clear()}
              onClick={() => state.setFind("")}
            >
              <XIcon />
            </Button>
          </InputGroupAddon>
        ) : null}
      </InputGroup>
      <ToggleGroup
        variant="outline"
        size="sm"
        aria-label={m.offer_exchange_view()}
        value={[state.view]}
        onValueChange={([next]) => {
          if (next === "grid" || next === "list") state.setView(next);
        }}
      >
        <ToggleGroupItem value="grid" aria-label={m.offer_view_grid()}>
          <GridFourIcon />
        </ToggleGroupItem>
        <ToggleGroupItem value="list" aria-label={m.offer_view_list()}>
          <ListIcon />
        </ToggleGroupItem>
      </ToggleGroup>
    </div>
  );
}

export function TradeExchange({
  trade,
  collections,
  state,
  ref,
  headingRef,
}: {
  trade: TradeView;
  collections: Collections;
  state: ExchangeState;
  ref?: Ref<HTMLElement>;
  headingRef: RefObject<HTMLHeadingElement | null>;
}) {
  const titleId = useId();
  const ended = trade.status !== "in_progress";
  const topupIn = trade.topup ? (trade.topup.payer === "you" ? "give" : "get") : null;
  const moved = (key: OfferSide, legs: Leg[]) =>
    ended &&
    (legs.some((leg) => leg.state === "verified") ||
      (topupIn === key && trade.status === "completed"));
  const giveLegs = trade.legs.filter((leg) => leg.fromYou);
  const getLegs = trade.legs.filter((leg) => !leg.fromYou);
  const sides = [
    {
      key: "get" as const,
      title: moved("get", getLegs) ? m.offer_trade_you_got() : m.offer_side_get(),
      legs: getLegs,
    },
    {
      key: "give" as const,
      title: moved("give", giveLegs) ? m.offer_trade_you_gave() : m.offer_side_give(),
      legs: giveLegs,
    },
  ];
  const countOrAmount = (side: (typeof sides)[number]) =>
    side.legs.length === 0 && topupIn === side.key && trade.topup
      ? topupAmount(trade.topup)
      : side.legs.length;
  const toDecide = decideCount(getLegs, ended);
  const narrowed = state.filter !== "all" || state.find.trim() !== "";
  const showAll = () => {
    state.setFilter("all");
    state.setFind("");
  };
  const activeLegs = state.side === "give" ? giveLegs : getLegs;

  return (
    <section ref={ref} aria-labelledby={titleId} className="bg-card scroll-mt-18 rounded-xl border">
      <header className="flex flex-col gap-3 border-b px-4 py-3.5 sm:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2
            id={titleId}
            ref={headingRef}
            tabIndex={-1}
            className="text-sm font-semibold outline-none"
          >
            {m.offer_exchange_title()}
          </h2>
          <span className="text-muted-foreground text-xs">
            {unverifiedText(trade) ?? (
              <>
                <Progress {...trade.progress} />
                {toDecide > 0 ? (
                  <>
                    {" · "}
                    {m.offer_exchange_to_decide({ count: formatCount(toDecide) })}
                  </>
                ) : null}
              </>
            )}
          </span>
        </div>
        <FilterChips legs={trade.legs} ended={ended} state={state} className="max-sm:hidden" />
        <Toolbar state={state} />
      </header>

      <div className="sm:hidden">
        <div role="group" aria-label={m.offer_exchange_side_tabs()} className="flex border-b px-4">
          {sides.map((side) => (
            <button
              key={side.key}
              type="button"
              aria-pressed={state.side === side.key}
              onClick={() => state.setSide(side.key)}
              className={cn(
                FOCUS_RING,
                "text-muted-foreground -mb-px flex min-h-11 flex-1 flex-wrap content-center items-center justify-center gap-x-1.5 rounded-t-sm border-b-2 border-transparent text-sm font-medium",
                state.side === side.key && "text-foreground border-foreground",
              )}
            >
              {side.title}
              <span className="text-xs">{countOrAmount(side)}</span>
            </button>
          ))}
        </div>
        <FilterChips legs={activeLegs} ended={ended} state={state} className="px-4 pt-3" />
      </div>

      <div className="relative grid sm:grid-cols-2">
        {sides.map((side, index) => {
          const status = sideStatus(trade, side.key);
          const groups = exchangeGroups(side.legs, {
            ended,
            filter: state.filter,
            find: state.find,
            collections,
          });
          return (
            <div
              key={side.key}
              className={cn(
                "flex min-w-0 flex-col gap-4 px-4 pt-4 pb-5 sm:px-5",
                index === 1 && "sm:border-s",
                state.side !== side.key && "max-sm:hidden",
              )}
            >
              <div className="flex items-center justify-between gap-2 max-sm:sr-only">
                <h3 className="text-sm font-medium">
                  {side.title}{" "}
                  <span className="text-muted-foreground text-xs font-normal">
                    {countOrAmount(side)}
                  </span>
                </h3>
                {status ? (
                  <span className={cn("text-xs", TONE_INK[SIDE_STATUS[status].tone])}>
                    {SIDE_STATUS[status].text()}
                  </span>
                ) : null}
              </div>
              {side.key === "get" ? <TradeReceiveAt trade={trade} /> : null}
              {side.legs.length === 0 && topupIn !== side.key ? (
                <p className="text-muted-foreground text-sm">{m.offer_side_nothing()}</p>
              ) : groups.length === 0 && side.legs.length > 0 && narrowed ? (
                <div className="flex flex-col items-start gap-2">
                  <p className="text-muted-foreground text-sm">{m.offer_exchange_no_match()}</p>
                  <Button variant="outline" size="sm" onClick={showAll}>
                    {m.offer_exchange_show_all()}
                  </Button>
                </div>
              ) : (
                groups.map((group) => (
                  <Group
                    key={`${group.key}-${group.profile?.address ?? (group.anyCopy ? "any" : "")}`}
                    group={group}
                    ended={ended}
                    collections={collections}
                    state={state}
                  />
                ))
              )}
              {side.key === "get" ? (
                <StillWanted
                  tradeId={trade.id}
                  legs={side.legs}
                  collections={collections}
                  headingRef={headingRef}
                />
              ) : null}
              {topupIn === side.key && trade.topup ? (
                <p className={cn(TONE_INK.warning, "flex items-start gap-1.5 text-sm text-pretty")}>
                  <WarningIcon aria-hidden weight="fill" className="mt-0.5 size-4 shrink-0" />
                  <TopupText topup={trade.topup} />
                </p>
              ) : null}
            </div>
          );
        })}
        <span
          aria-hidden
          className="bg-card text-muted-foreground absolute start-1/2 top-4 -translate-x-1/2 py-1.5 max-sm:hidden rtl:translate-x-1/2"
        >
          <ArrowsLeftRightIcon className="size-4.5" />
        </span>
      </div>
      {trade.note ? (
        <blockquote className="text-muted-foreground border-t px-4 pt-3 pb-4 text-sm wrap-anywhere whitespace-pre-wrap sm:px-5">
          {trade.note}
        </blockquote>
      ) : null}
      {trade.legs.some(
        (leg) =>
          leg.state === "waiting" &&
          [leg, ...leg.substitutes].some((shown) => shown.serial !== null && shown.serialEstimated),
      ) ? (
        <div className="border-t px-4 py-3 sm:px-5">
          <EstimatedSerialNote />
        </div>
      ) : null}
    </section>
  );
}
