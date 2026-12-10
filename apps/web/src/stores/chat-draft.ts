import { type ReplyQuote, unsentQuote } from "@repo/api/schemas/chat";
import { create } from "zustand";

import type { Attachment } from "@/features/chat/attachment";

export type DraftReply = { id: number; quote: ReplyQuote };

type Draft = {
  body: string;
  clientId: string | null;
  reply: DraftReply | null;
};

export const sentReplies = new Map<string, DraftReply>();

export const boxCards = new Set<number>();

export const useChatDraft = create<{
  cards: Record<number, Attachment>;
  drafts: Record<number, Draft>;
}>(() => ({ cards: {}, drafts: {} }));

const withNewSend = (drafts: Record<number, Draft>, conversationId: number) => {
  const draft = drafts[conversationId];
  return draft ? { ...drafts, [conversationId]: { ...draft, clientId: null } } : drafts;
};

export const putDraftCard = (conversationId: number, card: Attachment, keepSendId = false) =>
  useChatDraft.setState((state) => ({
    cards: { ...state.cards, [conversationId]: card },
    drafts: keepSendId ? state.drafts : withNewSend(state.drafts, conversationId),
  }));

export const dropDraftSendId = (conversationId: number) =>
  useChatDraft.setState((state) => ({ drafts: withNewSend(state.drafts, conversationId) }));

export const dropDraftCard = (conversationId: number) =>
  useChatDraft.setState((state) => {
    const { [conversationId]: _, ...cards } = state.cards;
    return { cards };
  });

const withDraft = (conversationId: number, draft: Draft | null) =>
  useChatDraft.setState((state) => {
    const { [conversationId]: _, ...rest } = state.drafts;
    return { drafts: draft === null ? rest : { ...rest, [conversationId]: draft } };
  });

const draftOf = (conversationId: number) => useChatDraft.getState().drafts[conversationId];

export const setDraftBody = (conversationId: number, body: string) => {
  const reply = draftOf(conversationId)?.reply ?? null;
  withDraft(conversationId, body === "" && reply === null ? null : { body, clientId: null, reply });
};

export const setDraftReply = (conversationId: number, reply: DraftReply | null) => {
  const body = draftOf(conversationId)?.body ?? "";
  withDraft(conversationId, body === "" && reply === null ? null : { body, clientId: null, reply });
};

export function beginSend(conversationId: number, body: string) {
  const draft = draftOf(conversationId);
  const clientId = draft?.clientId ?? crypto.randomUUID();
  const reply = draft?.reply ?? null;
  if (reply) sentReplies.set(clientId, reply);
  withDraft(conversationId, null);
  return { body, clientId, reply };
}

export function restoreDraft(
  conversationId: number,
  sent: { body: string; clientId: string; reply: DraftReply | null; card?: Attachment | null },
) {
  const current = draftOf(conversationId);
  const body = current?.body ?? "";
  const newer = current?.reply ?? null;
  const newerCard = boxCards.has(conversationId);
  withDraft(
    conversationId,
    body === "" && newer === null && !newerCard
      ? { body: sent.body, clientId: sent.clientId, reply: sent.reply }
      : {
          body: body === "" ? sent.body : sent.body === "" ? body : `${sent.body}\n${body}`,
          clientId: null,
          reply: newer ?? sent.reply,
        },
  );
  if (sent.card && !newerCard) putDraftCard(conversationId, sent.card, true);
}

export function markRepliesUnsent(ids: ReadonlySet<number>) {
  const blank = (reply: DraftReply): DraftReply =>
    ids.has(reply.id) ? { id: reply.id, quote: unsentQuote(reply.quote) } : reply;
  for (const [clientId, reply] of sentReplies) sentReplies.set(clientId, blank(reply));
  useChatDraft.setState((state) => {
    const hit = Object.entries(state.drafts).filter(
      ([, draft]) => draft.reply && ids.has(draft.reply.id),
    );
    if (hit.length === 0) return state;
    const drafts = { ...state.drafts };
    for (const [key, draft] of hit) drafts[Number(key)] = { ...draft, reply: blank(draft.reply!) };
    return { drafts };
  });
}
