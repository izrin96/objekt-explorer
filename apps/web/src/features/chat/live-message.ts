import type { Outputs } from "@repo/api";
import type { ChatBox, ConversationCursor, ConversationRow } from "@repo/api/schemas/chat";
import type { RealtimeEvent } from "@repo/api/schemas/realtime";
import type { InfiniteData } from "@tanstack/react-query";

import { appendToThread, newestId, type ThreadData } from "./thread-cache";

export type ChatMessageEvent = Extract<RealtimeEvent, { type: "chat_message" }>;
export type ConversationsPage = Outputs["chat"]["list"];
export type ConversationsData = InfiniteData<ConversationsPage, ConversationCursor | undefined>;

export const boxOf = (row: Pick<ConversationRow, "request" | "archived">): ChatBox =>
  row.archived ? "archived" : row.request ? "requests" : "inbox";

export type LiveAppend =
  | { kind: "appended"; data: ThreadData }
  | { kind: "duplicate" }
  | { kind: "gap" };

export function appendLiveMessage(data: ThreadData, event: ChatMessageEvent): LiveAppend {
  const first = data.pages[0];
  const newest = newestId(data);
  if (!first || event.message.id <= newest) return { kind: "duplicate" };
  if ((event.previousMessageId ?? 0) !== newest) return { kind: "gap" };
  const { request, archived, muted } = event.conversation;
  return {
    kind: "appended",
    data: appendToThread(data, {
      messages: [event.message],
      collections: event.collections,
      conversation: { ...first.conversation, request, archived, muted },
    }),
  };
}

export function dropConversation(data: ConversationsData, id: number): ConversationsData {
  if (!data.pages.some((page) => page.items.some((item) => item.id === id))) return data;
  return {
    ...data,
    pages: data.pages.map((page) =>
      page.items.some((item) => item.id === id)
        ? { ...page, items: page.items.filter((item) => item.id !== id) }
        : page,
    ),
  };
}

export function placeConversation(
  data: ConversationsData,
  row: ConversationRow,
  collections: ConversationsPage["collections"],
): ConversationsData {
  const [first, ...rest] = dropConversation(data, row.id).pages;
  if (!first) return data;
  return {
    ...data,
    pages: [
      {
        ...first,
        items: [row, ...first.items],
        collections: { ...first.collections, ...collections },
      },
      ...rest,
    ],
  };
}

export type LiveOrder = { rows: Map<number, number>; counts: number };

export const createLiveOrder = (): LiveOrder => ({ rows: new Map(), counts: 0 });

export function rowIsFresh(
  order: LiveOrder,
  lists: readonly (ConversationsData | undefined)[],
  row: ConversationRow,
) {
  if (row.last.id <= (order.rows.get(row.id) ?? 0)) return false;
  return !lists.some((data) =>
    data?.pages.some((page) =>
      page.items.some((item) => item.id === row.id && item.last.id >= row.last.id),
    ),
  );
}

export function takeLiveOrder(order: LiveOrder, event: ChatMessageEvent, rowFresh: boolean) {
  const { id } = event.message;
  if (rowFresh) order.rows.set(event.conversationId, id);
  if (id <= order.counts) return false;
  order.counts = id;
  return true;
}
