import { SelectionPlusIcon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { useArtistScopeNarrowed } from "@/features/artist/use-cosmo-artist";
import { useCurrentUser } from "@/features/user/hooks";
import { displayNickname, nicknameParam } from "@/lib/address";
import { m } from "@/paraglide/messages";

import { ImportListButton } from "./import/import-list-dialog";
import { LIST_TITLE_ID } from "./list-header";
import { RuleDialog } from "./rules/rule-dialog";
import { useListOwned } from "./use-list-owned";
import { useListTarget } from "./use-list-target";

export function EmptyList() {
  const list = useListTarget();
  const isOwner = useListOwned();
  const { data: user } = useCurrentUser();
  const scopeNarrowed = useArtistScopeNarrowed();
  const [ruleOpen, setRuleOpen] = useState(false);

  if (scopeNarrowed) {
    return (
      <EmptyState
        icon={SelectionPlusIcon}
        title={m.common_scope_empty_title()}
        hint={user ? m.list_scope_empty_hint_menu() : m.list_scope_empty_hint_settings()}
      />
    );
  }

  if (!isOwner) {
    return (
      <EmptyState
        icon={SelectionPlusIcon}
        title={m.list_empty_visitor_title()}
        hint={m.list_empty_visitor_hint()}
      />
    );
  }

  if (list.listType === "want") {
    return (
      <>
        <EmptyState
          icon={SelectionPlusIcon}
          title={m.list_empty_title()}
          hint={m.list_empty_want_hint()}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button variant="outline" size="sm" render={<Link to="/" />}>
                {m.list_browse_objekts()}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setRuleOpen(true)}>
                {m.rule_add()}
              </Button>
              <ImportListButton list={list} />
            </div>
          }
        />
        <RuleDialog
          slug={list.slug}
          listName={list.name}
          follows={list.postRatio ?? list.ratio ?? null}
          open={ruleOpen}
          onOpenChange={setRuleOpen}
          focusAfterDone={() => document.getElementById(LIST_TITLE_ID)}
        />
      </>
    );
  }

  if (list.isProfileBind && list.profileAddress) {
    const profile = displayNickname(list.profileAddress, list.profile?.nickname);
    return (
      <EmptyState
        icon={SelectionPlusIcon}
        title={m.list_empty_title()}
        hint={m.list_empty_bound_hint({ profile })}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              render={
                <Link
                  to="/@{$nickname}"
                  params={{ nickname: nicknameParam(list.profileAddress, list.profile?.nickname) }}
                />
              }
            >
              {m.list_open_profile_collection({ profile })}
            </Button>
            <ImportListButton list={list} />
          </div>
        }
      />
    );
  }

  return (
    <EmptyState
      icon={SelectionPlusIcon}
      title={m.list_empty_title()}
      hint={m.list_empty_hint()}
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" size="sm" render={<Link to="/" />}>
            {m.list_browse_objekts()}
          </Button>
          <ImportListButton list={list} />
        </div>
      }
    />
  );
}
