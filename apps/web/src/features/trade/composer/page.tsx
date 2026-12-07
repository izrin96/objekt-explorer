import { ArrowFatLineDownIcon, InfoIcon, TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { type ComposerStart, keepsPair, planPost } from "@repo/api/schemas/trade-post";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useBlocker, useLocation, useRouter } from "@tanstack/react-router";
import { type SetStateAction, useRef, useState } from "react";

import { PageHeader } from "@/components/shared/page-header";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { toastManager } from "@/components/ui/toast";
import { LIST_TYPE_LABEL } from "@/features/list/list-type-labels";
import { listEntriesOptions, listFindOptions } from "@/features/list/queries";
import { listRulesOptions } from "@/features/list/rules/queries";
import { useUserProfiles } from "@/features/user/hooks";
import { currentUserOptions } from "@/features/user/queries";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { useDropSide, useSavePost, useTakeDownPost } from "../actions";
import { type Choice, postInput, startedDrops, withoutGone } from "../composer-choice";
import { DeletePostDialog } from "../delete-post-dialog";
import type { Slot } from "../post-kind-text";
import { usePlanLists } from "../post-plan";
import { postTitleText } from "../post-title-text";
import { myDraftsOptions, myPostsOptions, tradeBlockedOptions } from "../queries";
import { followChoices } from "./follow-choices";
import { keptRow, nameToSend, type OffRow, shownRow } from "./kept-row";
import { picksChanged, returnAfter, returnPath } from "./link";
import { ComposerPreview, type FollowState, type SideStart } from "./preview";
import { ComposerSettings, PostButton } from "./settings";
import { EMPTY_SIDES, type SideDrafts, startBlock, startSideInput, withSlugOf } from "./side-draft";

/**
 * New post and Edit post: a narrow settings column beside the post's preview, and below `md` the
 * preview under the settings with Post in a bar at the bottom. Mounted per search, so a new link
 * starts afresh while a list refetch keeps the picks.
 */
export function ComposerPage({
  start,
  from,
  staleEdit = false,
}: {
  start: ComposerStart;
  from?: string;
  /** the link named a post to edit that is no longer the viewer's, so this opened as a new post */
  staleEdit?: boolean;
}) {
  const lists = usePlanLists();
  const router = useRouter();
  const save = useSavePost();
  const takeDown = useTakeDownPost();
  const dropSide = useDropSide();
  const queryClient = useQueryClient();
  const profiles = useUserProfiles();
  const tradeBlocked = useQuery(tradeBlockedOptions()).data?.blocked ?? false;
  // the lists can change in another tab, which a deleted pick must notice on coming back
  useQuery({ ...currentUserOptions, refetchOnWindowFocus: "always" });
  const [picked, setPicked] = useState<Choice>(() => ({ ...start, unpair: false }));
  // a picked list deleted meanwhile drops out here, and the next change stores the cleaned picks
  const { choice, gone } = withoutGone(picked, lists);
  const setChoice = (update: SetStateAction<Choice>) =>
    setPicked((prev) => {
      const base = withoutGone(prev, lists).choice;
      return typeof update === "function" ? update(base) : update;
    });
  const editing = start.replaces !== null;
  const kind = choice.kind;
  // the lists the page opened on: the edited post's, for Delete post
  const startLists = [start.have, start.want, start.sale].flatMap((slug) =>
    slug === null ? [] : lists.filter((list) => list.slug === slug),
  );
  // the list that held the post's description when the page opened: the lead of an edited post,
  // or of a draft or a post being posted again
  const descriptionSlug = start.replaces ?? start.sale ?? start.have ?? start.want;
  const descriptionList = lists.find((list) => list.slug === descriptionSlug);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [drafts, setDrafts] = useState<SideDrafts>(EMPTY_SIDES);
  // null until typed in, so Edit post's stored text shows and goes unsent when it is left alone
  const [typed, setTyped] = useState<string | null>(null);
  const lead = useQuery(listFindOptions(descriptionSlug ?? "", descriptionList?.postOnly === true));
  const description = typed ?? lead.data?.description ?? "";
  const myPosts = useQuery(myPostsOptions()).data;
  const notOnTrade = useQuery(myDraftsOptions()).data;
  // null until typed in, so a slow read of the stored name can never send it cleared
  const [typedName, setTypedName] = useState<string | null>(null);
  const editedName = editing
    ? myPosts?.find((post) => post.lists.some((list) => list.slug === start.replaces))?.name
    : undefined;
  const offRows: OffRow[] = (notOnTrade ?? []).flatMap((item) =>
    item.number === null
      ? []
      : [
          {
            number: item.number,
            name: item.name,
            openToOffers: item.openToOffers,
            slugs: item.sides.map((side) => side.slug),
          },
        ],
  );
  const firstSlug = start.have ?? start.sale ?? start.want;
  const againRow =
    editing || firstSlug === null
      ? undefined
      : offRows.find((row) => row.slugs.includes(firstSlug));
  // held once read: dropping a side of Post again deletes it at once, which can end the row and
  // take it, and its name, out of the read before Post
  const [held, setHeld] = useState<OffRow | null>(null);
  if (held === null && againRow) setHeld(againRow);
  const pairKept = kind !== null && keepsPair(kind, choice.alsoSwap) && !choice.unpair;
  // the row the server keeps: its name and Want item show, so both come from one post
  const shown = editing ? null : shownRow(offRows, choice, pairKept, held);
  const name = typedName ?? (editing ? editedName : shown?.row.name) ?? "";
  const storedOpen =
    (editing
      ? lists.find((list) => list.slug === start.replaces)?.openToOffers
      : shown?.row.openToOffers) ?? true;
  // null until changed, so a save that leaves the item alone keeps a value changed elsewhere
  const [changedOpen, setChangedOpen] = useState<boolean | null>(null);
  const openToOffers = changedOpen ?? storedOpen;
  const [drop, setDrop] = useState<{
    next: Choice;
    sides: { role: Slot; slug: string; objekts: number; rules: number }[];
  } | null>(null);
  const request = kind ? postInput({ ...choice, kind }, start.replaces) : null;
  const plan = request ? planPost(lists, request) : null;
  const sideLists = request
    ? [request.have, request.sale, request.want].flatMap((slug) =>
        slug === null ? [] : lists.filter((list) => list.slug === slug),
      )
    : [];
  const listsChanged =
    choice.have !== start.have || choice.sale !== start.sale || choice.want !== start.want;
  const followedCount = sideLists.filter((list) => !list.postOnly).length;
  // the description is the post's own while its lead side is; a followed lead shows its list's
  const leadList = sideLists[0];
  const showDescription = leadList === undefined || leadList.postOnly === true;
  const title = editing ? m.trade_composer_edit_title() : m.trade_new_post();
  // set once the post is saved or taken off, so leaving for the return page asks nothing
  const done = useRef(false);
  const holds = () =>
    !done.current &&
    picksChanged(start, choice, {
      name: typedName,
      description: typed,
      openToOffers: changedOpen,
    });
  const blocker = useBlocker({
    shouldBlockFn: holds,
    enableBeforeUnload: holds,
    withResolver: true,
  });
  const openedInApp = useLocation({ select: (location) => location.state.composerBack === true });
  // back to the opener when it is the entry below, so it comes back scrolled as it was and Back
  // never reopens the composer; else replaced, with an href, as sign-in's redirect is followed
  const goTo = (href: string) => {
    if (openedInApp && href === returnPath(from) && router.history.canGoBack()) {
      router.history.back();
    } else {
      router.history.replace(href);
    }
  };
  const leave = (anchor: string | null) => {
    done.current = true;
    goTo(returnAfter(from, start.replaces, anchor));
  };

  const sideStart: SideStart = {
    block: (role) => startBlock(role, drafts[role], profiles),
    input: (role, settings) =>
      startSideInput(
        role,
        { ...drafts[role], ...settings },
        profiles,
        { kind: kind ?? "swap", alsoPay: choice.alsoPay, alsoSwap: choice.alsoSwap },
        m.trade_draft_list_name(),
        withSlugOf(choice, lists, start.replaces),
      ),
    onStarted: (role, slug) => setChoice((prev) => ({ ...prev, [role]: slug, unpair: false })),
  };

  // a side dropped from a draft is deleted at once; on Edit post it is a row's list, and Save
  // deletes it with the post (design.md 6c)
  const dropNow = (slugs: string[]) => {
    // Continue and Post again have no row to save, so their dropped lists go at once
    const keep = editing ? [start.have, start.want, start.sale] : [];
    for (const slug of slugs) {
      if (!keep.includes(slug)) dropSide.mutate({ slug });
    }
  };
  const change = (next: Choice) => {
    const gone = startedDrops(choice, next).flatMap((role) => {
      const slug = choice[role];
      return slug !== null && lists.find((list) => list.slug === slug)?.postOnly
        ? [{ role, slug }]
        : [];
    });
    if (gone.length === 0) return setChoice(next);
    // the preview holds both reads, so these resolve from the cache
    void Promise.all(
      gone.map(async ({ role, slug }) => {
        const [entries, rules] = await Promise.all([
          queryClient.fetchQuery({ ...listEntriesOptions(slug, []), staleTime: 10_000 }),
          role === "want" ? queryClient.fetchQuery(listRulesOptions(slug)) : Promise.resolve([]),
        ]);
        return { role, slug, objekts: entries.length, rules: rules.length };
      }),
    ).then(
      (sides) => {
        if (sides.every((side) => side.objekts === 0 && side.rules === 0)) {
          setChoice(next);
          dropNow(sides.map((side) => side.slug));
        } else {
          setDrop({ next, sides });
        }
      },
      () => toastManager.add({ type: "error", title: m.common_error_loading_data() }),
    );
  };

  // a list whose off-Trade post following it would bring back; Edit post keeps its own row
  const offTrade = (role: Slot) =>
    editing
      ? []
      : offRows.flatMap((row) =>
          row.number === held?.number
            ? []
            : row.slugs.flatMap((slug) =>
                keptRow(offRows, { ...choice, [role]: slug }, pairKept)?.number === row.number
                  ? [{ slug, title: postTitleText(row) }]
                  : [],
              ),
        );
  const follow: FollowState = {
    choices: (role) => {
      if (!kind) return [];
      const other = role === "want" ? (choice.have ?? choice.sale) : choice.want;
      return followChoices(lists, role, kind, start.replaces, other !== null, offTrade(role));
    },
    titleOf: (anchor) => {
      const post = myPosts?.find((entry) => entry.lists.some((list) => list.slug === anchor));
      return post ? postTitleText(post) : "";
    },
    onFollow: (role, slug) => change({ ...choice, [role]: slug, unpair: false }),
    onStartEmpty: (role) => setChoice((prev) => ({ ...prev, [role]: null, unpair: false })),
  };

  return (
    <div className="flex flex-1 flex-col gap-5">
      <nav aria-label={m.offer_breadcrumb()} className="text-sm">
        <ol className="text-muted-foreground flex items-center gap-2">
          <li>
            <Link to="/trade" className="hover:text-foreground">
              {m.nav_trade()}
            </Link>
          </li>
          <li aria-hidden className="text-muted-foreground/60">
            /
          </li>
          <li aria-current="page" className="text-foreground font-medium">
            {title}
          </li>
        </ol>
      </nav>
      <PageHeader
        title={title}
        description={m.trade_composer_lists_prompt()}
        aside={
          start.replaces ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                loading={takeDown.isPending}
                onClick={() => {
                  const slug = start.replaces!;
                  void takeDown.takeDown(slug).then((off) => {
                    if (off) leave(null);
                  });
                }}
              >
                <ArrowFatLineDownIcon />
                {m.trade_take_off()}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setDeleteOpen(true)}>
                <TrashIcon />
                {m.trade_delete_post()}
              </Button>
            </div>
          ) : undefined
        }
      />
      {staleEdit ? (
        <Alert variant="info">
          <InfoIcon aria-hidden />
          <AlertDescription>{m.trade_composer_stale_edit()}</AlertDescription>
        </Alert>
      ) : null}
      <div role="status">
        {gone.length > 0 ? (
          <Alert variant="info">
            <InfoIcon aria-hidden />
            <AlertDescription>{m.trade_composer_side_gone()}</AlertDescription>
          </Alert>
        ) : null}
      </div>
      {tradeBlocked ? (
        <Alert variant="warning">
          <WarningIcon aria-hidden />
          <AlertDescription>{m.trade_post_copy_link_blocked()}</AlertDescription>
        </Alert>
      ) : null}

      {/* a flex column below `md`, not a grid, so the bar sticks across the whole page */}
      <div className="flex flex-col gap-6 max-md:flex-1 md:grid md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-x-8 md:gap-y-5">
        <ComposerSettings
          lists={lists}
          choice={choice}
          onChoice={change}
          request={request}
          plan={plan}
          drafts={drafts}
          onDraft={(role, patch) =>
            setDrafts((prev) => ({ ...prev, [role]: { ...prev[role], ...patch } }))
          }
          name={name}
          onName={setTypedName}
          description={showDescription ? description : null}
          descriptionFrom={showDescription || !leadList ? null : leadList.name}
          onDescription={setTyped}
          className="md:col-start-1 md:row-start-1"
        />
        <ComposerPreview
          request={request}
          lists={lists}
          start={sideStart}
          follow={follow}
          offerRule={{
            open: openToOffers,
            // back to the stored value is no change, so leaving asks nothing and Post sends nothing
            onChange: (open) => setChangedOpen(open === storedOpen ? null : open),
          }}
          className="md:col-start-2 md:row-span-2 md:row-start-1"
        />
        {/* -mx-5 -mb-10 undo PageMain's px-5 pb-10, so the phone bar spans the screen and sits flush */}
        {/* mt-auto: on a short page the bar still sits on the screen's bottom edge */}
        <div className="bg-background sticky bottom-0 z-10 -mx-5 mt-auto -mb-10 flex gap-2 border-t px-5 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+--spacing(4))] md:static md:col-start-1 md:row-start-2 md:m-0 md:border-0 md:bg-transparent md:p-0">
          <Button variant="outline" size="lg" onClick={() => goTo(returnPath(from))}>
            {m.common_modal_cancel()}
          </Button>
          <PostButton
            editing={editing}
            disabled={!plan?.ok}
            pending={save.isPending}
            className="flex-1"
            onPost={() => {
              if (request && plan?.ok) {
                save.mutate(
                  {
                    ...request,
                    // only text the person typed, so Edit post can't clear one it never loaded
                    ...(showDescription && typed !== null && { description: typed.trim() || null }),
                    ...withName(nameToSend(typedName, shown, editing)),
                    // a new post sends what the preview shows, whatever row its lists end up in.
                    // Edit post sends a change, or any change of lists, since a merged row's
                    // closed item would otherwise close the open one shown
                    ...((!editing || changedOpen !== null || listsChanged) && { openToOffers }),
                  },
                  { onSuccess: () => leave(request.have ?? request.sale ?? request.want ?? null) },
                );
              }
            }}
          />
        </div>
      </div>
      <AlertDialog
        open={blocker.status === "blocked"}
        onOpenChange={(open) => {
          if (!open) blocker.reset?.();
        }}
      >
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {editing ? m.trade_composer_discard_title_edit() : m.trade_composer_discard_title()}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {editing
                ? m.trade_composer_discard_desc()
                : followedCount === 0
                  ? m.trade_composer_discard_desc_draft()
                  : followedCount === sideLists.length
                    ? m.trade_composer_discard_desc_follow_only()
                    : m.trade_composer_discard_desc_draft_follow()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              {m.offer_discard_keep()}
            </AlertDialogClose>
            <Button variant="destructive" onClick={() => blocker.proceed?.()}>
              {m.offer_discard_confirm()}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
      <AlertDialog open={drop !== null} onOpenChange={(open) => !open && setDrop(null)}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {m.trade_composer_drop_side_title({
                side: drop?.sides.map((side) => LIST_TYPE_LABEL[side.role]()).join(" · ") ?? "",
              })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {drop?.sides.map((side) => (
                <span key={side.role} className="block">
                  {drop.sides.length > 1 ? `${LIST_TYPE_LABEL[side.role]()}: ` : null}
                  {side.role === "want"
                    ? m.trade_composer_drop_side_desc_rules({
                        objekts: formatCount(side.objekts),
                        rules: formatCount(side.rules),
                      })
                    : m.trade_composer_drop_side_desc({ objekts: formatCount(side.objekts) })}
                </span>
              ))}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              {m.common_modal_cancel()}
            </AlertDialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                if (!drop) return;
                setChoice(drop.next);
                dropNow(drop.sides.map((side) => side.slug));
                setDrop(null);
              }}
            >
              {m.trade_composer_drop_side_confirm()}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
      {start.replaces ? (
        <DeletePostDialog
          slug={start.replaces}
          sides={startLists.length}
          followed={startLists.filter((list) => !list.postOnly).length}
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          onDeleted={() => leave(null)}
        />
      ) : null}
    </div>
  );
}

/** `name` for the request: left out when undefined, which keeps the stored name. */
function withName(name: string | null | undefined) {
  return name === undefined ? {} : { name };
}
