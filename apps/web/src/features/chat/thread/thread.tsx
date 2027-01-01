import {
  ArrowClockwiseIcon,
  ArrowDownIcon,
  ChatsCircleIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import type { ChatMessage } from "@repo/api/schemas/chat";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useHydrated, useLocation } from "@tanstack/react-router";
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { EmptyState } from "@/components/shared/empty-state";
import { InfiniteSentinel } from "@/components/shared/infinite-sentinel";
import { WidgetBoundary } from "@/components/shared/widget-boundary";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Attachment } from "@/features/chat/attachment";
import { dayLabel } from "@/features/chat/format";
import { resyncThread, threadOptions } from "@/features/chat/queries";
import { quoteOf } from "@/features/chat/reply";
import {
  canUnsend,
  latestOfferId,
  mergeCollections,
  seenMessageId,
  threadMessages,
  type ThreadPage,
} from "@/features/chat/thread-cache";
import { ObjektDrawer } from "@/features/objekt/drawer";
import { OfferCard } from "@/features/offers/offer-card";
import { partnerHandle } from "@/features/offers/offer-link";
import { takeReturn } from "@/features/offers/return-focus";
import { useOpenOffer } from "@/features/offers/use-open-offer";
import { useMinuteClock } from "@/hooks/use-minute-clock";
import { displayNickname, isSameAddress } from "@/lib/address";
import { joinSentences } from "@/lib/text";
import { m } from "@/paraglide/messages";
import { boxCards, dropDraftCard, setDraftReply, useChatDraft } from "@/stores/chat-draft";
import { clearTyping, useChatTyping } from "@/stores/chat-typing";

import { runPosition } from "./bubble-run";
import { Composer } from "./composer";
import { DealStrip } from "./deal-strip";
import { MessageItem } from "./message-item";
import { BlockedNotice, MuteNotice, PartnerDeletedNotice, RequestBar } from "./thread-banners";
import { ThreadBackBar, ThreadBackButton, ThreadHeader } from "./thread-header";
import { nearEnd, useCatchUp, useJumpToMessage, useMarkRead, useMuteEnd } from "./thread-hooks";
import {
  followsEnd,
  newDividerAt,
  newestIncomingId,
  openedUnread,
  postOfferOf,
  threadFooter,
  unreadAtOpen,
} from "./thread-view";

export function Thread({ id }: { id: number }) {
  const queryClient = useQueryClient();
  const query = useInfiniteQuery(threadOptions(id));
  useCatchUp(id);

  if (query.isPending) return <ThreadSkeleton />;

  if (!query.data) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <ThreadBackBar />
        <EmptyState
          icon={WarningIcon}
          bordered={false}
          title={m.common_error_loading_data()}
          className="flex-1"
          action={
            <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
              <ArrowClockwiseIcon />
              {m.common_error_retry()}
            </Button>
          }
        />
      </div>
    );
  }

  const conversation = query.data.pages[0]!.conversation;
  return (
    <ThreadView
      conversation={conversation}
      messages={threadMessages(query.data)}
      collections={mergeCollections(query.data)}
      olderPage={{
        has: query.hasNextPage,
        loading: query.isFetchingNextPage,
        failed: query.isFetchNextPageError,
        load: () => query.fetchNextPage().then(() => resyncThread(queryClient, id)),
        fetch: () =>
          query.fetchNextPage().then((result) => ({ failed: result.isFetchNextPageError })),
        resync: () => resyncThread(queryClient, id),
      }}
    />
  );
}

// Back restores the old scroll position: kept for a thread left further up, while one left at its end
// opens at its end, where an offer sent meanwhile stands
const leftScrolledUp = new Set<number>();

function ThreadView({
  conversation,
  messages,
  collections,
  olderPage,
}: {
  conversation: ThreadPage["conversation"];
  messages: ChatMessage[];
  collections: ThreadPage["collections"];
  olderPage: {
    has: boolean;
    loading: boolean;
    failed: boolean;
    load: () => Promise<unknown>;
    fetch: () => Promise<{ failed: boolean }>;
    resync: () => Promise<unknown>;
  };
}) {
  const { id, partner } = conversation;
  const name = partner.identity.name;
  const postOffer = postOfferOf(messages, partner.userId);
  const scroller = useRef<HTMLDivElement>(null);
  const messageBox = useRef<HTMLTextAreaElement>(null);
  const [active, setActive] = useState<ValidObjekt | null>(null);
  const stick = useRef(true);
  const scrolledTo = useRef(0);
  const handed = useChatDraft((state) => state.cards[id]);
  const [attachment, setAttachment] = useState<Attachment | null>(handed ?? null);
  const [taken, setTaken] = useState(handed);
  if (handed && handed !== taken) {
    setTaken(handed);
    setAttachment(handed);
  }
  useEffect(() => {
    if (handed) dropDraftCard(id);
  }, [handed, id]);
  useEffect(() => {
    if (attachment === null) return;
    boxCards.add(id);
    return () => {
      boxCards.delete(id);
    };
  }, [attachment, id]);
  const [atBottom, setAtBottom] = useState(true);
  const heightBeforeOlder = useRef<number | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const hydrated = useHydrated();
  const fromProfile = useLocation({ select: (location) => location.state.fromProfile });
  const startedFrom =
    hydrated && fromProfile && !isSameAddress(fromProfile, partner.identity.address)
      ? partner.identity.also.find((ref) => isSameAddress(ref.address, fromProfile))
      : undefined;
  const now = useMinuteClock();
  const openOffer = useOpenOffer();
  const { handle: cardHandle, ...postStart } = postOffer;
  const handle = partnerHandle(partner.identity, cardHandle);
  const addRef = useRef<HTMLButtonElement>(null);
  const returnedToAdd = useRef<boolean | null>(null);
  const latestOffer = latestOfferId(messages);
  const seenId = seenMessageId(messages, conversation.partnerReadMessageId);
  const typing = useChatTyping((state) => id in state.typing);
  const newestIncoming = newestIncomingId(messages);
  const [seenIncoming, setSeenIncoming] = useState(newestIncoming ?? 0);
  const [opened] = useState(() => openedUnread(messages, conversation.lastReadMessageId));
  const [dividerLost, setDividerLost] = useState(false);
  const unread = unreadAtOpen(opened);
  const dividerAt = newDividerAt(messages, opened, {
    olderPages: olderPage.has,
    lost: dividerLost,
  });
  const [jumping, setJumping] = useState(() => unread && dividerAt === undefined);
  const hasNew = !atBottom && newestIncoming !== undefined && newestIncoming > seenIncoming;

  useEffect(() => {
    clearTyping(id);
  }, [id, newestIncoming]);

  useEffect(() => {
    // `??=` makes the React Compiler skip this whole component
    if (returnedToAdd.current === null) returnedToAdd.current = takeReturn(`chat-add:${id}`);
    if (returnedToAdd.current) addRef.current?.focus();
    else if (window.matchMedia("(width < 48rem)").matches) heading.current?.focus();
  }, [id]);

  const oldest = messages[0]?.id;
  const newest = messages.at(-1);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el || heightBeforeOlder.current === null) return;
    el.scrollTop += el.scrollHeight - heightBeforeOlder.current;
    heightBeforeOlder.current = null;
  }, [oldest]);

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    if (!stick.current && !newest?.mine) return;
    el.scrollTop = el.scrollHeight;
    if (leftScrolledUp.has(id)) scrolledTo.current = el.scrollTop;
  }, [id, newest?.id, newest?.mine]);

  useEffect(() => {
    const el = scroller.current;
    const content = el?.firstElementChild;
    if (!el || !content) return;
    const observer = new ResizeObserver(() => {
      if (stick.current) el.scrollTop = el.scrollHeight;
    });
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  const markOlder = () => {
    heightBeforeOlder.current = scroller.current?.scrollHeight ?? null;
  };
  const leaveEnd = () => {
    stick.current = false;
  };
  const jump = useJumpToMessage({ id, scroller, markOlder, leaveEnd, olderPage });

  useEffect(() => {
    if (!unread) return;
    const el = scroller.current;
    const line = () => el?.querySelector<HTMLElement>("[data-new-divider]");
    const show = (divider: HTMLElement) => {
      if (!el || divider.offsetTop >= el.scrollTop) return;
      divider.scrollIntoView({ block: "start" });
      // its scroll event can read a higher scrollTop than the last one, once content has grown
      stick.current = false;
    };
    const drawn = line();
    if (drawn) {
      show(drawn);
      return;
    }
    void jump(
      { has: (message) => message.id <= opened.lastRead, selector: "[data-new-divider]" },
      { focus: false, block: "start", instant: true, quiet: true },
    ).then((found) => {
      if (!found) {
        const reached = line();
        if (reached) show(reached);
        else setDividerLost(true);
      }
      setJumping(false);
    });
  }, []);

  const footer = threadFooter(conversation);
  const composing = footer === "composer";
  const offerOpen =
    composing && handle !== null
      ? (fromAdd: boolean) =>
          openOffer(
            { handle, to: { conversation: id }, ...postStart },
            fromAdd ? `chat-add:${id}` : undefined,
          )
      : null;
  const reply = composing
    ? (message: ChatMessage) => setDraftReply(id, { id: message.id, quote: quoteOf(message) })
    : null;
  const showQuoted = (messageId: number) =>
    void jump(
      { has: (message) => message.id === messageId, selector: `[data-message-id="${messageId}"]` },
      { highlight: true },
    );

  useMarkRead(id, newestIncoming, conversation.lastReadMessageId, atBottom && !jumping, scroller);
  useMuteEnd(id, conversation.sendBlocked?.until ?? null);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ThreadHeader conversation={conversation} headingRef={heading} />
      <DealStrip
        deal={conversation.deal}
        hadOffer={conversation.hadOffer}
        name={name}
        onOffer={offerOpen && (() => offerOpen(false))}
        onShowOffer={(offerId) =>
          void jump({
            has: (message) => message.offer?.id === offerId,
            selector: `[data-offer-id="${offerId}"]`,
          })
        }
      />

      <div
        ref={scroller}
        role="log"
        aria-label={m.chat_thread_label({ name })}
        aria-busy={olderPage.loading || undefined}
        tabIndex={0}
        onScroll={(event) => {
          const el = event.currentTarget;
          const near = nearEnd(el);
          stick.current = followsEnd(stick.current, {
            near,
            top: el.scrollTop,
            lastTop: scrolledTo.current,
          });
          if (stick.current) leftScrolledUp.delete(id);
          else leftScrolledUp.add(id);
          scrolledTo.current = el.scrollTop;
          setAtBottom(near);
          if (near && newestIncoming !== undefined) setSeenIncoming(newestIncoming);
        }}
        className="focus-visible:ring-ring relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4 outline-none focus-visible:ring-2 focus-visible:ring-inset md:px-4"
      >
        <div className="flex min-h-full flex-col justify-end">
          {olderPage.has ? (
            <InfiniteSentinel
              label={m.chat_load_older()}
              direction="up"
              hasNextPage={olderPage.has}
              isFetchingNextPage={olderPage.loading}
              isError={olderPage.failed}
              fetchNextPage={() => {
                markOlder();
                void olderPage.load();
              }}
            />
          ) : null}

          {messages.length === 0 ? (
            <EmptyState
              icon={ChatsCircleIcon}
              bordered={false}
              title={m.chat_thread_empty({ name })}
              hint={joinSentences([
                startedFrom
                  ? m.chat_thread_alt_profile({
                      profile: displayNickname(startedFrom.address, startedFrom.nickname),
                      name,
                    })
                  : null,
                attachment ? m.chat_thread_empty_card() : m.chat_thread_empty_hint(),
              ])}
            />
          ) : (
            <ol className="flex flex-col gap-1">
              {messages.map((message, i) => {
                const previous = messages[i - 1];
                const next = messages[i + 1];
                const newDay =
                  hydrated &&
                  (!previous || dayLabel(previous.createdAt) !== dayLabel(message.createdAt));
                const position = runPosition(previous, message, next);
                return (
                  <Fragment key={message.id}>
                    {message.id === dividerAt ? (
                      <li data-new-divider>
                        <div
                          role="separator"
                          aria-label={m.chat_new_divider()}
                          className="flex items-center gap-3 py-2"
                        >
                          <span aria-hidden className="bg-border h-px flex-1" />
                          <span aria-hidden className="text-muted-foreground text-xs font-medium">
                            {m.chat_new_divider()}
                          </span>
                          <span aria-hidden className="bg-border h-px flex-1" />
                        </div>
                      </li>
                    ) : null}
                    {newDay ? (
                      <li className="text-muted-foreground py-2 text-center text-xs font-medium">
                        {dayLabel(message.createdAt)}
                      </li>
                    ) : null}
                    <WidgetBoundary as="li" resetKey={message}>
                      <MessageItem
                        conversationId={id}
                        message={message}
                        name={name}
                        collections={collections}
                        offerCard={
                          message.offer ? (
                            <OfferCard
                              offer={message.offer}
                              name={name}
                              collections={collections}
                              collapsed={
                                message.offer.id !== latestOffer ||
                                message.offer.status === "accepted"
                              }
                              onCounter={
                                handle === null
                                  ? undefined
                                  : (offer) =>
                                      openOffer({
                                        handle,
                                        to: { conversation: offer.conversationId },
                                        counter: offer.id,
                                      })
                              }
                              // a cancelled offer isn't read again when a newer one comes, so its
                              // own `latest` can be out of date
                              onFix={
                                handle === null || message.offer.id !== latestOffer
                                  ? undefined
                                  : (offer) =>
                                      openOffer({
                                        handle,
                                        to: { conversation: offer.conversationId },
                                        fix: offer.id,
                                      })
                              }
                              onOpen={setActive}
                            />
                          ) : null
                        }
                        position={position}
                        seen={message.id === seenId}
                        unsendable={canUnsend(message, now)}
                        replyFocus={messageBox}
                        onReply={reply}
                        onQuote={showQuoted}
                        onOpen={setActive}
                      />
                    </WidgetBoundary>
                  </Fragment>
                );
              })}
            </ol>
          )}
          {/* always rendered, so each change is announced */}
          <p role="status" className="text-muted-foreground min-h-5 px-1 text-xs italic">
            {typing ? m.chat_typing({ name }) : null}
          </p>
        </div>
      </div>

      {hasNew ? (
        <div className="relative">
          <Button
            variant="secondary"
            size="sm"
            className="absolute -top-12 left-1/2 -translate-x-1/2 shadow-md"
            onClick={() => {
              const el = scroller.current;
              if (el) el.scrollTop = el.scrollHeight;
            }}
          >
            <ArrowDownIcon />
            {m.chat_new_messages()}
          </Button>
        </div>
      ) : null}
      {conversation.request && !conversation.archived && !conversation.partnerDeleted ? (
        <RequestBar id={id} name={name} />
      ) : null}
      {footer === "deleted" ? (
        <PartnerDeletedNotice />
      ) : footer === "muted" && conversation.sendBlocked ? (
        <MuteNotice notice={conversation.sendBlocked} />
      ) : footer === "blocked" ? (
        <BlockedNotice userId={partner.userId} name={name} />
      ) : (
        <Composer
          conversationId={id}
          name={name}
          textarea={messageBox}
          cached={(messageId) => messages.find((message) => message.id === messageId)}
          empty={messages.length === 0}
          attachment={attachment}
          setAttachment={setAttachment}
          onSent={() => (stick.current = true)}
          onOffer={offerOpen && (() => offerOpen(true))}
          addRef={addRef}
          onOpen={setActive}
        />
      )}
      <ObjektDrawer objekt={active} onClose={() => setActive(null)} />
    </div>
  );
}

export function ThreadSkeleton() {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PendingStatus />
      <div className="flex items-center gap-3 border-b px-3 py-2.5 md:px-4">
        <ThreadBackButton />
        <Skeleton className="size-9 shrink-0 rounded-full" />
        <div className="flex min-w-0 flex-1 flex-col">
          <Skeleton className="my-1 h-3.5 w-32" />
          <Skeleton className="my-0.5 h-3 w-48 max-w-full" />
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col justify-end gap-3 overflow-hidden px-3 py-4 md:px-4">
        <Skeleton className="h-10 w-1/2 shrink-0 rounded-lg" />
        <Skeleton className="h-10 w-1/3 shrink-0 rounded-lg" />
        <Skeleton className="ms-auto h-10 w-2/5 shrink-0 rounded-lg" />
        <Skeleton className="h-10 w-1/3 shrink-0 rounded-lg" />
      </div>
      <div className="flex items-end gap-2 border-t p-3">
        <Skeleton className="size-9 shrink-0 rounded-lg sm:size-8" />
        <Skeleton className="h-9 flex-1 rounded-lg sm:h-8" />
        <Skeleton className="size-9 shrink-0 rounded-lg sm:size-8" />
      </div>
    </div>
  );
}
