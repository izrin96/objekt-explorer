import { ArrowFatLineDownIcon, InfoIcon, TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { type ComposerStart, planPost } from "@repo/api/schemas/trade-post";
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
import { myDraftsOptions, myPostsOptions, tradeBlockedOptions } from "../queries";
import { picksChanged, returnAfter, returnPath } from "./link";
import { ComposerPreview, type SideStart } from "./preview";
import { ComposerSettings, PostButton } from "./settings";
import { EMPTY_SIDES, type SideDrafts, startBlock, startSideInput } from "./side-draft";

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
  // the post's lists are all post-only: its sides are the post's own, with no list page of theirs
  const ownLists = [start.have, start.want, start.sale].flatMap((slug) =>
    slug === null ? [] : lists.filter((list) => list.slug === slug),
  );
  const postOwn = editing && ownLists.length > 0 && ownLists.every((list) => list.postOnly);
  // the list that holds the post's description: the lead of an edited post, or of a draft or a
  // post being posted again
  const descriptionSlug = start.replaces ?? start.sale ?? start.have ?? start.want;
  const descriptionList = lists.find((list) => list.slug === descriptionSlug);
  // an existing post keeps its lists' own descriptions
  const showDescription = !editing || descriptionList?.postOnly === true;
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [drafts, setDrafts] = useState<SideDrafts>(EMPTY_SIDES);
  // null until typed in, so Edit post's stored text shows and goes unsent when it is left alone
  const [typed, setTyped] = useState<string | null>(null);
  const lead = useQuery(
    listFindOptions(descriptionSlug ?? "", showDescription && descriptionList?.postOnly === true),
  );
  const description = typed ?? lead.data?.description ?? "";
  // null until typed in, so a slow read of the stored name can never send it cleared
  const [typedName, setTypedName] = useState<string | null>(null);
  const editedName = useQuery({
    ...myPostsOptions(),
    enabled: editing,
    select: (posts) =>
      posts.find((post) => post.lists.some((list) => list.slug === start.replaces))?.name,
  }).data;
  const firstSlug = start.have ?? start.sale ?? start.want;
  const againName = useQuery({
    ...myDraftsOptions(),
    enabled: !editing && firstSlug !== null,
    select: (items) =>
      items.find((item) => item.sides.some((side) => side.slug === firstSlug))?.name,
  }).data;
  const name = typedName ?? (editing ? editedName : againName) ?? "";
  // Edit post and Post again show the row's own item; a new post or a draft, in no row, start open.
  // Read from the lead picked now, not the one the page opened on: a shelf list picked later can
  // lead a closed row of its own.
  const leadSlug = editing ? start.replaces : (choice.sale ?? choice.have ?? choice.want);
  const storedOpen = lists.find((list) => list.slug === leadSlug)?.openToOffers ?? true;
  // null until changed, so a save that leaves the item alone keeps a value changed elsewhere
  const [changedOpen, setChangedOpen] = useState<boolean | null>(null);
  const openToOffers = changedOpen ?? storedOpen;
  const [drop, setDrop] = useState<{
    next: Choice;
    sides: { role: Slot; slug: string; objekts: number; rules: number }[];
  } | null>(null);
  const request = kind ? postInput({ ...choice, kind }, start.replaces) : null;
  const plan = request ? planPost(lists, request) : null;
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

  const withSlug = choice.have ?? choice.sale ?? choice.want ?? start.replaces ?? undefined;
  const sideStart: SideStart = {
    block: (role) => startBlock(role, drafts[role], profiles),
    input: (role) =>
      startSideInput(
        role,
        drafts[role],
        profiles,
        { kind: kind ?? "swap", alsoPay: choice.alsoPay, alsoSwap: choice.alsoSwap },
        m.trade_draft_list_name(),
        withSlug,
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
              {postOwn ? (
                <Button variant="outline" size="sm" onClick={() => setDeleteOpen(true)}>
                  <TrashIcon />
                  {m.trade_delete_post()}
                </Button>
              ) : null}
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
          onDescription={setTyped}
          className="md:col-start-1 md:row-start-1"
        />
        <ComposerPreview
          request={request}
          lists={lists}
          start={sideStart}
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
                    ...(typedName !== null && { name: typedName.trim() || null }),
                    // a new post sends what the preview shows, whatever row its lists end up in;
                    // Edit post sends only a change, so it keeps a value changed elsewhere
                    ...((!editing || changedOpen !== null) && { openToOffers }),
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
              {editing ? m.trade_composer_discard_desc() : m.trade_composer_discard_desc_draft()}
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
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          onDeleted={() => leave(null)}
        />
      ) : null}
    </div>
  );
}
