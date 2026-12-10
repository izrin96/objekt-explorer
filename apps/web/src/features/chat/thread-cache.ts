import type { Outputs } from "@repo/api";
import { UNSEND_WINDOW_MINUTES, unsentMessage, unsentQuote } from "@repo/api/schemas/chat";
import type { OfferView } from "@repo/api/schemas/offer";
import type { InfiniteData } from "@tanstack/react-query";

export type ThreadPage = Outputs["chat"]["thread"];
export type ThreadData = InfiniteData<ThreadPage, number | undefined>;
type Incoming = Pick<ThreadPage, "messages" | "collections"> & {
  conversation?: ThreadPage["conversation"];
};

export function seedThread(page: ThreadPage): ThreadData {
  return { pages: [page], pageParams: [undefined] };
}

export function threadPartner(data: ThreadData) {
  return data.pages[0]?.conversation.partner;
}

export function threadMessages(data: ThreadData) {
  return data.pages.toReversed().flatMap((page) => page.messages);
}

export function newestId(data: ThreadData) {
  return data.pages[0]?.messages.at(-1)?.id ?? 0;
}

export function appendToThread(data: ThreadData, incoming: Incoming): ThreadData {
  const [first, ...rest] = data.pages;
  if (!first) return data;
  const newest = newestId(data);
  const fresh = incoming.messages.filter((message) => message.id > newest);
  if (fresh.length === 0 && !incoming.conversation) return data;

  return {
    ...data,
    pages: [
      {
        ...first,
        conversation: incoming.conversation ?? first.conversation,
        messages: [...first.messages, ...fresh],
        collections: { ...first.collections, ...incoming.collections },
      },
      ...rest,
    ],
  };
}

export function withPartnerRead(data: ThreadData, upTo: number): ThreadData {
  const [first, ...rest] = data.pages;
  if (!first || upTo <= (first.conversation.partnerReadMessageId ?? 0)) return data;
  return {
    ...data,
    pages: [
      { ...first, conversation: { ...first.conversation, partnerReadMessageId: upTo } },
      ...rest,
    ],
  };
}

export function mergeCollections(data: ThreadData) {
  return Object.assign(
    {},
    ...data.pages.map((page) => page.collections),
  ) as ThreadPage["collections"];
}

export function liveOfferIds(data: ThreadData) {
  const ids = threadMessages(data).flatMap(({ offer }) =>
    offer && (offer.status === "open" || offer.tradeStatus === "in_progress") ? [offer.id] : [],
  );
  return [...new Set(ids)];
}

type OfferViews = { offers: OfferView[]; collections: ThreadPage["collections"] };

export function patchOffers(data: ThreadData, views: OfferViews): ThreadData {
  const fresh = new Map(views.offers.map((offer) => [offer.id, offer]));
  if (fresh.size === 0) return data;
  return {
    ...data,
    pages: data.pages.map((page, i) =>
      Object.assign({}, page, {
        messages: page.messages.map((message) => {
          const offer = message.offer ? fresh.get(message.offer.id) : undefined;
          return offer ? Object.assign({}, message, { offer }) : message;
        }),
        collections: i === 0 ? { ...page.collections, ...views.collections } : page.collections,
      }),
    ),
  };
}

export function markUnsent(data: ThreadData, ids: ReadonlySet<number>): ThreadData {
  type Message = ThreadPage["messages"][number];
  const held = (message: Message) => ids.has(message.id) && !message.unsent;
  const quoting = (message: Message) =>
    message.replyTo?.state === "shown" && ids.has(message.replyTo.id);
  const touched = (message: Message) => held(message) || quoting(message);
  if (!data.pages.some((page) => page.messages.some(touched))) return data;
  return {
    ...data,
    pages: data.pages.map((page) =>
      page.messages.some(touched)
        ? Object.assign({}, page, {
            messages: page.messages.map((message) =>
              held(message)
                ? unsentMessage(message)
                : quoting(message)
                  ? { ...message, replyTo: unsentQuote(message.replyTo!) }
                  : message,
            ),
          })
        : page,
    ),
  };
}

export function canUnsend(
  message: Pick<ThreadPage["messages"][number], "mine" | "unsent" | "offer" | "createdAt">,
  now: number,
) {
  return (
    message.mine &&
    !message.unsent &&
    !message.offer &&
    Date.parse(message.createdAt) + UNSEND_WINDOW_MINUTES * 60_000 > now
  );
}

export function seenMessageId(
  messages: Pick<ThreadPage["messages"][number], "id" | "mine">[],
  partnerReadMessageId: number | null,
) {
  if (partnerReadMessageId === null) return null;
  return (
    messages.findLast((message) => message.mine && message.id <= partnerReadMessageId)?.id ?? null
  );
}

export function unsentIds(page: Pick<ThreadPage, "messages">) {
  return new Set(
    page.messages.flatMap((message) => [
      ...(message.unsent ? [message.id] : []),
      ...(message.replyTo?.state === "unsent" ? [message.replyTo.id] : []),
    ]),
  );
}

export function latestOfferId(messages: ThreadPage["messages"]) {
  return messages.findLast((message) => message.offer)?.offer?.id ?? null;
}

const CATCH_UP_FIRST_MS = 1000;
const CATCH_UP_MAX_MS = 30_000;

export function catchUpDelay(attempt: number) {
  return Math.min(CATCH_UP_FIRST_MS * 2 ** attempt, CATCH_UP_MAX_MS);
}
