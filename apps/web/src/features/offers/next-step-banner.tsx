import {
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  FlagIcon,
  HandshakeIcon,
  MinusIcon,
  PaperPlaneTiltIcon,
  type Icon,
  WarningIcon,
  XIcon,
} from "@phosphor-icons/react";
import type { TradeView as Trade } from "@repo/api/schemas/offer";
import { truncateAddress } from "@repo/lib/address";
import { useHydrated } from "@tanstack/react-router";
import { useId, type ReactNode, type Ref } from "react";

import { rich } from "@/components/shared/rich-message";
import { Button } from "@/components/ui/button";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { formatCount } from "@/lib/number";
import { sentenceGap } from "@/lib/text";
import { untilLabel } from "@/lib/time";
import { TONE_EDGE, TONE_FILL, TONE_INK, type Tone } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { AnswerCancelActions, WithdrawCancel } from "./cancel-trade";
import { itemLabel, leftLabel, shortDate, topupAmount } from "./format";
import { MakeOfferButton } from "./make-offer-button";
import { AwayHint } from "./mark-received";
import { type Leg, type NextStep, type PayLine, stepTone, tradeEnd } from "./next-step";
import {
  askCancelText,
  bannerChipText,
  deadlineText,
  endedText,
  noteText,
  payText,
  yourTurnText,
  type CardFormat,
} from "./next-step-text";
import { OfferThumb } from "./offer-item";
import { partnerHandle } from "./offer-link";
import type { Collections } from "./pick";
import { StatusBadge } from "./status-badge";
import { Feedback } from "./trade-feedback";
import { askCancelState } from "./trade-menu-items";
import { TradeSteps } from "./trade-steps";
import { DecideActions, Serial } from "./wrong-copy";

const ICONS: Record<NextStep["kind"], Icon> = {
  completed: CheckIcon,
  failed: XIcon,
  cancelled: MinusIcon,
  theyAskCancel: HandshakeIcon,
  youAskCancel: HandshakeIcon,
  youDecide: WarningIcon,
  yourTurn: PaperPlaneTiltIcon,
  stuck: WarningIcon,
  theyDecide: WarningIcon,
  theirTurn: ClockIcon,
};

export const CARD_COLUMN = "col-start-2 max-[20.375rem]:col-span-2 max-[20.375rem]:col-start-1";

type View = {
  title: ReactNode;
  body: ReactNode;
  payment?: ReactNode;
  extra?: ReactNode;
  actions?: ReactNode;
};

export function NextStepBanner({
  trade,
  step,
  collections,
  name,
  needsYou,
  onCancel,
  onReport,
  onAskCancel,
  onShowNeeds,
  headingRef,
}: {
  trade: Trade;
  step: NextStep;
  collections: Collections;
  name: string;
  needsYou: number;
  onCancel: () => void;
  onReport: () => void;
  onAskCancel: () => void;
  onShowNeeds: () => void;
  headingRef: Ref<HTMLHeadingElement>;
}) {
  const hydrated = useHydrated();
  const now = useMinuteClock();
  const format: CardFormat = {
    left: (iso) => leftLabel(iso, now),
    date: shortDate,
    until: untilLabel,
  };
  const titleId = useId();
  const tone: Tone = stepTone(step);
  const StepIcon = ICONS[step.kind];
  const label = (leg: Leg) => itemLabel(leg, collections);
  const { identity } = trade.partner;
  const handle = partnerHandle(identity);
  const reportButton = (
    <Button variant="outline" size="sm" onClick={onReport}>
      <FlagIcon />
      {m.offer_report_problem()}
    </Button>
  );

  const paymentText = (pay: PayLine | null) =>
    pay && trade.topup ? payText(pay, { name, amount: topupAmount(trade.topup) }) : null;

  const view = ((): View => {
    switch (step.kind) {
      case "completed":
        if (step.confirmed) {
          return { title: m.offer_next_completed(), body: m.offer_next_completed_confirmed() };
        }
        return step.canRate
          ? {
              title: m.offer_next_completed(),
              body: m.offer_rating_private(),
              extra: <Feedback trade={trade} name={name} />,
            }
          : { title: m.offer_next_completed_closed(), body: m.offer_rating_closed() };
      case "failed":
        return {
          title: m.offer_next_failed(),
          body: endedText(trade, name),
          extra: step.canRate ? <Feedback trade={trade} name={name} /> : null,
          actions: step.canReport ? reportButton : null,
        };
      case "cancelled":
        return {
          title: m.offer_next_cancelled(),
          body: endedText(trade, name),
          payment:
            step.reportUntil && hydrated
              ? m.offer_cancelled_money({ name, date: shortDate(step.reportUntil) })
              : null,
          actions:
            handle || step.reportUntil ? (
              <>
                {handle ? (
                  <MakeOfferButton
                    label={m.offer_make_new()}
                    start={{ handle, to: { conversation: trade.conversationId } }}
                  />
                ) : null}
                {step.reportUntil ? reportButton : null}
              </>
            ) : null,
        };
      case "theyAskCancel":
        return {
          ...askCancelText(step.kind, name),
          actions: (
            <span className="contents max-sm:hidden">
              <AnswerCancelActions trade={trade} />
            </span>
          ),
        };
      case "youAskCancel":
        return { ...askCancelText(step.kind, name), actions: <WithdrawCancel trade={trade} /> };
      case "youDecide": {
        const sent = (
          <Serial
            serial={step.copy.serial}
            estimated={step.copy.serialEstimated}
            reprint={step.copy.reprint}
          />
        );
        const asked = (
          <Serial
            serial={step.leg.serial}
            estimated={step.leg.serialEstimated}
            reprint={step.leg.reprint}
          />
        );
        return {
          title: rich(m.offer_wrong_copy_they_sent, { name, sent, asked }),
          body:
            step.copy.acceptBy && hydrated
              ? m.offer_wrong_copy_accept_by({ date: untilLabel(step.copy.acceptBy) })
              : null,
          extra: (
            <CompareCopies
              leg={step.leg}
              collections={collections}
              asked={asked}
              sent={sent}
              itemName={label(step.leg)}
            />
          ),
          actions: (
            <span className="contents max-sm:hidden">
              <DecideActions trade={trade} leg={step.leg} copyId={step.copy.id} />
            </span>
          ),
        };
      }
      case "yourTurn": {
        const receiveAt = trade.partner.receiveAt;
        const { title, body } = yourTurnText(step, name, label, {
          sendTo: receiveAt ? profileName(receiveAt) : name,
          date: hydrated ? shortDate : null,
        });
        return {
          title,
          body,
          payment: paymentText(step.pay),
          extra:
            identity.address && step.body !== "dontSend" ? (
              <SendTo partner={trade.partner} />
            ) : null,
          actions: step.canCancel ? (
            <Button variant="ghost" size="sm" onClick={onCancel}>
              {m.offer_trade_cancel()}
            </Button>
          ) : null,
        };
      }
      case "stuck":
        return {
          title: m.offer_next_stuck({ objekt: label(step.leg) }),
          body: hydrated
            ? m.offer_next_stuck_body({ date: shortDate(new Date(tradeEnd(trade)).toISOString()) })
            : null,
          actions:
            askCancelState(trade) === "now" ? (
              <Button variant="outline" size="sm" onClick={onAskCancel}>
                {m.offer_cancel_ask()}
              </Button>
            ) : null,
        };
      case "theyDecide": {
        const sent = (
          <Serial
            serial={step.copy.serial}
            estimated={step.copy.serialEstimated}
            reprint={step.copy.reprint}
          />
        );
        const asked = (
          <Serial
            serial={step.leg.serial}
            estimated={step.leg.serialEstimated}
            reprint={step.leg.reprint}
          />
        );
        return {
          title: rich(m.offer_wrong_copy_you_sent, { sent, asked }),
          body: (
            <>
              {rich(m.offer_wrong_copy_giver_hint, { name, asked })}
              {step.copy.acceptBy && hydrated ? (
                <>
                  {sentenceGap()}
                  {m.offer_wrong_copy_accept_by_giver({
                    name,
                    date: untilLabel(step.copy.acceptBy),
                  })}
                </>
              ) : null}
            </>
          ),
        };
      }
      case "theirTurn": {
        const payment = paymentText(step.pay);
        return {
          title: m.offer_next_their_turn({ name }),
          body: payment ? null : m.offer_next_nothing_to_do(),
          payment,
          actions: step.canReport ? reportButton : null,
        };
      }
    }
  })();

  const deadline = hydrated ? deadlineText(step.deadline, format) : null;
  const notes = "notes" in step ? step.notes : [];

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "overflow-hidden rounded-xl border",
        tone === "neutral" ? "bg-card" : TONE_FILL[tone],
        TONE_EDGE[tone],
      )}
    >
      <div
        className={cn(
          "grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[auto_auto_1fr] gap-x-4 p-4 sm:grid-rows-[auto_1fr] sm:p-5",
          deadline && "sm:grid-cols-[auto_minmax(0,1fr)_auto]",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "col-start-1 row-span-3 row-start-1 grid size-11 shrink-0 place-items-center rounded-lg max-[20.375rem]:row-span-1 max-[20.375rem]:mb-4 sm:row-span-2",
            TONE_FILL[tone],
            TONE_INK[tone],
          )}
        >
          <StepIcon weight="bold" className="size-5.5" />
        </span>
        <div className={cn(CARD_COLUMN, "flex flex-col")}>
          <StatusBadge tone={tone} className="self-start bg-transparent dark:bg-transparent">
            {bannerChipText(step)}
          </StatusBadge>
        </div>
        {deadline ? (
          <div
            className={cn(
              CARD_COLUMN,
              "mt-1.5 flex flex-wrap items-baseline gap-x-1 text-sm sm:col-start-3 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:min-w-36 sm:flex-col sm:flex-nowrap sm:items-stretch sm:gap-0.5 sm:self-start sm:text-end",
            )}
          >
            <span className="text-muted-foreground sm:text-xs">{deadline.label}</span>
            <span className={cn("font-semibold sm:text-xl sm:tabular-nums", TONE_INK[tone])}>
              {deadline.value}
            </span>
            {deadline.note ? (
              <span className="text-muted-foreground max-sm:before:content-['·_'] sm:ms-auto sm:max-w-52 sm:text-xs">
                {deadline.note}
              </span>
            ) : null}
          </div>
        ) : null}
        <div className={cn(CARD_COLUMN, "mt-1.5 flex min-w-0 flex-col gap-1.5")}>
          <h1
            id={titleId}
            ref={headingRef}
            tabIndex={-1}
            className="text-lg leading-snug font-semibold text-pretty wrap-anywhere outline-none sm:text-xl"
          >
            {view.title}
          </h1>
          {view.body ? (
            <p className="text-muted-foreground text-sm text-pretty wrap-anywhere">{view.body}</p>
          ) : null}
          {view.payment ? (
            <p className="text-sm text-pretty wrap-anywhere">{view.payment}</p>
          ) : null}
          {notes.map((note) => (
            <p
              key={note.kind}
              className="text-warning-foreground flex items-start gap-1.5 text-xs text-pretty"
            >
              <WarningIcon aria-hidden weight="fill" className="mt-px size-3.5 shrink-0" />
              {noteText(note, { name, objekt: label(note.leg), until: format.until })}
            </p>
          ))}
          {notes.map((note) =>
            note.kind === "theirAway" ? (
              <AwayHint
                key={note.leg.id}
                conversationId={trade.conversationId}
                leg={note.leg}
                objekt={label(note.leg)}
              />
            ) : null,
          )}
          {view.extra ? <div className="mt-2">{view.extra}</div> : null}
          {view.actions || needsYou > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {needsYou > 0 ? (
                <Button variant="outline" size="sm" onClick={onShowNeeds}>
                  {needsYou === 1
                    ? m.offer_show_needs_you_one()
                    : m.offer_show_needs_you({ count: formatCount(needsYou) })}
                </Button>
              ) : null}
              {view.actions}
            </div>
          ) : null}
        </div>
      </div>
      <TradeSteps
        trade={trade}
        tone={tone}
        className={cn("border-t px-4 pt-3.5 pb-4 sm:px-5", TONE_EDGE[tone])}
      />
    </section>
  );
}

const profileName = (profile: { address: string | null; nickname: string | null }) =>
  profile.nickname ?? (profile.address ? truncateAddress(profile.address) : "");

function SendTo({ partner: { identity, receiveAt } }: { partner: Trade["partner"] }) {
  const strong = (text: string) => <span className="font-medium">{text}</span>;
  return (
    <div className="bg-background/60 flex flex-wrap items-baseline gap-x-3 gap-y-1 rounded-lg border px-3 py-2.5">
      <span className="text-muted-foreground text-xs">{m.offer_send_to()}</span>
      <span className="flex min-w-0 flex-1 basis-36 flex-col text-sm wrap-anywhere">
        <span>
          {rich(m.offer_send_in_cosmo, { name: strong(profileName(receiveAt ?? identity)) })}
        </span>
        {(receiveAt ? [] : identity.also).map((profile) => (
          <span key={profile.address} className="text-muted-foreground">
            {rich(m.offer_send_or, { name: strong(profileName(profile)) })}
          </span>
        ))}
      </span>
    </div>
  );
}

function CompareCopies({
  leg,
  collections,
  asked,
  sent,
  itemName,
}: {
  leg: Leg;
  collections: Collections;
  asked: ReactNode;
  sent: ReactNode;
  itemName: string;
}) {
  const thumb = (className?: string) => (
    <OfferThumb
      slug={leg.collectionSlug}
      collection={collections[leg.collectionSlug]}
      className={cn("w-11", className)}
    />
  );
  return (
    <div className="flex items-center gap-3.5" aria-label={itemName} role="group">
      <div className="flex items-center gap-2.5">
        {thumb("opacity-55")}
        <span className="text-muted-foreground flex flex-col text-xs">
          {m.offer_copy_asked()}
          <span className="text-foreground font-mono text-sm">{asked}</span>
        </span>
      </div>
      <ArrowRightIcon
        aria-hidden
        className="text-muted-foreground size-4.5 shrink-0 rtl:rotate-180"
      />
      <div className="flex items-center gap-2.5">
        {thumb()}
        <span className="text-muted-foreground flex flex-col text-xs">
          {m.offer_copy_sent()}
          <span className="text-warning-foreground font-mono text-sm font-semibold">{sent}</span>
        </span>
      </div>
    </div>
  );
}
