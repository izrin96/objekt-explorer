import { handleName } from "@repo/api/schemas/trade-person";
import type { QueryClient } from "@tanstack/react-query";

import { threadOptions } from "@/features/chat/queries";
import { threadPartner } from "@/features/chat/thread-cache";
import { counterBlockOf } from "@/features/offers/counter-block";
import { hasForeignList, hasOtherOwner } from "@/features/offers/offer-ownership";
import { offerRefusalOf } from "@/features/offers/refusal";
import { orpc } from "@/lib/orpc";
import { isBadRequest, isClientError, isNotFound } from "@/lib/orpc-error";
import { isRefusalError, refusalText } from "@/lib/refusal";

import { readPersonRow } from "./browse-loader";
import { tradePersonOptions } from "./queries";

export async function loadOfferPage({
  queryClient,
  person,
  deps,
}: {
  queryClient: QueryClient;
  person: { userId: string; handle: string } | null | undefined;
  deps: {
    counter: number | undefined;
    fix: number | undefined;
    conversation: number | undefined;
    lists: string[];
  };
}) {
  const none = {
    counter: null,
    fix: null,
    unavailable: null,
    counterBlock: null as ReturnType<typeof counterBlockOf>,
    foreign: false,
    refused: false,
    refusal: null as string | null,
    saleLists: [] as string[],
  };
  if (!person) return { ...none, name: null };
  const name = handleName(person.handle);
  try {
    const partnerOf = async (conversationId: number) => {
      const thread = await queryClient
        .infiniteQuery({ ...threadOptions(conversationId), staleTime: "static" })
        .catch((error: unknown) => {
          if (isClientError(error)) return null;
          throw error;
        });
      return thread ? threadPartner(thread)?.userId : undefined;
    };
    if (deps.counter !== undefined) {
      const views = await queryClient.query({
        ...orpc.offer.views.queryOptions({ input: { ids: [deps.counter] } }),
        staleTime: 0,
      });
      const offer = views.offers[0];
      if (
        offer?.actions.includes("counter") &&
        (await partnerOf(offer.conversationId)) === person.userId
      ) {
        return { ...none, name, counter: { offer, collections: views.collections } };
      }
      return {
        ...none,
        name,
        unavailable: "counter" as const,
        counterBlock: offer ? counterBlockOf(offer) : null,
      };
    }
    if (deps.fix !== undefined) {
      const fix = await queryClient
        .query({
          ...orpc.offer.fix.queryOptions({ input: { offerId: deps.fix } }),
          staleTime: 0,
        })
        .catch((error: unknown) => {
          // the builder says this person isn't accepting messages, as Make offer does
          if (offerRefusalOf(error)?.reason === "not_accepting") return "not_accepting" as const;
          throw error;
        });
      if (fix === null) return { ...none, name, unavailable: "fix" as const };
      if (fix !== "not_accepting") {
        return (await partnerOf(fix.offer.conversationId)) === person.userId
          ? { ...none, name, fix }
          : { ...none, name, unavailable: "fix" as const };
      }
    }
    if (deps.conversation !== undefined && (await partnerOf(deps.conversation)) !== person.userId) {
      return { ...none, name, unavailable: "conversation" as const };
    }
    const nullIfNotFoundOrBadRequest = (error: unknown) => {
      if (isNotFound(error) || isBadRequest(error)) return null;
      throw error;
    };
    const saleLists: string[] = [];
    const boundOwner = async (slug: string) => {
      const list = await queryClient
        .query({ ...orpc.list.findPublic.queryOptions({ input: { slug } }), staleTime: 60_000 })
        .catch(nullIfNotFoundOrBadRequest);
      if (list?.listType === "sale") saleLists.push(slug);
      if (!list?.profileAddress) return null;
      const owner = await queryClient
        .query(tradePersonOptions({ handle: list.profileAddress }))
        .catch(nullIfNotFoundOrBadRequest);
      return owner?.userId ?? null;
    };
    const owners = await Promise.all(deps.lists.map(boundOwner));
    let foreign = hasOtherOwner(owners, person.userId);
    if (foreign) {
      const { row } = await readPersonRow({ queryClient, userId: person.userId });
      const theirs = new Set(
        (row?.posts ?? []).flatMap((post) => post.sides.map((side) => side.list.slug)),
      );
      foreign = hasForeignList(deps.lists, owners, person.userId, theirs);
    }
    return { ...none, name, foreign, saleLists: foreign ? [] : saleLists };
  } catch (error) {
    if (isClientError(error)) {
      return {
        ...none,
        name: null,
        refused: true,
        refusal: isRefusalError(error) ? refusalText(error) : null,
      };
    }
    throw error;
  }
}
