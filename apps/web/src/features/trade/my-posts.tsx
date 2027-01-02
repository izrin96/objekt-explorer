import {
  ArrowClockwiseIcon,
  ArrowFatLineDownIcon,
  ArrowFatLineUpIcon,
  ArrowSquareOutIcon,
  CaretDownIcon,
  DotsThreeIcon,
  PencilSimpleIcon,
  PlusIcon,
  ShareNetworkIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { Outputs } from "@repo/api";
import { useQuery } from "@tanstack/react-query";
import { Link, useHydrated } from "@tanstack/react-router";
import { type ComponentProps, type ReactNode, useId, useRef, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { Skeleton } from "@/components/ui/skeleton";
import { toastManager } from "@/components/ui/toast";
import { missingSetsText } from "@/features/list/set-label";
import { TagBadges } from "@/features/list/tag-label";
import { formatCount } from "@/lib/number";
import { relativeTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";
import { useSettings } from "@/stores/settings";

import { useBumpPost, useCopyTradeLink, useTakeDownPost } from "./actions";
import { useOpenComposer } from "./composer/use-open-composer";
import { CopyLinkItem, ReasonItem } from "./copy-link-item";
import { DeletePostDialog } from "./delete-post-dialog";
import { type PostShown, postShown, startsShown, summarizePosts } from "./my-posts-summary";
import { offerRuleOf, offerRuleText } from "./offer-rule";
import { KIND_LABEL } from "./post-kind-text";
import { postTime } from "./post-time";
import { PostTitle } from "./post-title";
import { myDraftsOptions, myPostsOptions } from "./queries";

type MyPostsProps = { onNew: () => void; onEdit: (slug: string) => void };

export function MyPosts({ onNew, onEdit }: MyPostsProps) {
  const query = useQuery(myPostsOptions());
  const draftsQuery = useQuery(myDraftsOptions());
  const drafts = draftsQuery.data ?? [];
  const bump = useBumpPost();
  const copyLink = useCopyTradeLink();
  const reasonToast = useRef<string | null>(null);
  const saved = useSettings((s) => s.myPostsShown);
  const setSettings = useSettings((s) => s.set);
  const hydrated = useHydrated();
  const now = query.dataUpdatedAt;

  // the row waits for the drafts too, so its count doesn't arrive late and wrap the line. A retry
  // of a failed read is pending again and must not bring the placeholder back
  const draftsUnread = draftsQuery.isPending && !(hydrated && draftsQuery.isFetched);
  if (query.isPending || draftsUnread) return <MyPostsSkeleton />;
  if (query.isError && !query.data) {
    return (
      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed px-4 py-2.5 text-sm">
        <p>{m.trade_my_posts_error()}</p>
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          <ArrowClockwiseIcon />
          {m.common_error_retry()}
        </Button>
      </div>
    );
  }
  const posts = query.data;
  const start = startsShown(posts, drafts.length);
  const open = hydrated ? (saved ?? start) : start;
  const onOpenChange = (next: boolean) => setSettings({ myPostsShown: next });
  const offCount =
    drafts.length > 0 ? (
      <MetaItem>{m.trade_my_posts_off({ count: formatCount(drafts.length) })}</MetaItem>
    ) : null;
  if (posts.length === 0) {
    return (
      <section aria-labelledby="my-posts-title">
        <Collapsible
          open={open}
          onOpenChange={onOpenChange}
          className="bg-card rounded-lg border border-dashed"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex min-w-0 flex-col gap-0.5">
              <div className="flex flex-wrap items-center gap-x-2 text-sm">
                <h2 id="my-posts-title" className="font-medium">
                  {m.trade_my_posts_empty_title()}
                </h2>
                {offCount}
              </div>
              <p className="text-muted-foreground text-sm text-pretty">
                {m.trade_my_posts_empty_hint()}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm" onClick={onNew}>
                <PlusIcon />
                {m.trade_new_post()}
              </Button>
              {drafts.length > 0 ? <ShowTrigger open={open} /> : null}
            </div>
          </div>
          <CollapsiblePanel>
            <NotOnTrade items={drafts} />
          </CollapsiblePanel>
        </Collapsible>
      </section>
    );
  }
  const summary = summarizePosts(posts);
  const lastBumpAt = posts[0]?.lastBumpAt ?? null;
  const nextBumpAt = posts[0]?.nextBumpAt ?? null;
  const handle = posts[0]?.handle ?? null;
  const blocked = posts[0]?.tradeBlocked ?? false;
  const copyReason = linkReason(handle, summary.overall);
  const refuse = (reason: string) => {
    if (reasonToast.current) toastManager.close(reasonToast.current);
    reasonToast.current = toastManager.add({ type: "info", title: reason });
  };

  return (
    <section aria-labelledby="my-posts-title">
      <Collapsible open={open} onOpenChange={onOpenChange} className="bg-card rounded-lg border">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex min-w-0 grow basis-64 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
            <h2 id="my-posts-title" className="text-muted-foreground font-medium">
              {m.trade_my_posts_title()}
            </h2>
            <MetaItem>{m.trade_my_posts_listed({ count: formatCount(summary.listed) })}</MetaItem>
            {summary.idle > 0 ? (
              <MetaItem>
                <Badge variant="outline" size="sm">
                  {m.trade_my_posts_idle({ count: formatCount(summary.idle) })}
                </Badge>
              </MetaItem>
            ) : null}
            {summary.empty > 0 ? (
              <MetaItem>
                <Badge variant="outline" size="sm">
                  {m.trade_my_posts_empty({ count: formatCount(summary.empty) })}
                </Badge>
              </MetaItem>
            ) : null}
            {offCount}
            {lastBumpAt ? (
              <MetaItem>
                <time dateTime={lastBumpAt}>
                  {m.trade_bumped_at({ time: relativeTime(new Date(lastBumpAt).getTime(), now) })}
                </time>
              </MetaItem>
            ) : null}
            {nextBumpAt && !blocked ? (
              <MetaItem>
                {m.trade_bump_next({
                  time: relativeTime(new Date(nextBumpAt).getTime(), now, "hour"),
                })}
              </MetaItem>
            ) : null}
            {blocked ? (
              <p className="basis-full text-pretty">{m.trade_post_copy_link_blocked()}</p>
            ) : null}
          </div>
          <div className="flex max-w-full min-w-0 flex-wrap items-center gap-1">
            <ReasonButton
              reason={copyReason}
              onReason={refuse}
              onClick={() => {
                if (handle) void copyLink({ handle });
              }}
            >
              <ShareNetworkIcon />
              {m.trade_post_copy_link()}
            </ReasonButton>
            <Button size="sm" onClick={onNew}>
              <PlusIcon />
              {m.trade_new_post()}
            </Button>
            <ReasonButton
              reason={blocked ? m.trade_post_copy_link_blocked() : null}
              onReason={refuse}
              disabled={!blocked && nextBumpAt !== null}
              loading={bump.isPending}
              onClick={() => bump.mutate()}
            >
              <ArrowFatLineUpIcon />
              {m.trade_bump()}
            </ReasonButton>
            <ShowTrigger open={open} />
          </div>
        </div>
        <CollapsiblePanel>
          <ul className="flex flex-col divide-y border-t">
            {posts.map((post) => (
              <MyPostRow
                key={post.id}
                post={post}
                now={now}
                onEdit={onEdit}
                handle={handle}
                copyReason={linkReason(handle, postShown(post))}
                onCopy={() => {
                  if (handle) void copyLink({ handle, slug: post.slug });
                }}
              />
            ))}
          </ul>
          <NotOnTrade items={drafts} />
        </CollapsiblePanel>
      </Collapsible>
    </section>
  );
}

function ShowTrigger({ open }: { open: boolean }) {
  return (
    <CollapsibleTrigger render={<Button variant="ghost" size="sm" className="group" />}>
      {open ? m.trade_my_posts_hide() : m.trade_my_posts_show()}
      <CaretDownIcon
        aria-hidden
        className="transition-transform group-data-panel-open:rotate-180"
      />
    </CollapsibleTrigger>
  );
}

function MyPostsSkeleton() {
  return (
    <div className="bg-card flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-2.5">
      <PendingStatus />
      <div className="min-w-0 grow basis-64">
        <Skeleton className="my-0.5 h-4 w-72 max-w-full" />
      </div>
      <div className="flex max-w-full min-w-0 flex-wrap items-center gap-1">
        {["w-25", "w-24", "w-20", "w-18"].map((width) => (
          <Skeleton key={width} className={cn("h-8 rounded-lg sm:h-7", width)} />
        ))}
      </div>
    </div>
  );
}

type MyPost = Outputs["trade"]["myPosts"][number];

function MetaItem({ children }: { children: ReactNode }) {
  return (
    <span className="text-muted-foreground inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden>·</span>
      {children}
    </span>
  );
}

const LINK_REASON: Record<PostShown, (() => string) | null> = {
  hidden: m.trade_post_copy_link_blocked,
  empty: m.trade_post_empty_hint,
  idle: m.trade_post_copy_link_idle,
  listed: null,
};

function linkReason(handle: string | null, shown: PostShown) {
  if (!handle) return m.trade_post_copy_link_no_profile();
  return LINK_REASON[shown]?.() ?? null;
}

function ReasonButton({
  reason,
  onReason,
  onClick,
  children,
  ...props
}: {
  reason: string | null;
  onReason: (reason: string) => void;
  onClick: () => void;
} & Pick<ComponentProps<typeof Button>, "children" | "disabled" | "loading">) {
  const reasonId = useId();
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        aria-disabled={reason !== null || undefined}
        aria-describedby={reason ? reasonId : undefined}
        className="aria-disabled:hover:bg-popover dark:aria-disabled:hover:bg-input/32 aria-disabled:cursor-default aria-disabled:opacity-64"
        onClick={() => (reason === null ? onClick() : onReason(reason))}
        {...props}
      >
        {children}
      </Button>
      {reason ? (
        <span id={reasonId} className="sr-only">
          {reason}
        </span>
      ) : null}
    </>
  );
}

const SHOWN_LABEL = {
  hidden: m.trade_hidden,
  empty: m.trade_post_empty,
  idle: m.trade_idle,
  listed: m.trade_post_listed,
} as const satisfies Record<PostShown, () => string>;

const ROLE_LABEL = {
  have: m.trade_role_have,
  want: m.trade_role_want,
  sale: m.trade_role_sale,
} as const;

function MyPostRow({
  post,
  now,
  onEdit,
  handle,
  copyReason,
  onCopy,
}: {
  post: MyPost;
  now: number;
  onEdit: (slug: string) => void;
  handle: string | null;
  copyReason: string | null;
  onCopy: () => void;
}) {
  const takeDown = useTakeDownPost();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const followed = post.lists.filter((list) => !list.postOnly).length;
  const { changed, time } = postTime(post);
  const when = relativeTime(new Date(time).getTime(), now);
  const shown = postShown(post);
  const details = [
    post.kind === "sell" && shown !== "hidden" ? m.trade_post_option_market() : null,
    post.alsoPay ? m.trade_post_option_also_pay() : null,
    followed === 0 ? null : m.trade_post_follows_lists(),
    changed ? m.trade_updated_at({ time: when }) : null,
    shown === "idle" ? m.trade_post_idle_hint() : null,
    shown === "empty" ? m.trade_post_empty_hint() : null,
    post.missingSets > 0 ? missingSetsText(post.missingSets) : null,
    closedLine(
      post.openToOffers,
      post.lists.some((list) => list.role === "want"),
    ),
  ].filter((part) => part !== null);

  return (
    <li className="flex items-start justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <TagBadges tags={post.tags} />
          <span className="font-medium">{KIND_LABEL[post.kind]()}</span>
          <PostTitle name={post.name} number={post.number} />
          {post.lists
            .filter((list) => !list.postOnly)
            .map((list) => (
              <span key={list.slug} className="flex min-w-0 items-center gap-1.5">
                <span aria-hidden className="text-muted-foreground">
                  ·
                </span>
                <span className="text-muted-foreground">{ROLE_LABEL[list.role]()}</span>
                <Link
                  to="/list/$slug"
                  params={{ slug: list.slug }}
                  className="min-w-0 font-medium break-words underline-offset-2 hover:underline"
                >
                  {list.name}
                </Link>
              </span>
            ))}
          <Badge variant={shown === "listed" ? "secondary" : "outline"} size="sm">
            {SHOWN_LABEL[shown]()}
          </Badge>
        </div>
        {details.length > 0 ? (
          <p className="text-muted-foreground text-xs text-pretty">{details.join(" · ")}</p>
        ) : null}
      </div>
      <Menu>
        <MenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="shrink-0"
              aria-label={m.trade_post_actions()}
              loading={takeDown.isPending}
            />
          }
        >
          <DotsThreeIcon weight="bold" />
        </MenuTrigger>
        <MenuPopup align="end">
          <MenuItem onClick={() => onEdit(post.slug)}>
            <PencilSimpleIcon />
            {m.trade_composer_edit_title()}
          </MenuItem>
          <ReasonItem
            icon={ArrowSquareOutIcon}
            label={m.trade_post_view()}
            reason={copyReason}
            link={
              handle ? (
                <Link
                  to="/trade/@{$handle}/$slug"
                  params={{ handle, slug: post.slug }}
                  preload={false}
                />
              ) : undefined
            }
          />
          <CopyLinkItem reason={copyReason} onCopy={onCopy} />
          <MenuItem onClick={() => void takeDown.takeDown(post.slug)}>
            <ArrowFatLineDownIcon />
            {m.trade_take_off()}
          </MenuItem>
          <MenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <TrashIcon />
            {m.trade_delete_post()}
          </MenuItem>
        </MenuPopup>
      </Menu>
      <DeletePostDialog
        slug={post.slug}
        sides={post.lists.length}
        followed={followed}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </li>
  );
}

type NotPosted = Outputs["trade"]["myDrafts"][number];

function closedLine(openToOffers: boolean | null, hasWant: boolean) {
  const rule = offerRuleOf(openToOffers ?? true, hasWant);
  return rule === "open" ? null : offerRuleText(rule);
}

function sideText(side: NotPosted["sides"][number]) {
  if (side.follows) return m.trade_composer_follows({ list: side.listName ?? "" });
  const count = formatCount(side.count);
  if (side.role === "have") return m.trade_my_posts_side_have({ count });
  if (side.role === "sale") return m.trade_my_posts_side_sale({ count });
  return [
    side.rules === 0 || side.count > 0 ? m.trade_my_posts_side_want({ count }) : null,
    side.rules > 0 ? m.trade_my_posts_side_rules({ count: formatCount(side.rules) }) : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}

function NotOnTrade({ items }: { items: NotPosted[] }) {
  if (items.length === 0) return null;
  const follows = items.some((item) => item.sides.some((side) => side.follows));
  return (
    <section
      aria-labelledby="my-drafts-title"
      aria-describedby="my-drafts-hint"
      className="border-t"
    >
      <div className="flex flex-col gap-0.5 px-4 py-2.5">
        <h3 id="my-drafts-title" className="text-muted-foreground text-sm font-medium">
          {m.trade_my_posts_not_on_trade()}
        </h3>
        <p id="my-drafts-hint" className="text-muted-foreground text-xs text-pretty">
          {follows
            ? m.trade_my_posts_not_on_trade_hint_follows()
            : m.trade_my_posts_not_on_trade_hint()}
        </p>
      </div>
      <ul className="flex flex-col divide-y border-t">
        {items.map((item) => (
          <NotPostedRow key={item.key} item={item} />
        ))}
      </ul>
    </section>
  );
}

function NotPostedRow({ item }: { item: NotPosted }) {
  const openComposer = useOpenComposer();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const posted = item.number !== null;
  const slug = item.sides[0]!.slug;
  return (
    <li className="flex items-start justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="font-medium">{KIND_LABEL[item.start.kind]()}</span>
          {posted ? <PostTitle name={item.name} number={item.number!} /> : null}
          <Badge variant="outline" size="sm">
            {posted ? m.trade_line_off() : m.trade_my_posts_not_posted()}
          </Badge>
        </div>
        <p className="text-muted-foreground text-xs text-pretty">
          {[
            ...item.sides.map(sideText),
            item.missingSets > 0 ? missingSetsText(item.missingSets) : null,
            closedLine(
              item.openToOffers,
              item.sides.some((side) => side.role === "want" && side.count + side.rules > 0),
            ),
          ]
            .filter((part) => part !== null)
            .join(" · ")}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            openComposer({ ...item.start, replaces: null, again: item.number ?? undefined })
          }
        >
          {posted ? m.trade_my_posts_post_again() : m.trade_my_posts_continue()}
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={m.trade_delete_post()}
          title={m.trade_delete_post()}
          onClick={() => setDeleteOpen(true)}
        >
          <TrashIcon />
        </Button>
      </div>
      <DeletePostDialog
        slug={slug}
        sides={item.sides.length}
        followed={item.sides.filter((side) => side.follows).length}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </li>
  );
}
