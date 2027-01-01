import { CardsThreeIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { EmptyStateReset } from "@/features/filters/reset-button";
import { tagText } from "@/features/list/tag-text";
import type { useUserLists } from "@/features/user/hooks";
import { m } from "@/paraglide/messages";

import { type FeedSearch, forYouFallback } from "./browse-search";
import { type comparedList, pickOf, type tradeListsOf } from "./compare-rule";
import { isScopeChecked, matchHintOf } from "./empty-hint";
import { NoMatches } from "./no-matches";
import { nothingListedHint, useNothingListed } from "./use-nothing-listed";

export function BrowseEmpty({
  search,
  forYou,
  mode,
  mutual,
  collectionFiltering,
  filtering,
  scopeNarrowed,
  signedIn,
  comparedTrade,
  userLists,
  tradeLists,
  onReset,
  onSearch,
}: {
  search: FeedSearch;
  forYou: boolean;
  mode: "any" | "mutual" | "off";
  mutual: boolean;
  collectionFiltering: boolean;
  filtering: boolean;
  scopeNarrowed: boolean;
  signedIn: boolean;
  comparedTrade: ReturnType<typeof comparedList>;
  userLists: ReturnType<typeof useUserLists>;
  tradeLists: ReturnType<typeof tradeListsOf>;
  onReset: () => void;
  onSearch: (patch: Partial<FeedSearch>) => void;
}) {
  const comparedName = comparedTrade?.name;
  const counted = comparedTrade
    ? [comparedTrade, pickOf(comparedTrade, tradeLists).paired].flatMap((list) =>
        list ? [list.slug] : [],
      )
    : tradeLists.map((list) => list.slug);
  const narrowed = isScopeChecked(scopeNarrowed, search);
  const nothingListed = useNothingListed(mutual && narrowed ? counted : []);
  const mutualHint = matchHintOf({ mutual: true, narrowed, nothingListed, typed: false });
  return forYou && collectionFiltering ? (
    <EmptyState
      icon={CardsThreeIcon}
      title={m.trade_browse_no_filter_title()}
      hint={m.trade_browse_no_filter_matches_hint()}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <EmptyStateReset onReset={onReset} />
          <Button
            variant="outline"
            size="sm"
            render={<Link to="/trade" search={forYouFallback(search)} />}
          >
            {m.trade_browse_show_all_posts()}
          </Button>
        </div>
      }
    />
  ) : mutual ? (
    <EmptyState
      icon={CardsThreeIcon}
      title={
        comparedName
          ? m.trade_browse_no_mutual_list_title({ list: comparedName })
          : m.trade_browse_no_mutual_title()
      }
      hint={
        mutualHint === "nothing_listed"
          ? nothingListedHint(comparedName)
          : mutualHint === "scope_checked"
            ? m.trade_browse_scope_checked_hint()
            : m.trade_browse_no_mutual_hint()
      }
      action={
        <div className="flex flex-wrap justify-center gap-2">
          {comparedName ? (
            <Button variant="outline" size="sm" onClick={() => onSearch({ list: undefined })}>
              {m.trade_list_all()}
            </Button>
          ) : null}
          <Button variant="outline" size="sm" onClick={() => onSearch({ match: "any" })}>
            {m.trade_browse_show_any()}
          </Button>
        </div>
      }
    />
  ) : mode === "any" ? (
    <NoMatches
      compared={
        comparedTrade ? userLists.find((list) => list.slug === comparedTrade.slug) : undefined
      }
      counted={counted}
      narrowed={narrowed}
      showAll={forYouFallback(search)}
      onAllLists={() => onSearch({ list: undefined })}
      type={
        search.type
          ? { name: tagText(search.type), onAll: () => onSearch({ type: undefined }) }
          : undefined
      }
    />
  ) : (
    <EmptyState
      icon={CardsThreeIcon}
      title={m.trade_browse_empty_title()}
      hint={
        filtering
          ? m.trade_browse_empty_hint()
          : scopeNarrowed
            ? signedIn
              ? m.trade_browse_scope_empty_hint_menu()
              : m.trade_browse_scope_empty_hint_settings()
            : m.trade_browse_empty_none_hint()
      }
      action={filtering ? <EmptyStateReset onReset={onReset} /> : undefined}
    />
  );
}
