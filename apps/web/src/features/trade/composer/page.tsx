import { ArrowFatLineDownIcon, InfoIcon, TrashIcon, WarningIcon } from "@phosphor-icons/react";
import { type ComposerStart, keepsPair, planPost, postGroupOf } from "@repo/api/schemas/trade-post";
import { listRatioInForce } from "@repo/api/schemas/trade-ratio";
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
import { useUserLists, useUserProfiles } from "@/features/user/hooks";
import { currentUserOptions } from "@/features/user/queries";
import { formatCount } from "@/lib/number";
import { joinList } from "@/lib/text";
import { m } from "@/paraglide/messages";
import { useSettings } from "@/stores/settings";

import { useDropSide, useSavePost, useTakeDownPost } from "../actions";
import { type Choice, postInput, startedDrops, withoutGone } from "../composer-choice";
import { DeletePostDialog } from "../delete-post-dialog";
import type { Slot } from "../post-kind-text";
import { usePlanLists } from "../post-plan";
import { postTitleText } from "../post-title-text";
import { myDraftsOptions, myPostsOptions, tradeBlockedOptions } from "../queries";
import { followChoices } from "./follow-choices";
import { endedRows, keptRow, type OffRow, rowNumbered } from "./kept-row";
import { picksChanged, returnAfter, returnPath, saveUnchanged } from "./link";
import { holdsNothing, offerRuleStateOf, wantsOf } from "./offer-rule-state";
import { ComposerPreview, type FollowState, type SideStart } from "./preview";
import { previewSides } from "./preview-sides";
import {
  ratioChanged,
  ratioLineOf,
  ratioToSend,
  type TypedRatio,
  typedAfterCopy,
} from "./ratio-line";
import { ComposerSettings, PostButton } from "./settings";
import {
  EMPTY_SIDES,
  type SideDrafts,
  startBlock,
  startSideInput,
  withCurrency,
  withSlugOf,
} from "./side-draft";

export function ComposerPage({
  start,
  from,
  staleEdit = false,
}: {
  start: ComposerStart;
  from?: string;
  staleEdit?: boolean;
}) {
  const lists = usePlanLists();
  const ownLists = useUserLists();
  const router = useRouter();
  const save = useSavePost();
  const takeDown = useTakeDownPost();
  const dropSide = useDropSide();
  const queryClient = useQueryClient();
  const profiles = useUserProfiles();
  const tradeBlocked = useQuery(tradeBlockedOptions()).data?.blocked ?? false;
  useQuery({ ...currentUserOptions, refetchOnWindowFocus: "always" });
  const [picked, setPicked] = useState<Choice>(() => ({ ...start, unpair: false }));
  const { choice, gone } = withoutGone(picked, lists);
  const setChoice = (update: SetStateAction<Choice>) =>
    setPicked((prev) => {
      const base = withoutGone(prev, lists).choice;
      return typeof update === "function" ? update(base) : update;
    });
  const editing = start.replaces !== null;
  const { again } = start;
  const editsAPost = editing || again !== undefined;
  const kind = choice.kind;
  const startLists = [start.have, start.want, start.sale].flatMap((slug) =>
    slug === null ? [] : lists.filter((list) => list.slug === slug),
  );
  const descriptionSlug = start.replaces ?? start.sale ?? start.have ?? start.want;
  const descriptionList = lists.find((list) => list.slug === descriptionSlug);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [drafts, setDrafts] = useState<SideDrafts>(EMPTY_SIDES);
  const preferredCurrency = useSettings((s) => s.currency);
  const [typed, setTyped] = useState<string | null>(null);
  const lead = useQuery(listFindOptions(descriptionSlug ?? "", descriptionList?.postOnly === true));
  const description = typed ?? lead.data?.description ?? "";
  const postsQuery = useQuery({ ...myPostsOptions(), refetchOnWindowFocus: "always" });
  const myPosts = postsQuery.data;
  const draftsQuery = useQuery({ ...myDraftsOptions(), refetchOnWindowFocus: "always" });
  const notOnTrade = draftsQuery.data;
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
  const againPost = again === undefined ? null : rowNumbered(again, offRows, myPosts ?? []);
  const againGroup =
    againPost &&
    postGroupOf(
      lists.filter((list) => againPost.row.slugs.includes(list.slug)),
      () => againPost.onTrade,
    );
  const pairKept = kind !== null && keepsPair(kind, choice.alsoSwap) && !choice.unpair;
  const rowFor = (picks: Choice) => {
    const offer = lists.find((list) => list.slug === (picks.sale ?? picks.have));
    return keptRow(offRows, picks, pairKept, offer !== undefined && offer.linkedListId !== null);
  };
  const landsOn = editing ? null : (againPost?.row ?? rowFor(choice));
  const name = typedName ?? (editing ? editedName : landsOn?.name) ?? "";
  const storedOpen =
    (editing
      ? lists.find((list) => list.slug === start.replaces)?.openToOffers
      : landsOn?.openToOffers) ?? true;
  const [changedOpen, setChangedOpen] = useState<boolean | null>(null);
  const [typedRatio, setTypedRatio] = useState<TypedRatio>(null);
  const [drop, setDrop] = useState<{
    next: Choice;
    sides: { role: Slot; slug: string; objekts: number; rules: number }[];
  } | null>(null);
  const request = kind ? postInput({ ...choice, kind }, start.replaces) : null;
  const wantSlug = request?.want ?? null;
  const wantEntries = useQuery({
    ...listEntriesOptions(wantSlug ?? "", []),
    enabled: wantSlug !== null,
  });
  const wantRules = useQuery({ ...listRulesOptions(wantSlug ?? ""), enabled: wantSlug !== null });
  const wants = wantsOf(wantSlug, wantEntries.data?.length, wantRules.data?.length);
  const sides = request ? previewSides(request) : [];
  const offeredSlug = sides.find((side) => side.role !== "want")?.slug ?? null;
  const offeredEntries = useQuery({
    ...listEntriesOptions(offeredSlug ?? "", []),
    enabled: offeredSlug !== null,
  });
  const sideHolds = sides.flatMap((side) =>
    side.slug === null
      ? []
      : [side.role === "want" ? wants : wantsOf(side.slug, offeredEntries.data?.length, 0)],
  );
  const offerRule = offerRuleStateOf({
    kind,
    takesSwaps: kind !== null && keepsPair(kind, choice.alsoSwap),
    wants,
    stored: storedOpen,
    changed: changedOpen,
  });
  const ownList = (slug: string | null) => ownLists.find((list) => list.slug === slug);
  const ratioInForce = (slug: string | null) => {
    const list = ownList(slug);
    const post = { onTrade: list?.discoverable === true, says: list?.postSays ?? null };
    return listRatioInForce(list?.ratioForAll ?? null, post);
  };
  const rowSlugs = editing ? [start.have, start.want] : (landsOn?.slugs ?? []);
  const ratioFacts = {
    swap: kind === "swap",
    says: ownList(editing ? start.replaces : (landsOn?.slugs[0] ?? null))?.postSays ?? null,
    have: ratioInForce(choice.have),
    want: ratioInForce(choice.want),
    keepsLists: [choice.have, choice.want].every((slug) => rowSlugs.some((own) => own === slug)),
  };
  const ratioLine = ratioLineOf(ratioFacts, typedRatio);
  const plan = request ? planPost(lists, request, againGroup) : null;
  const ended =
    request && plan?.ok
      ? endedRows(
          offRows,
          request,
          keepsPair(request.kind, choice.alsoSwap),
          landsOn?.number ?? null,
        )
      : [];
  const sideLists = request
    ? [request.have, request.sale, request.want].flatMap((slug) =>
        slug === null ? [] : lists.filter((list) => list.slug === slug),
      )
    : [];
  const listsChanged =
    choice.have !== start.have || choice.sale !== start.sale || choice.want !== start.want;
  const sendOpen =
    offerRule.standing !== null ||
    (editing ? listsChanged : again === undefined || (listsChanged && landsOn !== null));
  const hasOwnSide = sideLists.some((list) => list.postOnly);
  const followsAList = sideLists.some((list) => !list.postOnly);
  const leadList = sideLists[0];
  const showDescription = leadList === undefined || leadList.postOnly === true;
  const title = editing ? m.trade_composer_edit_title() : m.trade_new_post();
  const done = useRef(false);
  const touched = {
    name: typedName,
    description: typed,
    openToOffers: offerRule.standing,
    ratio: ratioChanged(ratioFacts, typedRatio),
  };
  const holds = () => !done.current && picksChanged(start, choice, touched);
  const blocker = useBlocker({
    shouldBlockFn: holds,
    enableBeforeUnload: holds,
    withResolver: true,
  });
  const openedInApp = useLocation({ select: (location) => location.state.composerBack === true });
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

  const filled = {
    ...drafts,
    sale: withCurrency(drafts.sale, ownLists, preferredCurrency),
  };
  const sideStart: SideStart = {
    block: (role) => startBlock(role, filled[role], profiles),
    input: (role, settings) =>
      startSideInput(
        role,
        { ...filled[role], ...settings },
        profiles,
        { kind: kind ?? "swap", alsoPay: choice.alsoPay, alsoSwap: choice.alsoSwap },
        m.trade_draft_list_name(),
        withSlugOf(choice, lists, start.replaces),
      ),
    onStarted: (role, slug) => setChoice((prev) => ({ ...prev, [role]: slug, unpair: false })),
  };

  const dropNow = (slugs: string[]) => {
    const keep = editsAPost ? [start.have, start.want, start.sale] : [];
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

  const offTrade = (role: Slot) =>
    editsAPost
      ? []
      : offRows.flatMap((row) =>
          firstSlug !== null && row.slugs.includes(firstSlug)
            ? []
            : row.slugs.flatMap((slug) =>
                rowFor({ ...choice, [role]: slug })?.number === row.number
                  ? [{ slug, title: postTitleText(row) }]
                  : [],
              ),
        );
  const follow: FollowState = {
    choices: (role) => {
      if (!kind) return [];
      const other = role === "want" ? (choice.have ?? choice.sale) : choice.want;
      return followChoices(
        lists,
        role,
        kind,
        start.replaces,
        other !== null,
        offTrade(role),
        againGroup,
      );
    },
    titleOf: (anchor) => {
      const post = myPosts?.find((entry) => entry.lists.some((list) => list.slug === anchor));
      return post ? postTitleText(post) : "";
    },
    onFollow: (role, slug) => change({ ...choice, [role]: slug, unpair: false }),
    onStartEmpty: (role) => setChoice((prev) => ({ ...prev, [role]: null, unpair: false })),
  };

  const postDisabled =
    !plan?.ok ||
    draftsQuery.isPending ||
    (again !== undefined && postsQuery.isPending) ||
    offerRule.holdsPost ||
    saveUnchanged(lists, start, choice, touched);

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

      <div className="flex flex-col gap-6 max-md:flex-1 md:grid md:grid-cols-[minmax(0,20rem)_minmax(0,1fr)] md:grid-rows-[auto_1fr] md:items-start md:gap-x-8 md:gap-y-5">
        <ComposerSettings
          lists={lists}
          choice={choice}
          onChoice={change}
          request={request}
          plan={plan}
          drafts={filled}
          onDraft={(role, patch) =>
            setDrafts((prev) => ({ ...prev, [role]: { ...prev[role], ...patch } }))
          }
          name={name}
          nameRead={editing ? postsQuery : again === undefined ? undefined : draftsQuery}
          onName={setTypedName}
          description={showDescription ? description : null}
          descriptionFrom={showDescription || !leadList ? null : leadList}
          descriptionRead={descriptionList?.postOnly === true ? lead : undefined}
          onDescription={setTyped}
          className="md:col-start-1 md:row-start-1"
        />
        {request ? (
          <ComposerPreview
            request={request}
            lists={lists}
            start={sideStart}
            follow={follow}
            offerRule={{
              open: offerRule.open,
              remove: offerRule.remove,
              speaksOfWants: offerRule.speaksOfWants,
              line: offerRule.line,
              onChange: (open) => setChangedOpen(open === storedOpen ? null : open),
            }}
            ratio={{
              line: ratioLine,
              onTyped: setTypedRatio,
              sellWants: (kind === "sell" && ownList(choice.want)?.ratioForAll) || null,
              onCopied: (side, source, replaces) =>
                setTypedRatio((typed) =>
                  typedAfterCopy(ratioLine, typed, { side, ratio: ratioInForce(source), replaces }),
                ),
            }}
            className="md:col-start-2 md:row-span-2 md:row-start-1"
          />
        ) : null}
        <div className="bg-background sticky bottom-0 z-10 -mx-5 mt-auto -mb-10 flex flex-wrap gap-2 border-t px-5 pt-3 pb-[calc(env(safe-area-inset-bottom,0px)+--spacing(4))] md:static md:col-start-1 md:row-start-2 md:m-0 md:border-0 md:bg-transparent md:p-0 max-md:[html:has(&)]:scroll-pb-44 max-md:[html:has(&)_[data-slot=toast-viewport]]:bottom-[calc(env(safe-area-inset-bottom,0px)+--spacing(24))]">
          <p
            role="status"
            className="text-warning-foreground basis-full text-sm text-pretty empty:sr-only max-md:[html:has(&:not(:empty))_[data-slot=toast-viewport]]:bottom-[calc(env(safe-area-inset-bottom,0px)+--spacing(44))]"
          >
            {ended.length > 0 ? (
              <span className="block">
                {m.trade_composer_ends_post({ post: joinList(ended.map(postTitleText)) })}
              </span>
            ) : null}
            {!postDisabled && holdsNothing(sideHolds) ? (
              <span className="block not-first:mt-1">{m.trade_composer_nothing_on_post()}</span>
            ) : null}
          </p>
          <Button variant="outline" size="lg" onClick={() => goTo(returnPath(from))}>
            {m.common_modal_cancel()}
          </Button>
          <PostButton
            editing={editing}
            disabled={postDisabled}
            pending={save.isPending}
            className="flex-1"
            onPost={() => {
              if (request && plan?.ok) {
                save.mutate(
                  {
                    ...request,
                    ...(showDescription && typed !== null && { description: typed.trim() || null }),
                    ...(typedName !== null && { name: typedName.trim() || null }),
                    ...(sendOpen && { openToOffers: offerRule.open }),
                    ratio: ratioToSend(ratioLine),
                    ...(again !== undefined && { again }),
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
              {editsAPost
                ? m.trade_composer_discard_desc()
                : !hasOwnSide
                  ? m.trade_composer_discard_desc_follow_only()
                  : followsAList
                    ? m.trade_composer_discard_desc_draft_follow()
                    : m.trade_composer_discard_desc_draft()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              {m.offer_discard_keep()}
            </AlertDialogClose>
            <Button onClick={() => blocker.proceed?.()}>{m.trade_composer_leave()}</Button>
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
