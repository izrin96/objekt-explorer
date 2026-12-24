import { Outlet, createFileRoute, useLocation, useMatches } from "@tanstack/react-router";

import { PendingComponent } from "@/components/router/pending";
import { PageHeader } from "@/components/shared/page-header";
import { HandlePending } from "@/features/trade/handle-pending";
import { TradeTabs } from "@/features/trade/trade-tabs";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/(container)/trade")({
  component: TradeLayout,
  pendingComponent: TradePending,
});

function TradeLayout() {
  const chrome = useMatches({
    select: (matches) => !matches.some((match) => match.staticData.tradeChrome === false),
  });
  return (
    <>
      {chrome ? (
        <>
          <PageHeader title={m.nav_trade()} description={m.trade_page_description()} />
          <TradeTabs />
        </>
      ) : null}
      <Outlet />
    </>
  );
}

// the person lookup under this layout runs before the layout itself counts as loaded, so a first
// visit to a person's page waits here and not in the route that asks
function TradePending() {
  const handle = useLocation({ select: (location) => location.pathname.startsWith("/trade/@") });
  return handle ? <HandlePending /> : <PendingComponent />;
}
