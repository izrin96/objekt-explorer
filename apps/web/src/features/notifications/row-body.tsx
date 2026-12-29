import { Fragment, type ReactNode } from "react";

import { collectionName } from "@/features/objekt/collection-name";
import { progressText } from "@/features/offers/format";
import { joinList } from "@/lib/text";
import { formatTimestamp, relativeTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { PARTNER_TOKEN } from "./headline";
import { ACTION_LABEL } from "./row-text";
import type { RowAction } from "./sections";
import type { Collections } from "./stack";

export type RowVariant = "popover" | "sheet";

function UnreadMark() {
  return (
    <span className="absolute start-2 top-5 flex size-1.5">
      <span className="bg-accent-solid size-full rounded-full" />
      <span className="sr-only">{m.notification_unread()}</span>
    </span>
  );
}

export function ItemTime({ createdAt, now }: { createdAt: string; now: number }) {
  return (
    <time
      dateTime={createdAt}
      title={formatTimestamp(new Date(createdAt))}
      className="text-muted-foreground shrink-0 pt-0.5 text-xs whitespace-nowrap tabular-nums"
    >
      {relativeTime(new Date(createdAt).getTime(), now, "year", "narrow")}
    </time>
  );
}

export function Headline({
  text,
  partner,
  unread,
}: {
  text: string;
  partner: string;
  unread: boolean;
}) {
  return (
    <span
      className={cn(
        "text-sm text-pretty break-words",
        unread ? "text-foreground" : "text-muted-foreground",
      )}
    >
      {text.split(PARTNER_TOKEN).map((part, index) => (
        <Fragment key={index}>
          {index > 0 && (
            <strong
              className={cn("font-semibold", unread ? "text-foreground" : "text-foreground/80")}
            >
              {partner}
            </strong>
          )}
          {part}
        </Fragment>
      ))}
    </span>
  );
}

export function ObjektLine({
  slugs,
  collections,
}: {
  slugs: readonly string[];
  collections: Collections;
}) {
  if (slugs.length === 0) return null;
  return (
    <span className="text-muted-foreground truncate text-xs">
      {joinList(
        slugs.map((slug) => collectionName(slug, collections[slug])),
        "compact",
      )}
    </span>
  );
}

export function Progress({ verified, total }: { verified: number; total: number }) {
  return (
    <span className="flex items-center gap-1.5" title={progressText(verified, total)}>
      <span aria-hidden className="flex gap-0.5">
        {Array.from({ length: total }, (_, at) => (
          <span
            key={at}
            className={cn("h-1 w-3.5 rounded-full", at < verified ? "bg-foreground" : "bg-muted")}
          />
        ))}
      </span>
      <span className="text-muted-foreground text-xs">
        {m.offer_trade_step_progress({ verified, total })}
      </span>
    </span>
  );
}

export function RefChip({ children }: { children: ReactNode }) {
  return (
    <span className="text-foreground/80 rounded border px-1 font-mono text-xs leading-4">
      {children}
    </span>
  );
}

export function ActionLabel({ action, primary }: { action: RowAction; primary: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-md border px-2 text-xs font-medium whitespace-nowrap",
        primary ? "bg-foreground text-background border-foreground" : "text-foreground",
      )}
    >
      {ACTION_LABEL[action]()}
    </span>
  );
}

export function RowBody({
  lead,
  headline,
  objekts,
  meta,
  action,
  createdAt,
  now,
  unread,
  variant,
}: {
  lead: ReactNode;
  headline: ReactNode;
  objekts?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  createdAt: string;
  now: number;
  unread: boolean;
  variant: RowVariant;
}) {
  return (
    <>
      {unread ? <UnreadMark /> : null}
      {lead}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        {headline}
        {objekts}
        {meta || (action && variant === "popover") ? (
          <span className="flex flex-wrap items-center gap-2">
            {meta}
            {variant === "popover" && action ? <span className="ms-auto">{action}</span> : null}
          </span>
        ) : null}
        {variant === "sheet" && action ? <span className="mt-1">{action}</span> : null}
      </span>
      <ItemTime createdAt={createdAt} now={now} />
    </>
  );
}
