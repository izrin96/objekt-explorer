import * as z from "zod";

import { flag } from "@/features/filters/search-schema";
import { isSafeRedirect } from "@/lib/utils";

import type { OfferPrefill, OfferRequest } from "./builder/types";
import { anyKey, reprintAskKey } from "./pick";

export type OfferStart = {
  handle: string;
  to?: { list: string } | { conversation: number };
  matches?: { list?: string; mutual?: boolean; post?: string; postId?: number };
  postId?: number;
  near?: string;
  counter?: number;
  fix?: number;
  startList?: string;
  ask?: {
    collectionSlug: string;
    objektId: string | null;
    serial: number | null;
    reprint?: true;
  };
  set?: number;
  from?: string;
};

// the URL parser reads an all-digit value as a number
const text = z
  .union([z.string(), z.number()])
  .transform(String)
  .pipe(z.string().min(1).max(256))
  .optional()
  .catch(undefined);
const id = z.coerce.number().int().positive().optional().catch(undefined);

export const offerSearchSchema = z.object({
  to: text,
  conversation: id,
  match: z.enum(["row", "post"]).optional().catch(undefined),
  postId: id,
  post: text,
  list: text,
  mutual: flag(),
  near: text,
  counter: id,
  fix: id,
  start: text,
  ask: text,
  objekt: text,
  serial: z.coerce.number().int().nonnegative().optional().catch(undefined),
  reprint: flag(),
  set: id,
  from: z.string().max(2048).refine(isSafeRedirect).optional().catch(undefined),
});

export type OfferSearch = z.infer<typeof offerSearchSchema>;

export function offerLink(start: OfferStart) {
  const { to, matches, ask } = start;
  const search: z.input<typeof offerSearchSchema> = {
    ...(to && "list" in to && { to: to.list }),
    ...(to && "conversation" in to && { conversation: to.conversation }),
    ...(matches && { match: matches.post ? ("post" as const) : ("row" as const) }),
    ...((start.postId ?? matches?.postId) !== undefined && {
      postId: start.postId ?? matches?.postId,
    }),
    ...(matches?.post && { post: matches.post }),
    ...(matches?.list && { list: matches.list }),
    ...(matches?.mutual && { mutual: true }),
    ...(start.near && { near: start.near }),
    ...(start.counter && { counter: start.counter }),
    ...(start.fix && { fix: start.fix }),
    ...(start.startList && { start: start.startList }),
    ...(ask && {
      ask: ask.collectionSlug,
      ...(ask.objektId !== null && { objekt: ask.objektId }),
      ...(ask.serial !== null && { serial: ask.serial }),
      ...(ask.reprint && { reprint: ask.reprint }),
      ...(start.set !== undefined && { set: start.set }),
    }),
    ...(start.from !== undefined && isSafeRedirect(start.from) && { from: start.from }),
  };
  return {
    to: "/trade/@{$handle}/offer" as const,
    params: { handle: start.handle },
    search,
    state: { offerBack: true },
  };
}

export function requestOf(
  search: OfferSearch,
  partner: { userId: string; name: string },
): OfferRequest {
  const post = search.match === "row" ? undefined : search.post;
  const matched = search.match !== undefined || post !== undefined;
  const ask: OfferPrefill | undefined = search.ask
    ? {
        get: [
          {
            key: search.objekt ?? (search.reprint ? reprintAskKey(search.ask) : anyKey(search.ask)),
            collectionSlug: search.ask,
            objektId: search.objekt ?? null,
            serial: search.serial ?? null,
            listSlug: search.start ?? search.to ?? null,
            flags: null,
            ...(search.set !== undefined && { setId: search.set }),
            ...(search.reprint && { askedReprint: true as const }),
          },
        ],
      }
    : undefined;
  return {
    to:
      search.conversation !== undefined
        ? { conversationId: search.conversation }
        : search.to !== undefined
          ? { target: { kind: "list", slug: search.to } }
          : { target: { kind: "user", userId: partner.userId } },
    name: partner.name,
    ...(search.counter !== undefined && { counter: search.counter }),
    ...(ask && { prefill: ask }),
    ...(search.start !== undefined && { startList: search.start }),
    ...(search.postId !== undefined && { startPost: search.postId }),
    ...(matched && {
      matches: {
        partnerId: partner.userId,
        ...(search.list !== undefined && { list: search.list }),
        ...(search.mutual && { mutual: true }),
        ...(post !== undefined && search.postId !== undefined && { postId: search.postId }),
        ...(post !== undefined && { post }),
        ...(post === undefined && search.to !== undefined && { lead: search.to }),
      },
    }),
    ...(search.near !== undefined && { addNear: search.near }),
  };
}

export function listSlugsOf(search: OfferSearch) {
  return [...new Set([search.to, search.post, search.start].filter((slug) => slug !== undefined))];
}

export function startsOnSale(search: OfferSearch, saleLists: readonly string[]) {
  const lead = search.start ?? search.to;
  const matched = search.match !== undefined || search.post !== undefined;
  return search.counter === undefined && !matched && lead !== undefined && saleLists.includes(lead);
}

export function withoutLists(search: OfferSearch): OfferSearch {
  const {
    to: _to,
    postId: _postId,
    post: _post,
    start: _start,
    match: _match,
    near: _near,
    ask: _ask,
    objekt: _objekt,
    serial: _serial,
    reprint: _reprint,
    set: _set,
    ...rest
  } = search;
  return rest;
}

export function backPath(from: string | undefined, handle: string) {
  return from !== undefined && isSafeRedirect(from)
    ? from
    : `/trade/@${encodeURIComponent(handle)}`;
}

export function partnerHandle(
  identity: { address: string | null; nickname: string | null },
  cardHandle?: string | null,
) {
  return cardHandle ?? identity.address?.toLowerCase() ?? identity.nickname ?? null;
}
