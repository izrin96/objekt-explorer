import { MINE_HISTORIES } from "@repo/api/schemas/offer";
import { noop } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import * as z from "zod";

import { MyTradesSkeleton, MyTradesView } from "@/features/offers/my-trades-view";
import { mineOptions } from "@/features/offers/queries";
import { generateMetadata } from "@/lib/meta";
import { m } from "@/paraglide/messages";

const searchSchema = z.object({ history: z.enum(MINE_HISTORIES).optional().catch(undefined) });

export const Route = createFileRoute("/(container)/trade/mine/")({
  validateSearch: searchSchema,
  loader: async ({ context: { queryClient }, location, cause }) => {
    // a new choice under History keeps the page up: the view reads it itself
    if (cause === "stay") return;
    const { history = "all" } = searchSchema.parse(location.search);
    await queryClient.infiniteQuery({ ...mineOptions(history), staleTime: "static" }).catch(noop);
  },
  head: () => generateMetadata({ title: m.page_titles_trade_mine() }),
  component: MinePage,
  pendingComponent: MyTradesSkeleton,
});

function MinePage() {
  const { history = "all" } = Route.useSearch();
  return <MyTradesView history={history} />;
}
