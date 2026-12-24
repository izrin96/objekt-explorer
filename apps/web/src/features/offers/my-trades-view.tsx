import { ArrowClockwiseIcon, HandshakeIcon, WarningIcon } from "@phosphor-icons/react";
import type { MineRow } from "@repo/api/schemas/offer";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useId } from "react";

import { PendingStatus } from "@/components/router/pending";
import { EmptyState } from "@/components/shared/empty-state";
import { InfiniteSentinel } from "@/components/shared/infinite-sentinel";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { relativeTime } from "@/lib/time";
import { statusTone } from "@/lib/tone";
import { m } from "@/paraglide/messages";

import { mineStatusText, offerNo, offerSummary, tradeNo } from "./format";
import { Mono } from "./mono";
import { ProgressRing } from "./progress-ring";
import { mineOptions } from "./queries";
import { StatusBadge } from "./status-badge";

type Collections = Readonly<Record<string, ValidObjekt | undefined>>;

export function MyTradesView() {
  const query = useInfiniteQuery(mineOptions());

  if (query.isPending) return <MyTradesSkeleton />;

  if (query.isError && !query.data) {
    return (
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
    );
  }

  const { pages } = query.data;
  const groups = pages[0]?.groups ?? { needsYou: [], waiting: [], inProgress: [] };
  const history = pages.flatMap((page) => page.history.items);
  const collections: Collections = Object.assign({}, ...pages.map((page) => page.collections));
  const now = new Date(pages[0]?.now ?? 0).getTime();

  if (
    groups.needsYou.length + groups.waiting.length + groups.inProgress.length + history.length ===
    0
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

  const sections = [
    { key: "needs", title: m.offer_mine_needs_you(), rows: groups.needsYou },
    { key: "waiting", title: m.offer_mine_waiting(), rows: groups.waiting },
    { key: "progress", title: m.offer_mine_in_progress(), rows: groups.inProgress },
    { key: "history", title: m.offer_mine_history(), rows: history, uncounted: true },
  ];

  return (
    <div className="flex flex-col gap-6">
      {sections.map((section) => (
        <MineSection
          key={section.key}
          title={section.title}
          rows={section.rows}
          counted={!section.uncounted}
          collections={collections}
          now={now}
        />
      ))}
      <InfiniteSentinel
        label={m.infinite_query_load_more_aria()}
        hasNextPage={query.hasNextPage}
        isFetchingNextPage={query.isFetchingNextPage}
        isError={query.isFetchNextPageError}
        fetchNextPage={() => void query.fetchNextPage()}
      />
    </div>
  );
}

function MineSection({
  title,
  rows,
  counted,
  collections,
  now,
}: {
  title: string;
  rows: MineRow[];
  counted: boolean;
  collections: Collections;
  now: number;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h2 id={headingId} className="flex flex-wrap items-baseline gap-x-2 text-sm font-medium">
        {title}
        {counted ? (
          <span className="text-muted-foreground text-xs font-normal">{rows.length}</span>
        ) : null}
        {rows.length === 0 ? (
          <span className="text-muted-foreground font-normal">· {m.offer_mine_group_empty()}</span>
        ) : null}
      </h2>
      {rows.length === 0 ? null : (
        <ul className="flex flex-col divide-y rounded-lg border">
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
          <span className="min-w-0 font-medium max-sm:flex-1 max-sm:truncate sm:break-words">
            {name}
          </span>
          <span className="order-1 ms-auto flex shrink-0 items-center gap-2 sm:order-3">
            {row.status === "in_progress" && row.progress && row.progress.total > 0 ? (
              <ProgressRing verified={row.progress.verified} total={row.progress.total} />
            ) : null}
            {row.yourTurn ? (
              <Badge variant="secondary" className="shrink-0">
                {mineStatusText(row)}
              </Badge>
            ) : (
              <StatusBadge tone={statusTone(row.status)} className="shrink-0">
                {mineStatusText(row)}
              </StatusBadge>
            )}
          </span>
          <span aria-hidden className="order-2 basis-full sm:hidden" />
          <Mono className="text-muted-foreground order-3 text-xs sm:order-1">
            {row.kind === "trade" ? tradeNo(row.id) : offerNo(row.id)}
          </Mono>
          <time dateTime={row.at} className="text-muted-foreground order-3 text-xs sm:order-1">
            {relativeTime(new Date(row.at).getTime(), now)}
          </time>
        </span>
        <span className="text-muted-foreground text-sm break-words">
          {offerSummary(row, collections)}
        </span>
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

export function MyTradesSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <PendingStatus />
      {[m.offer_mine_needs_you(), m.offer_mine_waiting(), m.offer_mine_in_progress()].map(
        (title) => (
          <h2 key={title} className="flex items-center gap-x-2 text-sm font-medium">
            {title}
            <Skeleton className="h-3 w-16" />
          </h2>
        ),
      )}
      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium">{m.offer_mine_history()}</h2>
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
    </div>
  );
}
