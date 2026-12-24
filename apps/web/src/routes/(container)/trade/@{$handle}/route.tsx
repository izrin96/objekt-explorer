import { UserCircleDashedIcon } from "@phosphor-icons/react";
import { Link, Outlet, createFileRoute, notFound, redirect } from "@tanstack/react-router";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { HandlePending } from "@/features/trade/handle-pending";
import { withHandle } from "@/features/trade/person-page";
import { tradePersonOptions } from "@/features/trade/queries";
import { generateMetadata } from "@/lib/meta";
import { isBadRequest, isClientError, isNotFound } from "@/lib/orpc-error";
import { isRefusalError, refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/(container)/trade/@{$handle}")({
  staticData: { tradeChrome: false },
  beforeLoad: async ({ params, location, context: { queryClient } }) => {
    let refusal: string | null = null;
    const person = await queryClient
      .query(tradePersonOptions({ handle: params.handle }))
      .catch((error: unknown) => {
        if (isNotFound(error) || isBadRequest(error)) throw notFound();
        if (isClientError(error)) {
          if (isRefusalError(error)) refusal = refusalText(error);
          return null;
        }
        throw error;
      });
    if (!person) return { person: null, refusal };
    if (!person.handle) throw notFound();
    if (person.handle !== params.handle) {
      throw redirect({
        href: withHandle(location.href, person.handle),
        replace: true,
        state: { offerBack: location.state.offerBack },
      });
    }
    return { person: { userId: person.userId, handle: person.handle }, refusal: null };
  },
  head: () => generateMetadata({ title: m.page_titles_trade() }),
  notFoundComponent: PersonNotFound,
  component: Outlet,
  pendingComponent: HandlePending,
});

function PersonNotFound() {
  return (
    <>
      <h1 className="sr-only">{m.nav_trade()}</h1>
      <EmptyState
        bordered={false}
        icon={UserCircleDashedIcon}
        title={m.trade_person_not_found()}
        hint={m.trade_person_not_found_hint()}
        action={
          <Button variant="outline" size="sm" render={<Link to="/trade" />}>
            {m.trade_person_back()}
          </Button>
        }
      />
    </>
  );
}
