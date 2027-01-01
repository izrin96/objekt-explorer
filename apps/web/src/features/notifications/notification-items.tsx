import { CaretDownIcon } from "@phosphor-icons/react";
import type { NoteEvent, Notification } from "@repo/api/schemas/notification";
import { Link, linkOptions } from "@tanstack/react-router";
import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { collectionName } from "@/features/objekt/collection-name";
import {
  offerNo,
  offerNotificationText,
  tradeNo,
  tradeNotificationText,
} from "@/features/offers/format";
import { nicknameParam } from "@/lib/address";
import { untilLabel } from "@/lib/time";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { alertLink } from "./alert-link";
import { PARTNER_TOKEN } from "./headline";
import {
  ActionLabel,
  Headline,
  ItemTime,
  ObjektLine,
  Progress,
  RefChip,
  RowBody,
  type RowVariant,
} from "./row-body";
import { NotificationStack, PartnerAvatar, ToneTile } from "./row-lead";
import {
  alertReasonLabel,
  alertText,
  expiryText,
  type ListNotification,
  otherSlugs,
  sanctionText,
  sinceReadLabel,
  updatesLabel,
} from "./row-text";
import { rowAction } from "./sections";
import { type Collections, sameSlugs, shownSlugs } from "./stack";
import { notificationTone } from "./tone";
import { TONE_FRAME } from "./tone-frame";

const ROW =
  "hover:bg-accent focus-visible:bg-accent focus-visible:ring-ring relative flex items-start gap-3 py-2.5 ps-5 pe-4 outline-none focus-visible:ring-2 focus-visible:ring-inset";

type OfferNotification = Extract<Notification, { type: "offer" | "trade" }>;
type SanctionNotification = Extract<Notification, { type: "sanction" }>;
type ExpiryNotification = Extract<Notification, { type: "cosmo_session_expiry" }>;

type RowProps<N> = {
  notification: N;
  collections: Collections;
  now: number;
  onOpen: () => void;
  variant: RowVariant;
};

const rowTone = (unread: boolean) => (unread ? "bg-muted/60" : undefined);
const rowClass = (unread: boolean, variant: RowVariant) =>
  cn(ROW, rowTone(unread), variant === "sheet" && "min-h-16");

function SanctionItem({ notification, now, onOpen, variant }: RowProps<SanctionNotification>) {
  const text = sanctionText(notification.payload, untilLabel);
  if (text === null) return null;
  const unread = notification.readAt === null;
  const { profile } = notification.payload;

  const body = (
    <RowBody
      lead={<ToneTile icon="shield" />}
      headline={
        <span className="flex flex-col gap-0.5">
          <span className="text-muted-foreground text-xs font-medium">
            {m.notification_sanction_from()}
          </span>
          <span
            className={cn(
              "text-sm text-pretty break-words",
              unread ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {text}
          </span>
        </span>
      }
      createdAt={notification.createdAt}
      now={now}
      unread={unread}
      variant={variant}
    />
  );

  if (profile) {
    return (
      <Link
        to="/@{$nickname}"
        params={{ nickname: nicknameParam(profile.address, profile.nickname) }}
        onClick={onOpen}
        className={rowClass(unread, variant)}
      >
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={onOpen}
      className={cn(rowClass(unread, variant), "w-full text-start")}
    >
      {body}
    </button>
  );
}

function ExpiryItem({ notification, now, onOpen, variant }: RowProps<ExpiryNotification>) {
  const text = expiryText(notification.payload, notification.createdAt);
  if (text === null) return null;
  const unread = notification.readAt === null;
  const tone = notificationTone(notification);

  return (
    <Link to="/account/collection-data" onClick={onOpen} className={rowClass(unread, variant)}>
      <RowBody
        lead={<ToneTile icon={tone.icon} />}
        headline={
          <span
            className={cn(
              "text-sm text-pretty break-words",
              unread ? "text-foreground" : "text-muted-foreground",
            )}
          >
            {text}
          </span>
        }
        action={<ActionLabel action="renew" primary={false} />}
        createdAt={notification.createdAt}
        now={now}
        unread={unread}
        variant={variant}
      />
    </Link>
  );
}

function eventText(note: NoteEvent, partner: string, collections: Collections) {
  return note.type === "trade"
    ? tradeNotificationText(note.payload, partner)
    : offerNotificationText(note.payload, partner, collections);
}

function OfferItem({
  notification,
  collections,
  now,
  onOpen,
  variant,
}: RowProps<OfferNotification>) {
  const [expanded, setExpanded] = useState(false);
  const earlierId = useId();
  const { payload } = notification;
  const unread = notification.readAt === null;
  const { icon } = notificationTone(notification);
  const slugs = shownSlugs(notification, collections);
  const action = rowAction(notification);
  const earlier = notification.earlier ?? [];
  const target =
    payload.tradeId !== null
      ? linkOptions({ to: "/trade/mine/$tradeId", params: { tradeId: String(payload.tradeId) } })
      : linkOptions({ to: "/messages/$id", params: { id: String(payload.conversationId) } });

  return (
    <>
      <Link {...target} onClick={onOpen} className={rowClass(unread, variant)}>
        <RowBody
          lead={
            slugs.length > 0 ? (
              <NotificationStack
                slugs={slugs}
                collections={collections}
                badge={icon}
                partner={payload.partner}
              />
            ) : (
              <PartnerAvatar partner={payload.partner} icon={icon} />
            )
          }
          headline={
            <Headline
              text={eventText(notification, PARTNER_TOKEN, collections)}
              partner={payload.partner.name}
              unread={unread}
            />
          }
          objekts={<ObjektLine slugs={payload.objekts ?? []} collections={collections} />}
          meta={
            notification.type === "trade" ? (
              <>
                <RefChip>{tradeNo(notification.payload.tradeId)}</RefChip>
                <Progress {...notification.payload.progress} />
              </>
            ) : (
              <RefChip>{offerNo(notification.payload.offerId)}</RefChip>
            )
          }
          action={action ? <ActionLabel action={action} primary={unread} /> : null}
          createdAt={notification.createdAt}
          now={now}
          unread={unread}
          variant={variant}
        />
      </Link>
      {notification.updates ? (
        <div className={cn("ps-19 pe-4 pb-1.5", rowTone(unread))}>
          <Button
            variant="ghost"
            size="xs"
            aria-expanded={expanded}
            aria-controls={earlierId}
            onClick={() => setExpanded((open) => !open)}
            className="text-muted-foreground -ms-2"
          >
            {updatesLabel(notification.updates)}
            <CaretDownIcon
              className={cn("motion-safe:transition-transform", expanded && "rotate-180")}
            />
          </Button>
          {/* mounted while closed so the toggle's aria-controls always has a target */}
          <ol id={earlierId} hidden={!expanded} className="border-s ps-3 pt-1">
            {expanded
              ? earlier.map((note) => (
                  <li key={note.id} className="flex items-start justify-between gap-3 py-1.5">
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="text-muted-foreground text-xs text-pretty">
                        {eventText(note, note.payload.partner.name, collections)}
                      </span>
                      {sameSlugs(note.payload.objekts, payload.objekts) ? null : (
                        <ObjektLine slugs={note.payload.objekts ?? []} collections={collections} />
                      )}
                      {note.type === "trade" ? <Progress {...note.payload.progress} /> : null}
                    </span>
                    <ItemTime createdAt={note.createdAt} now={now} />
                  </li>
                ))
              : null}
          </ol>
        </div>
      ) : null}
    </>
  );
}

function ListItem({ notification, collections, now, onOpen, variant }: RowProps<ListNotification>) {
  const first = notification.payload.latest[0];
  const text = alertText(notification, PARTNER_TOKEN, (slug) =>
    collectionName(slug, collections[slug]),
  );
  if (!first || text === null) return null;

  const unread = notification.readAt === null;
  const tone = notificationTone(notification);
  const slugs = shownSlugs(notification, collections);
  const others = otherSlugs(notification.payload);
  const reason = alertReasonLabel(notification);
  const sinceRead = sinceReadLabel(notification);

  return (
    <Link
      {...alertLink(notification)}
      preload={false}
      onClick={onOpen}
      className={rowClass(unread, variant)}
    >
      <RowBody
        lead={
          slugs.length > 0 ? (
            <NotificationStack
              slugs={slugs}
              collections={collections}
              frame={TONE_FRAME[tone.tone]}
            />
          ) : (
            <ToneTile icon={tone.icon} />
          )
        }
        headline={<Headline text={text} partner={first.partnerName} unread={unread} />}
        objekts={
          others.length > 0 || reason ? (
            <span className="text-muted-foreground flex min-w-0 items-baseline gap-1 text-xs">
              <ObjektLine slugs={others} collections={collections} />
              {reason ? (
                <>
                  {others.length > 0 ? (
                    <>
                      <span aria-hidden>·</span>
                      <span className="sr-only">, </span>
                    </>
                  ) : null}
                  <span className="shrink-0">{reason}</span>
                </>
              ) : null}
            </span>
          ) : null
        }
        meta={
          sinceRead ? (
            <span className="text-muted-foreground text-xs">
              <span className="sr-only">, </span>
              {sinceRead}
            </span>
          ) : undefined
        }
        createdAt={notification.createdAt}
        now={now}
        unread={unread}
        variant={variant}
      />
    </Link>
  );
}

export function NotificationRow(props: RowProps<Notification>) {
  const { notification } = props;
  switch (notification.type) {
    case "sanction":
      return <SanctionItem {...props} notification={notification} />;
    case "cosmo_session_expiry":
      return <ExpiryItem {...props} notification={notification} />;
    case "offer":
    case "trade":
      return <OfferItem {...props} notification={notification} />;
    case "want_match":
    case "have_wanted":
      return <ListItem {...props} notification={notification} />;
    default:
      return null;
  }
}
