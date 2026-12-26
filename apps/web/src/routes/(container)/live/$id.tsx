import { createFileRoute, lazyRouteComponent, redirect } from "@tanstack/react-router";
import * as z from "zod";

import { LiveNotFound } from "@/features/live/live-not-found";
import { pageHead } from "@/features/og/page-head";
import { ogImage } from "@/features/og/target";
import { checkAccess, getLiveSessionById } from "@/lib/functions/live";
import { generateMetadata } from "@/lib/meta";
import { m } from "@/paraglide/messages";

export const Route = createFileRoute("/(container)/live/$id")({
  staticData: { previewSizeMayBeUnknown: true },
  validateSearch: z.object({ token: z.string().optional().catch(undefined) }),
  loaderDeps: ({ search }) => ({ token: search.token }),
  beforeLoad: async ({ search }) => {
    const isAllowed = await checkAccess({ data: { token: search.token } });
    if (!isAllowed) throw redirect({ to: "/live" });
  },
  loader: async ({ params, deps }) => ({
    live: await getLiveSessionById({ data: { id: params.id, token: deps.token } }),
  }),
  head: ({ loaderData }) => {
    const live = loaderData?.live;
    if (!live) return pageHead("live", m.page_titles_live());

    const title = m.page_titles_live_detail({ title: live.title, channel: live.channel.name });
    const description = m.page_titles_live_og_description({
      title: live.title,
      channel: live.channel.name,
    });
    const image = live.thumbnailImage
      ? { url: live.thumbnailImage }
      : ogImage({ kind: "page", page: "live" });

    return generateMetadata({ title, social: { description, image } });
  },
  notFoundComponent: LiveNotFound,
  component: lazyRouteComponent(() => import("@/features/live/player")),
});
