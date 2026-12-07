import {
  CheckSquareIcon,
  CopyIcon,
  LinkBreakIcon,
  LinkIcon,
  PencilSimpleIcon,
  PlusIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import type { PlanList } from "@repo/api/schemas/trade-post";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useId, useRef, useState } from "react";

import { MoreCount } from "@/components/shared/more-count";
import { Button } from "@/components/ui/button";
import { Sheet, SheetPopup } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toastManager } from "@/components/ui/toast";
import { EditListDialog } from "@/features/list/edit-list-dialog";
import { LIST_TYPE_LABEL, LIST_TYPE_TONE } from "@/features/list/list-type-labels";
import { listEntriesOptions, listFindOptions } from "@/features/list/queries";
import { type RatioSide } from "@/features/list/ratio-text";
import { listRulesOptions } from "@/features/list/rules/queries";
import { RuleForm, SHEET_PARTS } from "@/features/list/rules/rule-dialog";
import { TagBadges } from "@/features/list/tag-label";
import { useShelfLists } from "@/features/user/hooks";
import { formatCount } from "@/lib/number";
import { joinSentences } from "@/lib/text";
import { TONE_INK } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { useCopyInto, useStartSide } from "../actions";
import type { PostInput } from "../composer-choice";
import { LoadError } from "../load-error";
import { matchLines, previewTags } from "../post-kind-text";
import { unshownEntriesOptions } from "../queries";
import { TILE } from "../thumb-grid";
import { AddObjektsSheet } from "./add-objekts";
import { AllObjektsSheet } from "./all-objekts";
import { CopyIntoDialog } from "./copy-into-dialog";
import type { FollowChoice } from "./follow-choices";
import { FollowListDialog } from "./follow-list-dialog";
import { OfferRuleItem } from "./offer-rule-item";
import { EntryThumb, ListRatioControl, SideAddToList } from "./preview-entries";
import { PreviewRules, type Rule, RuleObjektsSheet } from "./preview-rules";
import { type PreviewSide, previewSides } from "./preview-sides";
import type { SideDraft, StartBlock } from "./side-draft";
import { StopFollowDialog } from "./stop-follow-dialog";
import { useSideDialogs } from "./use-side-dialogs";

/** thumbnails before "+N", which opens the rest in the side sheet; the Add objekts tile comes first */
const SHOWN = 22;

type SheetView =
  | {
      view: "add";
      slug: string;
      name: string;
      /** opened from All objekts, whose focused button leaves with it */
      focusTitle?: boolean;
    }
  | {
      view: "rule";
      slug: string;
      name: string;
      listRatio: number | null;
      withRatio: boolean;
      /** the rule Edit rule opened; none for Add rule */
      rule?: Rule;
    }
  | { view: "rule-objekts"; slug: string; rule: Rule }
  | { view: "all"; slug: string; name: string; ratio: RatioSide | null };

/** What a side with no list needs to make one at its first edit; the page owns the settings. */
export type SideStart = {
  /** why the side can't start yet, or null */
  block: (role: PreviewSide["role"]) => StartBlock | null;
  /** `trade.startSide`'s input for the side, with the draft its list joins; `settings` replace the page's */
  input: (
    role: PreviewSide["role"],
    settings?: Partial<SideDraft>,
  ) => Parameters<ReturnType<typeof useStartSide>["mutate"]>[0];
  /** the side now has this list */
  onStarted: (role: PreviewSide["role"], slug: string) => void;
};

/** Follow a list… and Stop following: the page owns the picks, so it applies them. */
export type FollowState = {
  /** what Follow a list… offers on a side; none hides it */
  choices: (role: PreviewSide["role"]) => FollowChoice[];
  /** another post's title, by its anchor slug */
  titleOf: (anchor: string) => string;
  /** the side follows this list, through the page's `change`, so an own side asks first */
  onFollow: (role: PreviewSide["role"], slug: string) => void;
  /** Stop following, Start empty */
  onStartEmpty: (role: PreviewSide["role"]) => void;
};

/** The Want item "Open to other offers": page state the page sends with Post. */
export type OfferRuleState = { open: boolean; onChange: (open: boolean) => void };

/**
 * The post as Trade will show it, built from the picks: its tags, who it matches, and each side's
 * list with its objekts and, on a want side, its rules and the item "Open to other offers". Rules
 * and ratios save from here at once; the item is saved with Post.
 */
export function ComposerPreview({
  request,
  lists,
  start,
  follow,
  offerRule,
  className,
}: {
  /** null until a kind is picked */
  request: PostInput | null;
  lists: PlanList[];
  start: SideStart;
  follow: FollowState;
  offerRule: OfferRuleState;
  className?: string;
}) {
  const id = useId();
  const queryClient = useQueryClient();
  // one for the page: two first sides started together would each make a draft of their own
  const starter = useStartSide();
  const copy = useCopyInto();
  // the view outlives a close, so the sheet keeps its content while it animates out
  const [sheet, setSheet] = useState<(SheetView & { session: number }) | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // opened from code, not a trigger, so the sheet is told where focus goes back to
  const opener = useRef<HTMLElement | null>(null);
  const section = useRef<HTMLElement>(null);
  const bottom = sheet?.view === "add" || sheet?.view === "all";
  // a remove inside All objekts can take "+N" or Select away, so focus falls to the side's Add tile
  const finalFocus = () => {
    if (opener.current?.isConnected) return opener.current;
    if (!sheet || (sheet.view !== "all" && sheet.view !== "add")) return null;
    return (
      section.current?.querySelector<HTMLElement>(`[data-add-tile="${CSS.escape(sheet.slug)}"]`) ??
      null
    );
  };
  const [copyInto, setCopyInto] = useState<{ slug: string | null; open: boolean }>({
    slug: null,
    open: false,
  });
  const copyOpener = useRef<HTMLElement | null>(null);
  // a side just started loses the button that opened the dialog, so focus falls to its Add tile
  const copyFinalFocus = () => {
    if (copyOpener.current?.isConnected) return copyOpener.current;
    return (
      section.current?.querySelector<HTMLElement>(
        `[data-add-tile="${CSS.escape(copyInto.slug ?? "")}"]`,
      ) ?? null
    );
  };
  const openCopyInto = (slug: string, from: HTMLElement | null) => {
    copyOpener.current = from;
    setCopyInto({ slug, open: true });
  };
  // a side's first button, the Add tile first: what Follow and Stop following leave focus on when
  // the button that opened them is gone with the side it sat in
  const sideFocus = (role: PreviewSide["role"]) => {
    const side = section.current?.querySelector<HTMLElement>(`[data-side="${role}"]`);
    return (
      side?.querySelector<HTMLElement>("[data-add-tile]") ??
      side?.querySelector<HTMLElement>("button:not(:disabled)") ??
      null
    );
  };
  const [following, setFollowing] = useState<{
    role: PreviewSide["role"];
    current: string | null;
    open: boolean;
  } | null>(null);
  const followOpener = useRef<HTMLElement | null>(null);
  const openFollow = (role: PreviewSide["role"], current: string | null, from: HTMLElement) => {
    followOpener.current = from;
    setFollowing({ role, current, open: true });
  };
  const [stopping, setStopping] = useState<{
    role: PreviewSide["role"];
    slug: string;
    name: string;
    open: boolean;
  } | null>(null);
  const stopOpener = useRef<HTMLElement | null>(null);
  const keepCopy = () => {
    if (!stopping) return;
    const { role, slug: followed } = stopping;
    const close = () => setStopping((prev) => prev && { ...prev, open: false });
    // the copy takes the followed list's own profile and settings, so it holds what the list does
    void queryClient.fetchQuery(listFindOptions(followed, true)).then(
      (stored) =>
        starter.mutate(
          start.input(role, {
            profileAddress: stored.profileAddress,
            currency: stored.currency ?? "",
            hideSerial: stored.hideSerial,
            removeOnReceive: stored.removeOnReceive,
          }),
          {
            onSuccess: ({ slug }) =>
              copy.mutate(
                { slug, sourceSlug: followed },
                {
                  // a failed copy still leaves the side its own, empty list, never a stray draft
                  onSettled: () => {
                    start.onStarted(role, slug);
                    close();
                  },
                },
              ),
          },
        ),
      () => toastManager.add({ type: "error", title: m.common_error_loading_data() }),
    );
  };
  const openSheet = (view: SheetView, from?: HTMLElement | null) => {
    opener.current =
      from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setSheet((prev) => ({ ...view, session: (prev?.session ?? 0) + 1 }));
    setSheetOpen(true);
  };

  const picks = request
    ? {
        kind: request.kind,
        have: request.have !== null,
        want: request.want !== null,
        sale: request.sale !== null,
        alsoPay: request.alsoPay,
        alsoSwap: request.alsoSwap === true,
      }
    : null;
  // a post-only list has no name of its own: its sheets and labels use the side's role
  const nameOf = (slug: string, role: PreviewSide["role"]) => {
    const list = lists.find((entry) => entry.slug === slug);
    return list?.postOnly ? LIST_TYPE_LABEL[role]() : (list?.name ?? slug);
  };
  const sides = request ? previewSides(request) : [];

  return (
    <section
      ref={section}
      aria-labelledby={`${id}-heading`}
      className={cn(
        "flex min-w-0 flex-col gap-4 rounded-xl border p-4 max-md:**:scroll-mb-24 sm:p-5",
        className,
      )}
    >
      <div className="flex flex-col gap-0.5">
        <h2 id={`${id}-heading`} className="font-display text-base font-semibold">
          {m.trade_composer_preview_heading()}
        </h2>
        <p className="text-muted-foreground text-xs text-pretty">
          {m.trade_composer_preview_desc()}
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        {picks ? <TagBadges tags={previewTags(picks)} /> : null}
        {/* mounted from the start and polite, so the match line reads out as the picks change it */}
        <p aria-live="polite" className="max-w-prose text-sm text-pretty">
          {picks ? joinSentences(matchLines(picks)) : null}
        </p>
      </div>
      {request ? (
        <div className={cn("grid min-w-0 items-start gap-5", sides.length > 1 && "lg:grid-cols-2")}>
          {sides.map((side) =>
            side.itemOnly ? (
              <div
                key={side.role}
                className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-dashed p-3"
              >
                <SideHeading role={side.role} />
                <OfferRuleItem {...offerRule} holds={false} />
              </div>
            ) : side.slug === null ? (
              <UnstartedSide
                key={side.role}
                side={side}
                start={start}
                starter={starter}
                offerRule={side.role === "want" ? offerRule : null}
                onOpenSheet={openSheet}
                onCopyInto={openCopyInto}
                onFollow={
                  follow.choices(side.role).length > 0
                    ? (from) => openFollow(side.role, null, from)
                    : null
                }
              />
            ) : (
              <PickedSide
                key={side.role}
                side={{ ...side, slug: side.slug }}
                name={nameOf(side.slug, side.role)}
                postOnly={lists.find((entry) => entry.slug === side.slug)?.postOnly === true}
                offerRule={side.role === "want" ? offerRule : null}
                onOpenSheet={openSheet}
                onCopyInto={openCopyInto}
                onFollow={
                  follow.choices(side.role).length > 0
                    ? (from) => openFollow(side.role, side.slug, from)
                    : null
                }
                onStopFollow={(slug, name, from) => {
                  stopOpener.current = from;
                  setStopping({ role: side.role, slug, name, open: true });
                }}
              />
            ),
          )}
        </div>
      ) : null}

      <CopyIntoDialog
        slug={copyInto.slug}
        open={copyInto.open}
        onOpenChange={(open) => setCopyInto((prev) => ({ ...prev, open }))}
        finalFocus={copyFinalFocus}
      />
      <FollowListDialog
        key={following ? `${following.role}:${following.current ?? ""}` : "none"}
        choices={following ? follow.choices(following.role) : []}
        current={following?.current ?? null}
        titleOf={follow.titleOf}
        open={following?.open ?? false}
        onOpenChange={(open) => setFollowing((prev) => prev && { ...prev, open })}
        onFollow={(slug) => {
          if (following) follow.onFollow(following.role, slug);
        }}
        finalFocus={() =>
          followOpener.current?.isConnected
            ? followOpener.current
            : following
              ? sideFocus(following.role)
              : null
        }
      />
      <StopFollowDialog
        listName={stopping?.name ?? ""}
        open={stopping?.open ?? false}
        onOpenChange={(open) => setStopping((prev) => prev && { ...prev, open })}
        pending={starter.isPending || copy.isPending}
        onKeepCopy={keepCopy}
        onStartEmpty={() => {
          if (!stopping) return;
          follow.onStartEmpty(stopping.role);
          setStopping({ ...stopping, open: false });
        }}
        finalFocus={() =>
          stopOpener.current?.isConnected
            ? stopOpener.current
            : stopping
              ? sideFocus(stopping.role)
              : null
        }
      />
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetPopup
          side={bottom ? "bottom" : "right"}
          // a set height gives the picker's grid a bounded scroller; a phone takes all but the viewport's top gap
          className={
            bottom
              ? "h-[88dvh] max-sm:h-[calc(100dvh-(--spacing(12)))]"
              : sheet?.view === "rule-objekts"
                ? "sm:max-w-3xl"
                : "sm:max-w-lg"
          }
          finalFocus={finalFocus}
        >
          {sheet?.view === "add" ? (
            <AddObjektsSheet
              key={sheet.session}
              slug={sheet.slug}
              name={sheet.name}
              focusTitle={sheet.focusTitle}
              onDone={() => setSheetOpen(false)}
            />
          ) : sheet?.view === "rule" ? (
            <RuleForm
              key={sheet.session}
              slug={sheet.slug}
              listName={sheet.name}
              listRatio={sheet.listRatio}
              withRatio={sheet.withRatio}
              rule={sheet.rule}
              parts={SHEET_PARTS}
              onDone={() => setSheetOpen(false)}
            />
          ) : sheet?.view === "all" ? (
            <AllObjektsSheet
              key={sheet.session}
              slug={sheet.slug}
              name={sheet.name}
              ratio={sheet.ratio}
              onAdd={() =>
                openSheet(
                  { view: "add", slug: sheet.slug, name: sheet.name, focusTitle: true },
                  opener.current,
                )
              }
            />
          ) : sheet?.view === "rule-objekts" ? (
            <RuleObjektsSheet key={sheet.session} slug={sheet.slug} rule={sheet.rule} />
          ) : null}
        </SheetPopup>
      </Sheet>
    </section>
  );
}

const THUMB_GRID = "grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-1.5";

function SideHeading({ role, children }: { role: PreviewSide["role"]; children?: ReactNode }) {
  return (
    <h3
      className={cn(
        "flex min-w-0 items-baseline gap-1.5 text-xs uppercase",
        TONE_INK[LIST_TYPE_TONE[role]],
      )}
    >
      <span className="shrink-0">{LIST_TYPE_LABEL[role]()}</span>
      {children}
    </h3>
  );
}

type StartAction = "add" | "copy" | "rule";

/**
 * A side with no list yet. Add objekts, Copy from a list… and Add rule each make the side's list
 * first (`trade.startSide`) and then open what a started side opens on it.
 */
function UnstartedSide({
  side,
  start,
  starter,
  offerRule,
  onOpenSheet,
  onCopyInto,
  onFollow,
}: {
  side: PreviewSide;
  start: SideStart;
  starter: ReturnType<typeof useStartSide>;
  /** on a want side: the item, which counts the side as no want list until it holds something */
  offerRule: OfferRuleState | null;
  onOpenSheet: (view: SheetView, from?: HTMLElement | null) => void;
  onCopyInto: (slug: string, from: HTMLElement | null) => void;
  /** Follow a list…, null while the viewer has no list of the side's type */
  onFollow: ((from: HTMLElement) => void) | null;
}) {
  const { role, ratio } = side;
  const id = useId();
  const [action, setAction] = useState<StartAction | null>(null);
  const hasShelf = useShelfLists().length > 0;
  const block = start.block(role);
  const name = LIST_TYPE_LABEL[role]();

  const run = (
    next: StartAction,
    from: HTMLElement,
    then: (slug: string, from: HTMLElement) => void,
  ) => {
    setAction(next);
    starter.mutate(start.input(role), {
      onSuccess: ({ slug }) => {
        start.onStarted(role, slug);
        then(slug, from);
      },
      onSettled: () => setAction(null),
    });
  };
  const busy = starter.isPending;

  return (
    <div
      data-side={role}
      className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-dashed p-3"
    >
      <SideHeading role={role} />
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={block !== null || (busy && action !== "add")}
          loading={action === "add"}
          aria-describedby={block ? `${id}-reason` : undefined}
          onClick={(event) =>
            run("add", event.currentTarget, (slug, from) =>
              onOpenSheet({ view: "add", slug, name }, from),
            )
          }
        >
          <PlusIcon />
          {m.trade_composer_all_add()}
        </Button>
        {hasShelf ? (
          <Button
            variant="outline"
            size="sm"
            disabled={block !== null || (busy && action !== "copy")}
            loading={action === "copy"}
            aria-describedby={block ? `${id}-reason` : undefined}
            onClick={(event) =>
              run("copy", event.currentTarget, (slug, from) => onCopyInto(slug, from))
            }
          >
            <CopyIcon />
            {m.trade_composer_copy_into()}
          </Button>
        ) : null}
        {role === "want" ? (
          <Button
            variant="outline"
            size="sm"
            disabled={block !== null || (busy && action !== "rule")}
            loading={action === "rule"}
            aria-describedby={block ? `${id}-reason` : undefined}
            onClick={(event) =>
              run("rule", event.currentTarget, (slug, from) =>
                onOpenSheet(
                  { view: "rule", slug, name, listRatio: null, withRatio: ratio !== null },
                  from,
                ),
              )
            }
          >
            <PlusIcon />
            {m.rule_add()}
          </Button>
        ) : null}
        {onFollow ? (
          <Button
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={(event) => onFollow(event.currentTarget)}
          >
            <LinkIcon />
            {m.trade_composer_follow()}
          </Button>
        ) : null}
      </div>
      {block ? (
        <p id={`${id}-reason`} className="text-muted-foreground text-xs text-pretty">
          {block === "needs_profile"
            ? m.trade_composer_side_start_hint_profile()
            : m.trade_composer_side_start_hint_currency()}
        </p>
      ) : null}
      {offerRule ? <OfferRuleItem {...offerRule} holds={false} /> : null}
    </div>
  );
}

function PickedSide({
  side,
  name,
  postOnly,
  offerRule,
  onOpenSheet,
  onCopyInto,
  onFollow,
  onStopFollow,
}: {
  side: PreviewSide & { slug: string };
  /** the list's name, or for a post-only list the side's role */
  name: string;
  /** a post-only list is the post's own: no name, no Edit list */
  postOnly: boolean;
  /** on a want side: the item "Open to other offers" */
  offerRule: OfferRuleState | null;
  onOpenSheet: (view: SheetView, from?: HTMLElement | null) => void;
  onCopyInto: (slug: string, from: HTMLElement | null) => void;
  /** Follow a list…, here following another list or in place of the side's own */
  onFollow: ((from: HTMLElement) => void) | null;
  /** on a followed side: Stop following */
  onStopFollow: (slug: string, name: string, from: HTMLElement) => void;
}) {
  const hasShelf = useShelfLists().length > 0;
  const { slug, role, ratio } = side;
  const { data: stored } = useQuery(listFindOptions(slug, true));
  // every artist: the preview shows the whole list, as the post does
  const entries = useQuery(listEntriesOptions(slug, []));
  const listRatio = stored?.ratio ?? null;
  const total = entries.data?.length ?? 0;
  // a have or sale entry its owner can no longer trade is left out of the post (see the spec's
  // "Only what is still owned"), so the preview says so rather than promise it
  const { data: unshown } = useQuery(unshownEntriesOptions(slug, role !== "want"));
  const unshownIds = new Set(unshown?.entryIds ?? []);
  const unshownCount = entries.data?.filter((entry) => unshownIds.has(entry.entryId)).length ?? 0;
  const shown = entries.data?.slice(0, SHOWN) ?? [];
  const rest = total - shown.length;
  const [editOpen, setEditOpen] = useState(false);
  // Safari doesn't focus a clicked button, so the dialog's default return would land on the page
  const editButton = useRef<HTMLButtonElement>(null);
  const addTile = useRef<HTMLButtonElement>(null);
  const { actions, dialogs } = useSideDialogs({ slug, stored, side: ratio, fallback: addTile });
  // the same read as the side's rules, so a closed post's line knows whether Wants holds anything
  const rules = useQuery({ ...listRulesOptions(slug), enabled: offerRule !== null });
  const holds = total > 0 || (rules.data?.length ?? 0) > 0;

  return (
    <SideAddToList stored={stored}>
      <div data-side={role} className="flex min-w-0 flex-col gap-2.5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex min-w-0 items-center gap-1">
            <SideHeading role={role}>
              {postOnly ? null : (
                <>
                  <span aria-hidden className="text-muted-foreground shrink-0">
                    ·
                  </span>
                  <span className="text-foreground min-w-0 truncate normal-case" title={name}>
                    {name}
                  </span>
                </>
              )}
              {entries.data ? (
                <span className="text-muted-foreground shrink-0 tabular-nums">
                  {formatCount(total)}
                </span>
              ) : null}
            </SideHeading>
            {postOnly ? null : (
              <Button
                ref={editButton}
                variant="ghost"
                size="icon-xs"
                className="shrink-0"
                aria-label={m.trade_composer_edit_list({ list: name })}
                title={m.trade_composer_edit_list({ list: name })}
                onClick={() => setEditOpen(true)}
              >
                <PencilSimpleIcon />
              </Button>
            )}
            {postOnly ? null : (
              <Button
                variant="ghost"
                size="icon-xs"
                className="shrink-0"
                aria-label={m.trade_composer_stop_follow()}
                title={m.trade_composer_stop_follow()}
                onClick={(event) => onStopFollow(slug, name, event.currentTarget)}
              >
                <LinkBreakIcon />
              </Button>
            )}
            {onFollow ? (
              <Button
                variant="ghost"
                size="icon-xs"
                className="shrink-0"
                aria-label={m.trade_composer_follow()}
                title={m.trade_composer_follow()}
                onClick={(event) => onFollow(event.currentTarget)}
              >
                <LinkIcon />
              </Button>
            ) : null}
            {hasShelf ? (
              <Button
                variant="ghost"
                size="icon-xs"
                className="shrink-0"
                aria-label={m.trade_composer_copy_into()}
                title={m.trade_composer_copy_into()}
                onClick={(event) => onCopyInto(slug, event.currentTarget)}
              >
                <CopyIcon />
              </Button>
            ) : null}
            {total > 0 ? (
              <Button
                variant="ghost"
                size="icon-xs"
                className="shrink-0"
                aria-label={m.trade_composer_select_list({ list: name })}
                title={m.trade_composer_select_list({ list: name })}
                onClick={(event) =>
                  onOpenSheet({ view: "all", slug, name, ratio }, event.currentTarget)
                }
              >
                <CheckSquareIcon />
              </Button>
            ) : null}
          </div>
          {postOnly ? null : (
            <p className="text-muted-foreground text-xs text-pretty">
              {m.trade_composer_follows_list()}
            </p>
          )}
          {ratio && stored ? <ListRatioControl stored={stored} side={ratio} /> : null}
        </div>

        {role === "want" ? (
          <PreviewRules
            slug={slug}
            listRatio={listRatio}
            ratio={ratio}
            onAddRule={() =>
              onOpenSheet({ view: "rule", slug, name, listRatio, withRatio: ratio !== null })
            }
            onEditRule={(rule, from) =>
              onOpenSheet(
                { view: "rule", slug, name, listRatio, withRatio: ratio !== null, rule },
                from,
              )
            }
            onSeeObjekts={(rule, from) => onOpenSheet({ view: "rule-objekts", slug, rule }, from)}
          />
        ) : null}

        {entries.isError ? (
          <LoadError
            bordered={false}
            error={entries.error}
            onRetry={() => void entries.refetch()}
          />
        ) : entries.isPending ? (
          <div className={THUMB_GRID}>
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="rounded-photocard aspect-photocard" />
            ))}
          </div>
        ) : (
          <ul data-entry-grid="" className={THUMB_GRID}>
            <li className="@container min-w-0">
              <button
                ref={addTile}
                type="button"
                data-add-tile={slug}
                aria-label={m.trade_composer_add_tile({ list: name })}
                title={m.trade_composer_add_tile({ list: name })}
                onClick={(event) => onOpenSheet({ view: "add", slug, name }, event.currentTarget)}
                className={cn(
                  TILE,
                  "hover:text-foreground hover:border-foreground/40 hover:bg-muted focus-visible:ring-ring w-full border border-dashed bg-transparent outline-none focus-visible:ring-2",
                )}
              >
                <PlusIcon aria-hidden className="size-5" />
              </button>
            </li>
            {shown.map((entry) => (
              <li key={entry.entryId} className="min-w-0">
                <EntryThumb entry={entry} side={ratio} listRatio={listRatio} actions={actions} />
              </li>
            ))}
            {rest > 0 ? (
              <li className="@container min-w-0">
                <button
                  type="button"
                  data-entry-more=""
                  onClick={(event) =>
                    onOpenSheet({ view: "all", slug, name, ratio }, event.currentTarget)
                  }
                  className={cn(
                    TILE,
                    "hover:text-foreground focus-visible:ring-ring w-full text-xs outline-none focus-visible:ring-2",
                  )}
                >
                  <MoreCount count={rest} />
                </button>
              </li>
            ) : null}
          </ul>
        )}
        {unshownCount > 0 ? (
          <p className="text-muted-foreground flex items-start gap-1.5 text-xs text-pretty">
            <WarningIcon aria-hidden className="text-warning-foreground mt-px size-3.5 shrink-0" />
            {unshownCount === total
              ? m.trade_composer_unshown_all()
              : unshownCount === 1
                ? m.trade_composer_unshown_one()
                : m.trade_composer_unshown_some({
                    count: formatCount(unshownCount),
                  })}
          </p>
        ) : null}
        {offerRule ? <OfferRuleItem {...offerRule} holds={holds} /> : null}
        {postOnly ? null : (
          <EditListDialog
            slug={slug}
            open={editOpen}
            onOpenChange={setEditOpen}
            showTradeLine={false}
            finalFocus={editButton}
          />
        )}
        {dialogs}
      </div>
    </SideAddToList>
  );
}
