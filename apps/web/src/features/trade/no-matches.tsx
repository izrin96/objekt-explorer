import { CardsThreeIcon } from "@phosphor-icons/react";
import type { PublicList } from "@repo/api/schemas/list";
import { useQueries, useQuery } from "@tanstack/react-query";
import { Link, type LinkComponentProps } from "@tanstack/react-router";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { getListLinkOption } from "@/features/list/list-link";
import { listPreviewsOptions } from "@/features/list/queries";
import { listRulesOptions } from "@/features/list/rules/queries";
import { useUserLists } from "@/features/user/hooks";
import { m } from "@/paraglide/messages";

import { matchHintOf } from "./empty-hint";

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

export function NoMatches({
  compared,
  counted,
  narrowed,
  showAll,
  onAllLists,
  type,
}: {
  compared: PublicList | undefined;
  counted: string[];
  narrowed: boolean;
  showAll: LinkComponentProps["search"];
  onAllLists: () => void;
  type?: { name: string; onAll: () => void };
}) {
  const nothingListed = useNothingListed(counted);
  const hint = matchHintOf({ mutual: false, narrowed, nothingListed, typed: type !== undefined });

  return (
    <EmptyState
      icon={CardsThreeIcon}
      title={
        compared
          ? m.trade_browse_no_matches_list_title({ list: compared.name })
          : m.trade_browse_no_matches_title()
      }
      hint={
        hint === "nothing_listed"
          ? nothingListedHint(compared?.name)
          : hint === "scope_checked"
            ? m.trade_browse_scope_checked_hint()
            : type
              ? m.trade_browse_no_matches_type_hint({ type: type.name })
              : m.trade_browse_no_matches_hint()
      }
      action={
        <div className="flex flex-wrap justify-center gap-2">
          {type ? (
            <Button variant="outline" size="sm" onClick={type.onAll}>
              {m.trade_browse_all_types()}
            </Button>
          ) : null}
          {compared ? (
            <>
              <Button variant="outline" size="sm" onClick={onAllLists}>
                {m.trade_list_all()}
              </Button>
              <Button
                variant="outline"
                size="sm"
                render={<Link {...getListLinkOption(compared)} />}
              >
                {m.trade_side_open_list()}
              </Button>
            </>
          ) : (
            <Button variant="outline" size="sm" render={<Link to="/list" />}>
              {m.trade_open_lists()}
            </Button>
          )}
          <Button variant="outline" size="sm" render={<Link to="/trade" search={showAll} />}>
            {m.trade_browse_show_all_posts()}
          </Button>
        </div>
      }
    />
  );
}
