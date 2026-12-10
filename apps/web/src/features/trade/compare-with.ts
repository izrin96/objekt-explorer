import { tradeSideOf } from "@repo/api/schemas/list";

import { m } from "@/paraglide/messages";

import type { TradeList } from "./compare-rule";

export const COMPARE = {
  allLabel: m.trade_list_all,
  one: (list: TradeList, paired: TradeList | undefined) => {
    const isHave = tradeSideOf(list.listType) === "have";
    if (paired) {
      const [have, want] = isHave ? [list, paired] : [paired, list];
      return m.trade_compare_pair({ have: have.name, want: want.name });
    }
    if (list.listType === "sale") return m.trade_compare_sale_alone({ list: list.name });
    if (list.linkedListId !== null) return m.trade_compare_want_link_off({ list: list.name });
    return isHave
      ? m.trade_compare_have_alone({ list: list.name })
      : m.trade_compare_want_alone({ list: list.name });
  },
};

export const ALL_LISTS = "all";
