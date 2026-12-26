import { generateMetadata } from "@/lib/meta";

import { pageText } from "./page-text";
import { ogImage, type OgTarget } from "./target";

const PAGE_URL = {
  home: "/",
  activity: "/activity",
  market: "/market",
  trade: "/trade",
  live: "/live",
} as const;

export const pageHead = (page: Extract<OgTarget, { kind: "page" }>["page"], tabTitle?: string) =>
  generateMetadata({
    title: tabTitle,
    social: { ...pageText(page), image: ogImage({ kind: "page", page }), url: PAGE_URL[page] },
  });
