import {
  ArrowsLeftRightIcon,
  CopyIcon,
  DotsThreeIcon,
  DownloadSimpleIcon,
  HashIcon,
  ListPlusIcon,
  MagnifyingGlassIcon,
  PencilSimpleIcon,
  ShareNetworkIcon,
  TrashIcon,
  UploadSimpleIcon,
  UsersIcon,
} from "@phosphor-icons/react";
import { canBeOnTrade, pickedSides, tradeSideOf } from "@repo/api/schemas/list";
import { fullestFilter } from "@repo/api/schemas/trade";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { PersonAvatar } from "@/components/shared/person-avatar";
import { SocialBadge } from "@/components/shared/social-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuSeparator, MenuTrigger } from "@/components/ui/menu";
import { Skeleton } from "@/components/ui/skeleton";
import { MessageButton } from "@/features/chat/message-button";
import { CompareDialog } from "@/features/compare/compare-dialog";
import { FilterBarSkeleton } from "@/features/filters/filter-bar-skeleton";
import { CountedGridSkeleton } from "@/features/objekt/skeleton-grid";
import { ProfileLink } from "@/features/profile/profile-hover-card";
import { mutualCountOptions } from "@/features/trade/queries";
import { displayNickname } from "@/lib/address";
import { copyWithToast } from "@/lib/clipboard";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { CopyListDialog } from "./copy-list-dialog";
import { DeleteListDialog } from "./delete-list-dialog";
import { EditListDialog } from "./edit-list-dialog";
import { ExportListDialog } from "./export-list-dialog";
import { ImportListDialog } from "./import/import-list-dialog";
import { getListLinkOption, tradePostLink } from "./list-link";
import { listPostTags } from "./list-post-tags";
import {
  ListBoundBadge,
  ListCurrencyBadge,
  ListOpenToBadge,
  ListTypeBadge,
} from "./list-type-badge";
import { partnerSwitch } from "./partner-switch";
import { RuleDialog } from "./rules/rule-dialog";
import { TagBadges } from "./tag-label";
import { useCopyListLink } from "./use-copy-list-link";
import { useListOwned } from "./use-list-owned";
import { useListTarget } from "./use-list-target";

export const LIST_TITLE_ID = "list-title";

export function ListHeader() {
  const list = useListTarget();
  const isOwner = useListOwned();
  const copyLink = useCopyListLink(list);
  const side = tradeSideOf(list.listType);
  const canTradeMatch = isOwner && (side === "want" || (side === "have" && list.isProfileBind));
  const [compareOpen, setCompareOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [copyOpen, setCopyOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [ruleOpen, setRuleOpen] = useState(false);
  const canAddRule = isOwner && list.listType === "want";
  const linked = list.linkedList;
  const self = { id: list.id, listType: list.listType, linkedListId: linked?.id ?? null };
  const linkedOnTrade =
    linked && canBeOnTrade(linked.listType, linked.isProfileBind)
      ? [{ id: linked.id, listType: linked.listType, linkedListId: list.id }]
      : [];
  const sides = pickedSides(self, [self, ...linkedOnTrade]);
  const match = fullestFilter({
    have: sides.haveListIds.length > 0,
    want: sides.wantListIds.length > 0,
  });
  const tags = listPostTags(list);
  const switchTo = partnerSwitch(list);

  return (
    <div className="flex flex-col gap-3.5">
      {/* an `auto` track sizes to max-content, so the actions would otherwise
          starve the title column */}
      <div className="grid gap-4 md:grid-cols-[minmax(16rem,1fr)_auto]">
        <div className="flex min-w-0 flex-col justify-center gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <h1
              id={LIST_TITLE_ID}
              tabIndex={-1}
              className="font-display text-xl font-semibold tracking-tight text-balance outline-none"
            >
              {list.name}
            </h1>
            {list.isProfileBind ? <ListBoundBadge /> : null}
            {list.listType !== "general" ? <ListTypeBadge type={list.listType} /> : null}
            <ListOpenToBadge list={list} />
            {list.discoverable && canBeOnTrade(list.listType, list.isProfileBind) ? (
              <Badge
                variant="outline"
                size="sm"
                render={<Link {...(tradePostLink(list) ?? { to: "/trade" })} preload={false} />}
              >
                <ArrowsLeftRightIcon aria-hidden />
                {m.list_on_trade()}
              </Badge>
            ) : null}
            {tags.length > 0 ? <TagBadges tags={tags} /> : null}
            {list.listType === "sale" && list.currency ? (
              <ListCurrencyBadge currency={list.currency} />
            ) : null}
          </div>

          {list.postRatio ? (
            <Link
              {...(tradePostLink(list) ?? { to: "/trade" })}
              preload={false}
              className="focus-visible:ring-ring self-start rounded-sm text-sm text-pretty underline-offset-2 outline-none hover:underline focus-visible:ring-2"
            >
              {m.ratio_post(list.postRatio)}
            </Link>
          ) : null}

          {list.profileAddress ? (
            <ProfileLink
              address={list.profileAddress}
              nickname={list.profile?.nickname || null}
              className="text-muted-foreground hover:text-foreground max-w-full self-start truncate text-sm font-medium underline-offset-2 transition-colors hover:underline"
            >
              {displayNickname(list.profileAddress, list.profile?.nickname)}
            </ProfileLink>
          ) : null}

          {list.user ? (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <PersonAvatar
                name={list.user.name ?? ""}
                image={list.user.image}
                className="size-6"
              />
              {list.user.name ? <SocialBadge platform="cosmo" username={list.user.name} /> : null}
              {list.user.discord ? (
                <SocialBadge platform="discord" username={list.user.discord} />
              ) : null}
              {list.user.twitter ? (
                <SocialBadge platform="twitter" username={list.user.twitter} />
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 md:items-end md:justify-end">
          {switchTo && linked ? (
            <Button
              variant="outline"
              size="sm"
              render={<Link {...getListLinkOption(linked)} replace />}
            >
              <ArrowsLeftRightIcon />
              {switchTo === "have" ? m.list_swap_to_have() : m.list_swap_to_want()}
            </Button>
          ) : null}
          {canTradeMatch ? <TradeMatchesLink slug={list.slug} match={match} /> : null}
          {canAddRule ? (
            <Button variant="outline" size="sm" onClick={() => setRuleOpen(true)}>
              <ListPlusIcon />
              {m.rule_add()}
            </Button>
          ) : null}
          {list.messageable && !isOwner ? (
            <MessageButton target={{ kind: "list", slug: list.slug }} />
          ) : null}
          <Menu>
            <MenuTrigger
              render={
                <Button variant="outline" size="icon-sm" aria-label={m.list_more_actions()} />
              }
            >
              <DotsThreeIcon weight="bold" />
            </MenuTrigger>
            <MenuPopup align="end" className="min-w-44">
              <MenuItem onClick={() => void copyLink()}>
                <ShareNetworkIcon />
                {m.list_copy_link()}
              </MenuItem>
              <MenuItem onClick={() => setCompareOpen(true)}>
                <MagnifyingGlassIcon />
                {m.common_actions_compare()}
              </MenuItem>
              <MenuItem onClick={() => setExportOpen(true)}>
                <DownloadSimpleIcon />
                {m.common_actions_export()}
              </MenuItem>
              {isOwner ? (
                <MenuItem onClick={() => setImportOpen(true)}>
                  <UploadSimpleIcon />
                  {m.list_import_action()}
                </MenuItem>
              ) : null}
              <MenuItem
                onClick={() =>
                  void copyWithToast(list.slug, {
                    title: m.list_copy_id_copied(),
                    description: list.slug,
                  })
                }
              >
                <HashIcon />
                {m.list_copy_id()}
              </MenuItem>
              {isOwner ? (
                <>
                  <MenuSeparator />
                  <MenuItem onClick={() => setEditOpen(true)}>
                    <PencilSimpleIcon />
                    {m.list_card_edit()}
                  </MenuItem>
                  <MenuItem onClick={() => setCopyOpen(true)}>
                    <CopyIcon />
                    {m.list_copy_action()}
                  </MenuItem>
                  <MenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
                    <TrashIcon />
                    {m.list_card_delete()}
                  </MenuItem>
                </>
              ) : null}
            </MenuPopup>
          </Menu>
        </div>
      </div>

      {list.description ? (
        <p className="text-foreground border-s-2 ps-3 text-sm text-pretty whitespace-pre-wrap">
          {list.description}
        </p>
      ) : null}

      <CompareDialog
        sourceName={list.name}
        sourceId={list.slug}
        open={compareOpen}
        onOpenChange={setCompareOpen}
      />
      <ExportListDialog slug={list.slug} open={exportOpen} onOpenChange={setExportOpen} />
      {isOwner ? (
        <>
          <EditListDialog
            slug={list.slug}
            open={editOpen}
            onOpenChange={setEditOpen}
            redirectOnSave
          />
          <ImportListDialog list={list} open={importOpen} onOpenChange={setImportOpen} />
          <CopyListDialog slug={list.slug} open={copyOpen} onOpenChange={setCopyOpen} />
          {canAddRule ? (
            <RuleDialog
              slug={list.slug}
              listName={list.name}
              follows={list.postRatio ?? list.ratio ?? null}
              open={ruleOpen}
              onOpenChange={setRuleOpen}
            />
          ) : null}
          <DeleteListDialog
            slug={list.slug}
            name={list.name}
            open={deleteOpen}
            onOpenChange={setDeleteOpen}
            redirectOnDelete
          />
        </>
      ) : null}
    </div>
  );
}

function TradeMatchesLink({
  slug,
  match,
}: {
  slug: string;
  match: ReturnType<typeof fullestFilter>;
}) {
  const mutual = match === "mutual";
  const { data: count } = useQuery({ ...mutualCountOptions(slug), enabled: mutual });
  const shown = mutual ? count : undefined;

  return (
    <Button
      variant="outline"
      size="sm"
      aria-label={
        shown === undefined
          ? undefined
          : shown === 1
            ? m.trade_matches_link_label_one()
            : m.trade_matches_link_label({ count: formatCount(shown) })
      }
      render={
        <Link to="/trade/for-you" search={{ match: mutual ? "mutual" : "any", list: slug }} />
      }
    >
      <UsersIcon />
      {m.nav_trade_matches()}
      {shown === undefined ? null : (
        <Badge variant="secondary" size="sm">
          {formatCount(shown)}
        </Badge>
      )}
    </Button>
  );
}

export function ListPageSkeleton() {
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-56 max-w-full" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-6 w-44" />
        </div>
        <div className="flex gap-1.5">
          <Skeleton className="h-8 w-24 rounded-md" />
          <Skeleton className="size-8 rounded-md" />
        </div>
      </div>
      <FilterBarSkeleton extraControlWidths={["w-33"]} />
      <CountedGridSkeleton />
    </>
  );
}
