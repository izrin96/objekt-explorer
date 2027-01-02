import {
  CheckSquareIcon,
  CopyIcon,
  DotsThreeIcon,
  LinkBreakIcon,
  LinkIcon,
  PencilSimpleIcon,
  PlusIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import type { PlanList } from "@repo/api/schemas/trade-post";
import type { FollowedRatio } from "@repo/api/schemas/trade-ratio";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type ReactNode, type Ref, useEffect, useId, useRef, useState } from "react";

import { MoreCount } from "@/components/shared/more-count";
import { Button } from "@/components/ui/button";
import { Menu, MenuItem, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { Sheet, SheetPopup } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { toastManager } from "@/components/ui/toast";
import { EditListDialog } from "@/features/list/edit-list-dialog";
import { FixSets } from "@/features/list/fix-sets-dialog";
import { LIST_TYPE_LABEL, LIST_TYPE_TONE } from "@/features/list/list-type-labels";
import { listEntriesOptions, listFindOptions } from "@/features/list/queries";
import { type RatioSide } from "@/features/list/ratio-text";
import { RemoveLeftOut } from "@/features/list/remove-left-out";
import { listRulesOptions } from "@/features/list/rules/queries";
import { RuleForm, SHEET_PARTS } from "@/features/list/rules/rule-dialog";
import { looseOf } from "@/features/list/set-entries";
import { setListTerms } from "@/features/list/set-label";
import { SetMemberActions } from "@/features/list/set-member-actions";
import { TagBadges } from "@/features/list/tag-label";
import { splitLeftOut, untransferableOf } from "@/features/list/untransferable";
import { entryTiles } from "@/features/list/want-tiles";
import { AddTile } from "@/features/objekt/add-tile";
import { TILE } from "@/features/objekt/thumb-grid";
import { useShelfLists, useUserProfiles } from "@/features/user/hooks";
import { focusIfLost } from "@/lib/a11y";
import { isSameAddress } from "@/lib/address";
import { formatCount } from "@/lib/number";
import { TONE_INK } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { useCopyInto, useStartSide } from "../actions";
import type { PostInput } from "../composer-choice";
import { LoadError } from "../load-error";
import { previewTags } from "../post-kind-text";
import { unshownEntriesOptions } from "../queries";
import { SetTiles } from "../set-tile";
import { entrySetViews } from "../set-tiles";
import { AddObjektsSheet } from "./add-objekts";
import { afterAdd, heldKeys, type Kept, NOTHING_KEPT, withoutHeld } from "./add-objekts-request";
import { AllObjektsSheet } from "./all-objekts";
import { CopyIntoDialog } from "./copy-into-dialog";
import type { FollowChoice } from "./follow-choices";
import { FollowListDialog } from "./follow-list-dialog";
import { OfferRuleItem } from "./offer-rule-item";
import { type OfferRuleLine, type OfferRuleRemove, type Wants, wantsOf } from "./offer-rule-state";
import { EntryThumb, SideAddToList } from "./preview-entries";
import { PreviewRules, type Rule, RuleObjektsSheet } from "./preview-rules";
import { type PreviewSide, previewSides } from "./preview-sides";
import { sideFollows } from "./ratio-line";
import { RatioLine, type RatioLineProps, SideRatio } from "./ratio-line-item";
import type { SideDraft, StartBlock } from "./side-draft";
import { StopFollowDialog } from "./stop-follow-dialog";
import { unpricedIds } from "./unpriced";
import { useSideDialogs } from "./use-side-dialogs";

const SHOWN = 22;

type SheetView =
  | {
      view: "add";
      slug: string;
      name: string;
      focusTitle?: boolean;
    }
  | {
      view: "rule";
      slug: string;
      name: string;
      withRatio: boolean;
      rule?: Rule;
    }
  | { view: "rule-objekts"; slug: string; rule: Rule }
  | { view: "all"; slug: string; name: string; ratio: RatioSide | null; ticked?: number[] };

export type SideStart = {
  block: (role: PreviewSide["role"]) => StartBlock | null;
  input: (
    role: PreviewSide["role"],
    settings?: Partial<SideDraft>,
  ) => Parameters<ReturnType<typeof useStartSide>["mutate"]>[0];
  onStarted: (role: PreviewSide["role"], slug: string) => void;
};

export type FollowState = {
  choices: (role: PreviewSide["role"]) => FollowChoice[];
  titleOf: (anchor: string) => string;
  onFollow: (role: PreviewSide["role"], slug: string) => void;
  onStartEmpty: (role: PreviewSide["role"]) => void;
};

export type OfferRuleState = {
  open: boolean;
  remove: OfferRuleRemove;
  holds: boolean;
  line: OfferRuleLine | null;
  onChange: (open: boolean) => void;
};

export type PreviewRatio = RatioLineProps & {
  sellWants: number | null;
  onCopied: (side: RatioSide, source: string, replaces?: boolean) => void;
};

export function ComposerPreview({
  request,
  lists,
  start,
  follow,
  offerRule,
  ratio,
  className,
}: {
  request: PostInput;
  lists: PlanList[];
  start: SideStart;
  follow: FollowState;
  offerRule: OfferRuleState;
  ratio: PreviewRatio;
  className?: string;
}) {
  const id = useId();
  const queryClient = useQueryClient();
  const starter = useStartSide();
  const copy = useCopyInto();
  const [sheet, setSheet] = useState<(SheetView & { session: number }) | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [kept, setKept] = useState<Record<string, Kept<ValidObjekt>>>({});
  const keep = (slug: string, update: (prev: Kept<ValidObjekt>) => Kept<ValidObjekt>) =>
    setKept((all) => ({ ...all, [slug]: update(all[slug] ?? NOTHING_KEPT) }));
  const opener = useRef<HTMLElement | null>(null);
  // the sheet now up, which an Add that finishes late compares itself with
  const session = useRef(0);
  const section = useRef<HTMLElement>(null);
  const bottom = sheet?.view === "add" || sheet?.view === "all";
  const finalFocus = () => {
    if (opener.current?.isConnected) return opener.current;
    if (!sheet) return null;
    const find = (control: "rule" | "tile") =>
      section.current?.querySelector<HTMLElement>(
        `[data-add-${control}="${CSS.escape(sheet.slug)}"]`,
      );
    // a rule form opened as the side started: its button is the started side's by now
    return (sheet.view === "rule" ? find("rule") : null) ?? find("tile") ?? null;
  };
  const [copyInto, setCopyInto] = useState<{ slug: string | null; open: boolean }>({
    slug: null,
    open: false,
  });
  const copyOpener = useRef<HTMLElement | null>(null);
  const copyFinalFocus = () => {
    if (copyOpener.current?.isConnected) return copyOpener.current;
    const find = (control: "copy" | "tile") =>
      section.current?.querySelector<HTMLElement>(
        `[data-add-${control}="${CSS.escape(copyInto.slug ?? "")}"]`,
      );
    // copied as the side started: its button is the started side's by now
    return find("copy") ?? find("tile") ?? null;
  };
  const openCopyInto = (slug: string, from: HTMLElement | null) => {
    copyOpener.current = from;
    setCopyInto({ slug, open: true });
  };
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
                  onSuccess: () => {
                    if (role !== "sale") ratio.onCopied(role, followed, true);
                  },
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
    if (view.view === "add" && kept[view.slug]) {
      const entries = queryClient.getQueryData(listEntriesOptions(view.slug, []).queryKey) ?? [];
      const held = heldKeys(
        entries.map((entry) => ({
          slug: entry.slug,
          tokenId: "tokenId" in entry ? entry.tokenId : undefined,
        })),
      );
      keep(view.slug, (prev) => ({ ...prev, ticked: withoutHeld(prev.ticked, held) }));
    }
    session.current += 1;
    setSheet({ ...view, session: session.current });
    setSheetOpen(true);
  };

  const picks = {
    kind: request.kind,
    have: request.have !== null,
    want: request.want !== null,
    sale: request.sale !== null,
    alsoPay: request.alsoPay,
    alsoSwap: request.alsoSwap === true,
  };
  const nameOf = (slug: string, role: PreviewSide["role"]) => {
    const list = lists.find((entry) => entry.slug === slug);
    return list?.postOnly ? LIST_TYPE_LABEL[role]() : (list?.name ?? slug);
  };
  const sides = previewSides(request);
  const followsOf = (side: RatioSide | null): FollowedRatio =>
    side === null
      ? null
      : ratio.line.kind === "off"
        ? ratio.sellWants
        : sideFollows(ratio.line, side);

  return (
    <section
      ref={section}
      aria-labelledby={`${id}-heading`}
      className={cn("flex min-w-0 flex-col gap-4 rounded-xl border p-4 sm:p-5", className)}
    >
      <div className="flex flex-col gap-0.5">
        <h2 id={`${id}-heading`} className="font-display text-base font-semibold">
          {m.trade_composer_preview_heading()}
        </h2>
        {request.replaces ? (
          <p className="text-muted-foreground text-xs text-pretty">
            {m.trade_composer_preview_desc()}
          </p>
        ) : null}
      </div>
      <TagBadges tags={previewTags(picks)} />
      <RatioLine line={ratio.line} sides={picks} onTyped={ratio.onTyped} />
      <div className={cn("grid min-w-0 items-start gap-5", sides.length > 1 && "lg:grid-cols-2")}>
        {sides.map((side) =>
          side.itemOnly ? (
            <div
              key={side.role}
              className="flex min-w-0 flex-col gap-2.5 rounded-lg border border-dashed p-3"
            >
              <SideHeading role={side.role} />
              <OfferRuleItem {...offerRule} />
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
              follows={followsOf(side.ratio)}
              sell={request.kind === "sell"}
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

      <CopyIntoDialog
        slug={copyInto.slug}
        onCopied={(source) => {
          const role = sides.find((side) => side.slug === copyInto.slug)?.ratio;
          if (role) ratio.onCopied(role, source);
        }}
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
              onDone={() => {
                if (session.current === sheet.session) setSheetOpen(false);
              }}
              kept={kept[sheet.slug] ?? NOTHING_KEPT}
              onKeep={(update) => keep(sheet.slug, update)}
              onAdded={(sent) => keep(sheet.slug, (prev) => afterAdd(prev, sent))}
            />
          ) : sheet?.view === "rule" ? (
            <RuleForm
              key={sheet.session}
              slug={sheet.slug}
              listName={sheet.name}
              follows={sheet.withRatio ? followsOf("want") : null}
              withRatio={sheet.withRatio}
              rule={sheet.rule}
              parts={SHEET_PARTS}
              description={m.trade_composer_rule_desc()}
              onDone={() => setSheetOpen(false)}
            />
          ) : sheet?.view === "all" ? (
            <AllObjektsSheet
              key={sheet.session}
              slug={sheet.slug}
              name={sheet.name}
              ratio={sheet.ratio}
              follows={followsOf(sheet.ratio)}
              initialTicked={sheet.ticked}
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
      className={cn("flex min-w-0 items-baseline gap-1.5 text-xs", TONE_INK[LIST_TYPE_TONE[role]])}
    >
      <span className="shrink-0">{LIST_TYPE_LABEL[role]()}</span>
      {children}
    </h3>
  );
}

type StartAction = "add" | "copy" | "rule";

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
  offerRule: OfferRuleState | null;
  onOpenSheet: (view: SheetView, from?: HTMLElement | null) => void;
  onCopyInto: (slug: string, from: HTMLElement | null) => void;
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
      <EmptySideButtons
        blocked={block !== null}
        reasonId={`${id}-reason`}
        busy={busy}
        running={action}
        onAdd={(from) =>
          run("add", from, (slug, opener) => onOpenSheet({ view: "add", slug, name }, opener))
        }
        onCopy={
          hasShelf ? (from) => run("copy", from, (slug, opener) => onCopyInto(slug, opener)) : null
        }
        onRule={
          role === "want"
            ? (from) =>
                run("rule", from, (slug, opener) =>
                  onOpenSheet({ view: "rule", slug, name, withRatio: ratio !== null }, opener),
                )
            : null
        }
        onFollow={onFollow}
      />
      {block ? (
        <p id={`${id}-reason`} className="text-muted-foreground text-xs text-pretty">
          {block === "needs_profile" ? (
            <ProfileLink />
          ) : (
            m.trade_composer_side_start_hint_currency()
          )}
        </p>
      ) : null}
      {offerRule ? <OfferRuleItem {...offerRule} /> : null}
    </div>
  );
}

function EmptySideButtons({
  slug,
  addRef,
  blocked = false,
  reasonId,
  busy = false,
  running = null,
  onAdd,
  onCopy,
  onRule,
  onFollow,
}: {
  slug?: string;
  addRef?: Ref<HTMLButtonElement>;
  blocked?: boolean;
  reasonId?: string;
  busy?: boolean;
  running?: StartAction | null;
  onAdd: (from: HTMLElement) => void;
  onCopy: ((from: HTMLElement) => void) | null;
  onRule: ((from: HTMLElement) => void) | null;
  onFollow: ((from: HTMLElement) => void) | null;
}) {
  const starts = (action: StartAction) => ({
    variant: "outline" as const,
    size: "sm" as const,
    disabled: blocked || (busy && running !== action),
    loading: running === action,
    "aria-describedby": blocked ? reasonId : undefined,
  });
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        {...starts("add")}
        ref={addRef}
        data-add-tile={slug}
        onClick={(event) => onAdd(event.currentTarget)}
      >
        <PlusIcon />
        {m.trade_composer_all_add()}
      </Button>
      {onCopy ? (
        <Button
          {...starts("copy")}
          data-add-copy={slug}
          onClick={(event) => onCopy(event.currentTarget)}
        >
          <CopyIcon />
          {m.trade_composer_copy_into()}
        </Button>
      ) : null}
      {onRule ? (
        <Button
          {...starts("rule")}
          data-add-rule={slug}
          onClick={(event) => onRule(event.currentTarget)}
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
  );
}

const UNSHOWN_ICON = (
  <WarningIcon aria-hidden className="text-warning-foreground mt-px size-3.5 shrink-0" />
);

function UnshownNote({ children }: { children: string }) {
  return (
    <p className="text-muted-foreground flex items-start gap-1.5 text-xs text-pretty">
      {UNSHOWN_ICON}
      {children}
    </p>
  );
}

function ProfileLink() {
  return (
    <Link
      to="/account/profiles"
      className="text-foreground inline-block py-1 underline underline-offset-2"
    >
      {m.trade_composer_side_start_hint_profile()}
    </Link>
  );
}

function PickedSide({
  side,
  name,
  postOnly,
  follows,
  sell,
  offerRule,
  onOpenSheet,
  onCopyInto,
  onFollow,
  onStopFollow,
}: {
  side: PreviewSide & { slug: string };
  name: string;
  postOnly: boolean;
  follows: FollowedRatio;
  sell: boolean;
  offerRule: OfferRuleState | null;
  onOpenSheet: (view: SheetView, from?: HTMLElement | null) => void;
  onCopyInto: (slug: string, from: HTMLElement | null) => void;
  onFollow: ((from: HTMLElement) => void) | null;
  onStopFollow: (slug: string, name: string, from: HTMLElement) => void;
}) {
  const hasShelf = useShelfLists().length > 0;
  const profiles = useUserProfiles();
  const { slug, role, ratio } = side;
  const { data: stored, isPending: storedPending } = useQuery(listFindOptions(slug, true));
  const entries = useQuery(listEntriesOptions(slug, []));
  const total = entries.data?.length ?? 0;
  const rules = useQuery({ ...listRulesOptions(slug), enabled: role === "want" });
  const holds = wantsOf(slug, entries.data?.length, role === "want" ? rules.data?.length : 0);
  const empty = holds === "empty";
  const loading = entries.isPending || (role === "want" && total === 0 && rules.isPending);
  const { data: unshown } = useQuery(unshownEntriesOptions(slug, role !== "want"));
  const unshownIds = new Set(unshown?.entryIds ?? []);
  const left = (entries.data ?? []).filter((entry) => unshownIds.has(entry.entryId));
  const untransferable = role === "want" ? [] : untransferableOf(entries.data ?? []);
  const untransferableLeftOut =
    untransferable.length > 0 && untransferable.every((entry) => unshownIds.has(entry.entryId));
  const listProfileIsLinked = profiles.some(
    (profile) => stored?.profileAddress && isSameAddress(profile.address, stored.profileAddress),
  );
  const leftOut = splitLeftOut(left, listProfileIsLinked);
  // no single reason's line would cover the side, so one line says none will show
  const noneForMixedReasons =
    left.length === total && Object.values(leftOut).filter((group) => group.length > 0).length > 1;
  const unowned = noneForMixedReasons ? [] : leftOut.unowned;
  const unsureCount = noneForMixedReasons ? total : leftOut.unknown.length;
  const tiles = entryTiles(looseOf(entries.data ?? []), role === "want");
  const shown = tiles.slice(0, SHOWN);
  const rest = tiles.length - shown.length;
  const [editOpen, setEditOpen] = useState(false);
  // Safari doesn't focus a clicked button, so the dialog's default return would miss it.
  const menuButton = useRef<HTMLButtonElement>(null);
  const addTile = useRef<HTMLButtonElement>(null);
  const held = useRef<Wants>("unread");
  // a side that empties or fills swaps its controls, sometimes after a dialog gave one focus
  useEffect(() => {
    if (holds === "unread") return;
    if (held.current !== "unread" && held.current !== holds) focusIfLost(() => addTile.current);
    held.current = holds;
  });
  const { actions, setTileActions, dialogs, currency } = useSideDialogs({
    slug,
    entries: entries.data ?? [],
    stored,
    side: ratio,
    follows,
    fallback: addTile,
  });
  const listTerms = setListTerms({ side: ratio, currency, follows });
  const unpriced = role === "sale" ? unpricedIds(entries.data ?? [], currency) : [];
  const sets = entrySetViews(stored ? (entries.data ?? []) : [], listTerms);
  const openAll = (from: HTMLElement | null) =>
    onOpenSheet({ view: "all", slug, name, ratio }, from);
  const openRuleForm = (from?: HTMLElement | null, rule?: Rule) =>
    onOpenSheet({ view: "rule", slug, name, withRatio: ratio !== null, rule }, from);
  const hasMenu = !postOnly || (!empty && (onFollow !== null || hasShelf));
  const fromMenu = (open: (from: HTMLElement) => void) => () => {
    if (menuButton.current) open(menuButton.current);
  };

  return (
    <SideAddToList stored={stored}>
      <div
        data-side={role}
        className={cn(
          "flex min-w-0 flex-col gap-2.5",
          empty && "rounded-lg border border-dashed p-3",
        )}
      >
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex min-w-0 items-center gap-1">
            <SideHeading role={role}>
              {postOnly ? null : (
                <>
                  <span aria-hidden className="text-muted-foreground shrink-0">
                    ·
                  </span>
                  <span className="text-foreground min-w-0 truncate" title={name}>
                    {name}
                  </span>
                </>
              )}
              {total > 0 ? (
                <span className="text-muted-foreground shrink-0 tabular-nums">
                  {formatCount(total)}
                </span>
              ) : null}
            </SideHeading>
            {total > 0 ? (
              <Button
                variant="ghost"
                size="xs"
                className="shrink-0"
                aria-label={m.trade_composer_select_list({ list: name })}
                onClick={(event) => openAll(event.currentTarget)}
              >
                <CheckSquareIcon />
                {m.selection_start()}
              </Button>
            ) : null}
            {hasMenu ? (
              <Menu>
                <MenuTrigger
                  ref={menuButton}
                  render={<Button variant="ghost" size="icon-xs" className="shrink-0" />}
                  aria-label={m.list_row_more_actions({ name })}
                  title={m.list_row_more_actions({ name })}
                >
                  <DotsThreeIcon weight="bold" />
                </MenuTrigger>
                <MenuPopup align="end" className="min-w-44">
                  {postOnly ? null : (
                    <>
                      <MenuItem onClick={() => setEditOpen(true)}>
                        <PencilSimpleIcon />
                        {m.list_edit_title()}
                      </MenuItem>
                      <MenuItem onClick={fromMenu((from) => onStopFollow(slug, name, from))}>
                        <LinkBreakIcon />
                        {m.trade_composer_stop_follow()}
                      </MenuItem>
                    </>
                  )}
                  {onFollow && !empty ? (
                    <MenuItem onClick={fromMenu(onFollow)}>
                      <LinkIcon />
                      {m.trade_composer_follow()}
                    </MenuItem>
                  ) : null}
                  {hasShelf && !empty ? (
                    <MenuItem onClick={fromMenu((from) => onCopyInto(slug, from))}>
                      <CopyIcon />
                      {m.trade_composer_copy_into()}
                    </MenuItem>
                  ) : null}
                </MenuPopup>
              </Menu>
            ) : null}
          </div>
          {postOnly ? null : (
            <p className="text-muted-foreground text-xs text-pretty">
              {m.trade_composer_follows_list()}
            </p>
          )}
          {role !== "want" && profiles.length === 0 ? (
            <p className="text-xs">
              <ProfileLink />
            </p>
          ) : null}
          {ratio && stored && typeof follows === "number" ? (
            <SideRatio stored={stored} side={ratio} ratio={follows} removable={sell} />
          ) : null}
        </div>

        {role === "want" && !loading ? (
          <PreviewRules
            slug={slug}
            follows={follows}
            ratio={ratio}
            empty={empty}
            fallback={() => addTile.current}
            onAddRule={() => openRuleForm()}
            onEditRule={(rule, from) => openRuleForm(from, rule)}
            onSeeObjekts={(rule, from) => onOpenSheet({ view: "rule-objekts", slug, rule }, from)}
          />
        ) : null}

        {entries.isError ? (
          <LoadError
            bordered={false}
            error={entries.error}
            onRetry={() => void entries.refetch()}
          />
        ) : loading ? (
          <div className={THUMB_GRID}>
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} className="rounded-photocard aspect-photocard" />
            ))}
          </div>
        ) : empty ? (
          <EmptySideButtons
            slug={slug}
            addRef={addTile}
            onAdd={(from) => onOpenSheet({ view: "add", slug, name }, from)}
            onCopy={hasShelf ? (from) => onCopyInto(slug, from) : null}
            onRule={role === "want" ? (from) => openRuleForm(from) : null}
            onFollow={onFollow}
          />
        ) : (
          <div data-entry-grid="" className="contents">
            {sets.sets.length > 0 ? (
              <SetTiles
                sets={sets.sets}
                more={sets.more}
                onMore={openAll}
                onRest={openAll}
                actions={(setId, from) => (
                  <SetMemberActions
                    members={(entries.data ?? []).filter((entry) => entry.set?.id === setId)}
                    from={from}
                    actions={setTileActions}
                  />
                )}
              />
            ) : null}
            <ul className={THUMB_GRID}>
              <li className="@container min-w-0">
                <AddTile
                  ref={addTile}
                  data-add-tile={slug}
                  aria-label={m.trade_composer_add_tile({ list: name })}
                  title={m.trade_composer_add_tile({ list: name })}
                  onClick={(event) => onOpenSheet({ view: "add", slug, name }, event.currentTarget)}
                />
              </li>
              {shown.map((tile) => (
                <li key={tile[0].entryId} className="min-w-0">
                  <EntryThumb
                    tile={tile}
                    side={ratio}
                    follows={follows}
                    actions={actions}
                    version={role === "want" ? tile[0].version : undefined}
                  />
                </li>
              ))}
              {rest > 0 ? (
                <li className="@container min-w-0">
                  <button
                    type="button"
                    data-entry-more=""
                    onClick={(event) => openAll(event.currentTarget)}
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
          </div>
        )}
        {unpriced.length > 0 ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-muted-foreground text-xs text-pretty">
              {unpriced.length === 1
                ? m.trade_composer_unpriced_one()
                : m.trade_composer_unpriced_some({ count: formatCount(unpriced.length) })}
            </p>
            <Button
              variant="outline"
              size="xs"
              onClick={(event) =>
                onOpenSheet(
                  { view: "all", slug, name, ratio, ticked: unpriced },
                  event.currentTarget,
                )
              }
            >
              {m.filter_set_price()}
            </Button>
          </div>
        ) : null}
        <RemoveLeftOut
          objekts={unowned}
          slug={slug}
          finalFocus={() => addTile.current}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
          icon={UNSHOWN_ICON}
          text={
            unowned.length === total
              ? m.trade_composer_unowned_all({ count: formatCount(total) })
              : unowned.length === 1
                ? m.trade_composer_unowned_one()
                : m.trade_composer_unowned_some({ count: formatCount(unowned.length) })
          }
          removeLabel={
            unowned.length === 1
              ? m.trade_composer_unowned_remove_one()
              : m.trade_composer_unowned_remove_some({ count: formatCount(unowned.length) })
          }
          title={m.trade_composer_unowned_remove_title()}
          description={m.trade_composer_unowned_remove_description()}
        />
        {!storedPending && unsureCount > 0 ? (
          <UnshownNote>
            {unsureCount === total
              ? m.trade_composer_unshown_all()
              : m.trade_composer_unshown_some({ count: formatCount(unsureCount) })}
          </UnshownNote>
        ) : null}
        <FixSets
          entries={entries.data ?? []}
          slug={slug}
          sale={role === "sale"}
          listTerms={listTerms}
          finalFocus={() => addTile.current}
          className="flex flex-wrap items-center gap-x-3 gap-y-2"
        />
        <RemoveLeftOut
          objekts={untransferable}
          slug={slug}
          finalFocus={() => addTile.current}
          className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
          {...(untransferableLeftOut &&
            !noneForMixedReasons && {
              icon: UNSHOWN_ICON,
              text:
                untransferable.length === total
                  ? m.trade_composer_untransferable_all({ count: formatCount(total) })
                  : untransferable.length === 1
                    ? m.trade_composer_untransferable_one()
                    : m.trade_composer_untransferable_some({
                        count: formatCount(untransferable.length),
                      }),
            })}
        />
        {offerRule ? <OfferRuleItem {...offerRule} /> : null}
        {postOnly ? null : (
          <EditListDialog
            slug={slug}
            open={editOpen}
            onOpenChange={setEditOpen}
            showTradeLine={false}
            finalFocus={menuButton}
          />
        )}
        {dialogs}
      </div>
    </SideAddToList>
  );
}
