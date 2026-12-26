import { SITE_NAME } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import type { Locale } from "@/paraglide/runtime";

import type { OgTarget } from "./target";

export function pageText(page: Extract<OgTarget, { kind: "page" }>["page"], locale?: Locale) {
  const options = { locale };
  switch (page) {
    case "home":
      return { title: SITE_NAME, description: m.home_description({}, options) };
    case "activity":
      return {
        title: m.activity_title({}, options),
        description: m.activity_description({}, options),
      };
    case "market":
      return { title: m.market_title({}, options), description: m.market_description({}, options) };
    case "trade":
      return {
        title: m.page_titles_trade({}, options),
        description: m.trade_page_description({}, options),
      };
    case "live":
      return { title: m.live_title({}, options), description: m.live_description({}, options) };
  }
}
