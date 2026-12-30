import { ChatsCircleIcon, HandshakeIcon } from "@phosphor-icons/react";
import { handleName } from "@repo/api/schemas/trade-person";
import { createFileRoute } from "@tanstack/react-router";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { counterRequest } from "@/features/offers/counter-request";
import { fixRequest } from "@/features/offers/fix-request";
import { OfferPage } from "@/features/offers/offer-builder";
import {
  backPath,
  listSlugsOf,
  offerSearchSchema,
  requestOf,
  startsOnSale,
  withoutLists,
} from "@/features/offers/offer-link";
import { OfferPagePending } from "@/features/offers/offer-pending";
import { useLeaveOffer } from "@/features/offers/use-leave-offer";
import { loadOfferPage } from "@/features/trade/offer-loader";
import { PersonPageRefused } from "@/features/trade/person-page-view";
import { requireSignedIn } from "@/features/user/queries";
import { generateMetadata } from "@/lib/meta";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/(container)/trade/@{$handle}/offer")({
  validateSearch: offerSearchSchema,
  loaderDeps: ({ search }) => ({
    counter: search.counter,
    fix: search.fix,
    conversation: search.conversation,
    lists: listSlugsOf(search),
  }),
  beforeLoad: ({ context, location }) => requireSignedIn({ context, location }),
  loader: {
    // the builder copies its picks once, so an earlier visit's result would start it on old ones
    staleReloadMode: "blocking",
    handler: ({ context: { queryClient, person }, deps }) =>
      loadOfferPage({ queryClient, person, deps }),
  },
  head: ({ loaderData, match }) =>
    generateMetadata({
      title: loaderData?.name
        ? match.search.counter !== undefined
          ? m.offer_builder_counter_title({ name: loaderData.name })
          : startsOnSale(match.search, loaderData.saleLists)
            ? m.offer_buy_title({ name: loaderData.name })
            : m.offer_builder_title({ name: loaderData.name })
        : m.page_titles_trade(),
    }),
  component: OfferRoute,
  pendingComponent: OfferPagePending,
});

function OfferRoute() {
  const { person, refusal: lookupRefusal } = Route.useRouteContext();
  const search = Route.useSearch();
  const { counter, fix, unavailable, counterBlock, foreign, saleLists, refused, refusal } =
    Route.useLoaderData();
  if (!person || refused) return <PersonPageRefused refusal={refusal ?? lookupRefusal} />;
  const name = handleName(person.handle);
  const back = backPath(search.from, person.handle);
  if (unavailable) {
    return (
      <EmptyState
        bordered={false}
        icon={unavailable === "conversation" ? ChatsCircleIcon : HandshakeIcon}
        title={
          unavailable === "counter"
            ? m.offer_page_cant_counter()
            : unavailable === "fix"
              ? m.offer_page_cant_fix()
              : m.chat_not_found()
        }
        hint={
          unavailable !== "counter"
            ? unavailable === "fix"
              ? m.offer_page_cant_fix_hint()
              : undefined
            : counterBlock === "muted"
              ? m.offer_page_cant_counter_muted()
              : counterBlock === "trade_blocked"
                ? m.offer_page_cant_counter_trade_blocked()
                : m.offer_page_cant_counter_hint()
        }
        action={<BackButton href={back} label={m.offer_page_back({ name })} />}
      />
    );
  }
  const request = counter
    ? counterRequest(counter.offer, name, counter.collections)
    : fix
      ? fixRequest(fix, name)
      : {
          ...requestOf(foreign ? withoutLists(search) : search, { userId: person.userId, name }),
          onSale: startsOnSale(search, saleLists),
        };
  const { from: _from, ...start } = search;
  return <OfferPage key={JSON.stringify(start)} request={request} backHref={back} />;
}

function BackButton({ href, label }: { href: string; label: string }) {
  const leave = useLeaveOffer(href);
  return (
    <Button
      variant="outline"
      size="sm"
      className="max-w-full"
      render={
        <a
          href={href}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
            event.preventDefault();
            leave();
          }}
        />
      }
    >
      <span className="truncate">{label}</span>
    </Button>
  );
}
