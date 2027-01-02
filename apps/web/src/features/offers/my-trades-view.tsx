import { ArrowClockwiseIcon, HandshakeIcon, WarningIcon } from "@phosphor-icons/react";
import { MINE_HISTORIES, type MineHistory, type MineRow } from "@repo/api/schemas/offer";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { keepPreviousData, useInfiniteQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { type ReactNode, type Ref, useId, useRef, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { EmptyState } from "@/components/shared/empty-state";
import { InfiniteSentinel } from "@/components/shared/infinite-sentinel";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TogglePrimitive } from "@/components/ui/toggle";
import { ToggleGroupPrimitive } from "@/components/ui/toggle-group";
import { relativeTime } from "@/lib/time";
import { statusTone } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { dealTone, mineChipText } from "./deal-text";
import { mineStatusText, offerNo, tradeNo } from "./format";
import { Mono } from "./mono";
import { OfferSummary } from "./offer-summary";
import { ProgressRing } from "./progress-ring";
import { mineOptions } from "./queries";
import { StatusBadge } from "./status-badge";

type Collections = Readonly<Record<string, ValidObjekt | undefined>>;

const HISTORY_LABEL: Record<MineHistory, () => string> = {
  all: m.offer_filter_all,
  trades: m.notification_tab_trades,
  offers: m.notification_pref_offer,
};

export function MyTradesView({ history }: { history: MineHistory }) {
  const navigate = useNavigate();
  const chips = useRef<HTMLDivElement>(null);
  const query = useInfiniteQuery({ ...mineOptions(history), placeholderData: keepPreviousData });
  const first = query.data?.pages[0];
  // each choice has its own cache entry: the groups come from the newest answer, so they stay put
  const [head, setHead] = useState(first);
  if (first && first !== head && (!head || first.now >= head.now)) setHead(first);

  if (!head) {
    if (!query.isError) return <MyTradesSkeleton />;
    return (
      <EmptyState
        icon={WarningIcon}
        title={m.common_error_loading_data()}
        action={<RetryButton onClick={() => void query.refetch()} />}
      />
    );
  }

  const groups = head.groups ?? { needsYou: [], waiting: [], inProgress: [] };
  const pages = query.data?.pages ?? [];
  const rows = pages.flatMap((page) => page.history.items);
  const collections: Collections = Object.assign(
    {},
    head.collections,
    ...pages.map((page) => page.collections),
  );
  const now = new Date(head.now).getTime();
  const busy = query.isPlaceholderData;
  const failed = query.isError && !query.data;
  const none = rows.length === 0 && !busy && !failed;

  if (
    history === "all" &&
    none &&
    groups.needsYou.length + groups.waiting.length + groups.inProgress.length === 0
  ) {
    return (
      <EmptyState
        icon={HandshakeIcon}
        title={m.offer_mine_empty()}
        hint={m.offer_mine_empty_hint()}
        action={
          <Button variant="outline" size="sm" render={<Link to="/trade" />}>
            {m.trade_tab_browse()}
          </Button>
        }
      />
    );
  }

  const emptyText =
    none && history !== "all"
      ? history === "trades"
        ? m.offer_history_no_trades()
        : m.offer_history_no_offers()
      : null;

  const pick = (next: MineHistory) =>
    void navigate({
      to: "/trade/mine",
      search: next === "all" ? {} : { history: next },
      replace: true,
      resetScroll: false,
    });

  const sections = [
    { key: "needs", title: m.offer_mine_needs_you(), rows: groups.needsYou },
    { key: "waiting", title: m.offer_mine_waiting(), rows: groups.waiting },
    { key: "progress", title: m.offer_mine_in_progress(), rows: groups.inProgress },
  ];

  return (
    <div className="flex flex-col gap-6">
      {sections.map((section) => (
        <MineSection
          key={section.key}
          title={section.title}
          rows={section.rows}
          count={section.rows.length}
          collections={collections}
          now={now}
        />
      ))}
      <MineSection
        title={m.offer_mine_history()}
        rows={rows}
        count={none && history === "all" ? 0 : undefined}
        collections={collections}
        now={now}
        busy={busy}
      >
        {history !== "all" || rows.length > 0 || busy || failed ? (
          <HistoryChips ref={chips} history={history} onPick={pick} />
        ) : null}
        {failed ? (
          <div role="alert" className="flex flex-col items-start gap-2">
            <p className="text-muted-foreground text-sm">{m.common_error_loading_data()}</p>
            <RetryButton
              onClick={() => {
                // this button goes while the rows are read again
                chips.current?.querySelector<HTMLElement>("[aria-pressed=true]")?.focus();
                void query.refetch();
              }}
            />
          </div>
        ) : null}
        {/* always mounted, so a screen reader hears the text arrive */}
        <p role="status" className={emptyText ? "text-muted-foreground text-sm" : "sr-only"}>
          {emptyText}
        </p>
        {emptyText ? (
          <Button
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => {
              // this button goes with the empty line
              chips.current?.querySelector("button")?.focus();
              pick("all");
            }}
          >
            {m.offer_exchange_show_all()}
          </Button>
        ) : null}
      </MineSection>
      <InfiniteSentinel
        label={m.infinite_query_load_more_aria()}
        hasNextPage={!busy && query.hasNextPage}
        isFetchingNextPage={query.isFetchingNextPage}
        isError={query.isFetchNextPageError}
        fetchNextPage={() => void query.fetchNextPage()}
      />
    </div>
  );
}

function RetryButton({ onClick }: { onClick: () => void }) {
  return (
    <Button variant="outline" size="sm" onClick={onClick}>
      <ArrowClockwiseIcon />
      {m.common_error_retry()}
    </Button>
  );
}

function HistoryChips({
  ref,
  history,
  onPick,
}: {
  ref: Ref<HTMLDivElement>;
  history: MineHistory;
  onPick: (history: MineHistory) => void;
}) {
  return (
    <ToggleGroupPrimitive
      ref={ref}
      value={[history]}
      // pressing the active chip again would empty the group; one choice is always picked
      onValueChange={([next]: MineHistory[]) => {
        if (next) onPick(next);
      }}
      aria-label={m.chat_show_label()}
      className="flex flex-wrap gap-1.5"
    >
      {MINE_HISTORIES.map((key) => (
        <TogglePrimitive
          key={key}
          value={key}
          render={
            <Button
              variant={history === key ? "default" : "outline"}
              size="sm"
              className="rounded-full"
            />
          }
        >
          {HISTORY_LABEL[key]()}
        </TogglePrimitive>
      ))}
    </ToggleGroupPrimitive>
  );
}

function MineSection({
  title,
  rows,
  count,
  collections,
  now,
  busy,
  children,
}: {
  title: string;
  rows: MineRow[];
  count?: number;
  collections: Collections;
  now: number;
  busy?: boolean;
  children?: ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
        {title}
        {count === undefined ? null : (
          <span className="text-muted-foreground text-xs font-normal">{count}</span>
        )}
      </h2>
      {children}
      {rows.length === 0 ? null : (
        <ul
          aria-busy={busy}
          className={cn("flex flex-col divide-y rounded-lg border", busy && "opacity-60")}
        >
          {rows.map((row) => (
            <li key={`${row.kind}:${row.id}`}>
              <MineRowLink row={row} collections={collections} now={now} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

const rowClass =
  "hover:bg-secondary/60 focus-visible:ring-ring flex items-start gap-3 px-4 py-3 outline-none focus-visible:ring-2 focus-visible:ring-inset sm:items-center";

function MineRowLink({
  row,
  collections,
  now,
}: {
  row: MineRow;
  collections: Collections;
  now: number;
}) {
  const { partner } = row;
  const name = partner.identity.name;
  const body = (
    <>
      <PersonAvatar name={name} image={partner.user.image} className="size-9 shrink-0" />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2">
          <span className="min-w-0 font-medium wrap-anywhere">{name}</span>
          <span className="order-1 ms-auto flex min-w-0 items-center gap-2 sm:order-3">
            {row.status === "in_progress" && row.progress && row.progress.total > 0 ? (
              <ProgressRing verified={row.progress.verified} total={row.progress.total} />
            ) : null}
            <RowChip row={row} now={now} />
          </span>
          <span aria-hidden className="order-2 basis-full sm:hidden" />
          <Mono className="text-muted-foreground order-3 text-xs sm:order-1">
            {row.kind === "trade" ? tradeNo(row.id) : offerNo(row.id)}
          </Mono>
          <time dateTime={row.at} className="text-muted-foreground order-3 text-xs sm:order-1">
            {relativeTime(new Date(row.at).getTime(), now)}
          </time>
        </span>
        <OfferSummary
          offer={row}
          collections={collections}
          className="flex-col text-sm sm:flex-row"
        />
      </span>
    </>
  );

  return row.kind === "trade" ? (
    <Link to="/trade/mine/$tradeId" params={{ tradeId: String(row.id) }} className={rowClass}>
      {body}
    </Link>
  ) : (
    <Link to="/messages/$id" params={{ id: String(row.conversationId) }} className={rowClass}>
      {body}
    </Link>
  );
}

/** A server from before `deal` sends none: the row keeps its status. */
function RowChip({ row, now }: { row: MineRow; now: number }) {
  const className =
    "h-auto min-h-5.5 min-w-0 shrink text-balance whitespace-normal [word-break:auto-phrase] sm:min-h-4.5";
  if (row.deal) {
    return (
      <StatusBadge tone={dealTone(row.deal)} className={className}>
        {mineChipText(row.deal, now)}
      </StatusBadge>
    );
  }
  return row.yourTurn ? (
    <Badge variant="secondary" className={className}>
      {mineStatusText(row)}
    </Badge>
  ) : (
    <StatusBadge tone={statusTone(row.status)} className={className}>
      {mineStatusText(row)}
    </StatusBadge>
  );
}

export function MyTradesSkeleton() {
  const title = (text: string) => (
    <h2 className="flex items-center gap-x-2 text-sm font-medium">
      {text}
      <Skeleton className="h-3 w-16" />
    </h2>
  );
  return (
    <div className="flex flex-col gap-6">
      <PendingStatus />
      <section className="flex flex-col gap-2">
        {title(m.offer_mine_needs_you())}
        <div className="flex flex-col divide-y rounded-lg border">
          {Array.from({ length: 4 }, (_, row) => (
            <div key={row} className="flex items-start gap-3 px-4 py-3 sm:items-center">
              <Skeleton className="size-9 shrink-0 rounded-full" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex h-6 items-center justify-between gap-2">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-5 w-20" />
                </div>
                <Skeleton className="my-0.5 h-3 w-28 sm:hidden" />
                <Skeleton className="my-1 h-3 w-48 max-w-full" />
              </div>
            </div>
          ))}
        </div>
      </section>
      {title(m.offer_mine_waiting())}
      {title(m.offer_mine_in_progress())}
      {title(m.offer_mine_history())}
    </div>
  );
}
