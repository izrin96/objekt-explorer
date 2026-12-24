import { useQueries, useQuery } from "@tanstack/react-query";

import { listPreviewsOptions } from "@/features/list/queries";
import { listRulesOptions } from "@/features/list/rules/queries";
import { useUserLists } from "@/features/user/hooks";
import { m } from "@/paraglide/messages";

/** Whether every list the matches were taken from holds no objekts and no rule. */
export function useNothingListed(counted: string[]) {
  const { data: previews } = useQuery({
    ...listPreviewsOptions(counted),
    enabled: counted.length > 0,
  });
  const lists = useUserLists();
  const wants = counted.filter(
    (slug) => lists.find((list) => list.slug === slug)?.listType === "want",
  );
  const rules = useQueries({ queries: wants.map((slug) => listRulesOptions(slug)) });
  return (
    previews !== undefined &&
    counted.length > 0 &&
    rules.every((query) => query.data !== undefined && query.data.length === 0) &&
    counted.every((slug) => (previews.get(slug)?.count ?? 0) === 0)
  );
}

/** The hint for lists with no objekts, naming the compared one. */
export function nothingListedHint(name: string | undefined) {
  return name
    ? m.trade_browse_no_matches_list_empty_hint({ list: name })
    : m.trade_browse_no_matches_empty_hint();
}
