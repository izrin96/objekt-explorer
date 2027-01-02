import { CaretDownIcon, DotsThreeIcon } from "@phosphor-icons/react";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  type ReactNode,
  type Ref,
  type RefObject,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { WindowVirtualizer } from "virtua";

import { InfiniteSentinel } from "@/components/shared/infinite-sentinel";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Menu, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { Spinner } from "@/components/ui/spinner";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { useElementSize } from "@/hooks/use-element-size";
import { formatCount } from "@/lib/number";
import type { client } from "@/lib/orpc";
import { refusalText } from "@/lib/refusal";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { LIST_TITLE_ID } from "../list-header";
import { RatioChip } from "../ratio-chip";
import { appliedRatio } from "../ratio-text";
import { useListOwned } from "../use-list-owned";
import { useListTarget } from "../use-list-target";
import { ConfirmRule } from "./confirm-rule";
import { ruleObjektsOptions } from "./queries";
import { RuleDialog } from "./rule-dialog";
import { RuleFace } from "./rule-face";
import { shortNo } from "./rule-face-text";
import { mergeRulePages, ruleColumns, ruleRows } from "./rule-layout";
import { RuleMenuItems } from "./rule-menu-items";
import { useRuleFaceText } from "./use-rule-face-text";
import { emptyRuleText, fadedNote, useRuleText } from "./words";

type Rule = Awaited<ReturnType<typeof client.list.rules>>[number];

const FIRST_RULES = 8;

export function RulesStrip({
  rules,
  opensSingle,
  matched,
  matchesToggle,
}: {
  rules: readonly Rule[] | undefined;
  opensSingle: boolean | undefined;
  matched: { count: number; tiles: ReactNode } | null;
  matchesToggle: RefObject<HTMLButtonElement | null>;
}) {
  const [showAll, setShowAll] = useState(false);
  const [openRuleId, setOpenRuleId] = useState<number | null>();
  const [closedByMatches, setClosedByMatches] = useState(0);
  const firstHidden = useRef<HTMLButtonElement>(null);
  const headingId = useId();

  if (openRuleId === undefined && rules && opensSingle !== undefined) {
    setOpenRuleId(opensSingle && rules.length === 1 ? rules[0]!.id : null);
  }

  const reopeningPushesToggleAway = !opensSingle;
  if (matched && openRuleId != null && reopeningPushesToggleAway) {
    setOpenRuleId(null);
    setClosedByMatches(closedByMatches + 1);
  }
  useLayoutEffect(() => {
    if (closedByMatches > 0) matchesToggle.current?.scrollIntoView({ block: "nearest" });
  }, [closedByMatches, matchesToggle]);

  if (!rules || rules.length === 0 || matched?.count === 0) return null;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-1">
      <h2 id={headingId} className="flex items-baseline gap-2 text-sm font-semibold">
        {m.rules_heading()}
        <span className="sr-only">: </span>
        <span className="text-muted-foreground text-xs font-normal">
          {formatCount(matched?.count ?? rules.length)}
        </span>
      </h2>
      {matched ? (
        matched.tiles
      ) : (
        <>
          <ul className="-mx-2 grid grid-flow-row-dense grid-cols-[repeat(auto-fill,minmax(min(100%,20rem),1fr))] gap-x-4">
            {(showAll ? rules : rules.slice(0, FIRST_RULES)).map((rule, i) => (
              <RuleRow
                key={rule.id}
                rule={rule}
                expanded={rule.id === openRuleId}
                closeAtOnce={openRuleId != null && rule.id !== openRuleId}
                onExpandedChange={(expanded) => setOpenRuleId(expanded ? rule.id : null)}
                tileRef={i === FIRST_RULES ? firstHidden : undefined}
              />
            ))}
          </ul>
          {rules.length > FIRST_RULES && !showAll ? (
            <Button
              variant="outline"
              size="sm"
              className="w-fit"
              onClick={() => {
                flushSync(() => setShowAll(true));
                firstHidden.current?.focus();
              }}
            >
              {m.rules_show_all({ count: formatCount(rules.length) })}
            </Button>
          ) : null}
        </>
      )}
    </section>
  );
}

function holdInPlace(element: HTMLElement | null, change: () => void) {
  const top = () => element?.getBoundingClientRect().top ?? 0;
  const before = top();
  flushSync(change);
  window.scrollBy({ top: top() - before, behavior: "instant" });
}

function RuleRow({
  rule,
  expanded,
  closeAtOnce,
  onExpandedChange,
  tileRef,
}: {
  rule: Rule;
  expanded: boolean;
  closeAtOnce: boolean;
  onExpandedChange: (expanded: boolean) => void;
  tileRef?: Ref<HTMLButtonElement>;
}) {
  const ruleText = useRuleText();
  const text = useRuleFaceText()(rule, { total: rule.canMatch });
  const list = useListTarget();
  const isOwner = useListOwned();
  const rowRef = useRef<HTMLDivElement>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [confirm, setConfirm] = useState<"delete" | "detach" | null>(null);
  const follows = list.postRatio ?? list.ratio ?? null;
  const ratio = appliedRatio(rule.ratio, follows);

  const details = [
    rule.kind === "set" && rule.class !== null && rule.range
      ? rule.range.from === rule.range.to
        ? shortNo(rule.artist, rule.season, rule.range.from)
        : `${shortNo(rule.artist, rule.season, rule.range.from)}–${shortNo(rule.artist, rule.season, rule.range.to)}`
      : null,
    rule.skipOwned
      ? rule.owned > 0
        ? isOwner
          ? m.rule_skips_owned({ count: formatCount(rule.owned) })
          : m.rule_skips_owned_theirs({ count: formatCount(rule.owned) })
        : null
      : isOwner
        ? m.rule_includes_owned()
        : m.rule_includes_owned_theirs(),
  ].filter((part) => part !== null);

  const changeExpanded = (next: boolean) =>
    holdInPlace(rowRef.current, () => onExpandedChange(next));

  return (
    <Collapsible open={expanded} onOpenChange={changeExpanded} render={<li />} className="contents">
      <div ref={rowRef} className="flex min-w-0 items-center gap-1 py-1">
        <CollapsibleTrigger
          ref={tileRef}
          className={cn(
            "focus-visible:ring-ring flex min-w-0 flex-1 items-center gap-2 self-stretch rounded-lg p-2 outline-none focus-visible:ring-2",
            expanded ? "bg-muted" : "hover:bg-muted/48",
          )}
        >
          <span className="min-w-0 flex-1">
            <RuleFace
              text={text}
              samples={rule.samples}
              details={details.join(" · ")}
              chip={
                ratio ? (
                  <RatioChip
                    ratio={ratio.ratio}
                    side="want"
                    owner={isOwner}
                    inherited={ratio.inherited}
                    rule
                  />
                ) : null
              }
            />
          </span>
          <CaretDownIcon
            aria-hidden
            className={cn(
              "text-muted-foreground size-4 shrink-0 motion-safe:transition-transform",
              expanded && "rotate-180",
            )}
          />
        </CollapsibleTrigger>
        {isOwner ? (
          <Menu>
            <MenuTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={m.rule_menu({ rule: ruleText(rule) })}
                />
              }
            >
              <DotsThreeIcon weight="bold" />
            </MenuTrigger>
            <MenuPopup align="end" className="min-w-44">
              <RuleMenuItems
                covers={rule.covers}
                expanded={expanded}
                onSeeObjekts={() => changeExpanded(!expanded)}
                onEdit={() => setEditOpen(true)}
                onConfirm={setConfirm}
              />
            </MenuPopup>
          </Menu>
        ) : null}
      </div>
      {/* `hidden`: `holdInPlace` measures at once, before a height transition could end */}
      <CollapsiblePanel
        className={cn(
          "col-span-full min-w-0 motion-reduce:transition-none",
          closeAtOnce && "hidden",
        )}
      >
        <div className="mx-2 mt-1 mb-2 rounded-xl border">
          <h3 className="px-3 pt-3 pb-2 text-sm font-medium text-pretty wrap-anywhere">
            {ruleText(rule)}
          </h3>
          <RuleObjekts slug={list.slug} rule={rule} owner={isOwner} />
        </div>
      </CollapsiblePanel>
      {isOwner ? (
        <>
          <RuleDialog
            slug={list.slug}
            listName={list.name}
            follows={follows}
            rule={rule}
            open={editOpen}
            onOpenChange={setEditOpen}
          />
          <ConfirmRule
            slug={list.slug}
            rule={rule}
            action={confirm}
            onClose={() => setConfirm(null)}
            focusAfterDone={() => document.getElementById(LIST_TITLE_ID)}
          />
        </>
      ) : null}
    </Collapsible>
  );
}

function RuleObjekts({ slug, rule, owner }: { slug: string; rule: Rule; owner: boolean }) {
  const query = useInfiniteQuery(ruleObjektsOptions(slug, rule.id));

  if (query.isPending) {
    return (
      <div className="flex justify-center px-3 pb-3">
        <Spinner className="size-5" />
      </div>
    );
  }
  if (query.data === undefined) {
    return (
      <p className="text-destructive-foreground px-3 pb-3 text-sm">{refusalText(query.error)}</p>
    );
  }
  const groups = mergeRulePages(query.data.pages);
  if (groups.length === 0 && !query.hasNextPage) {
    return <p className="text-muted-foreground px-3 pb-3 text-sm">{emptyRuleText(rule.version)}</p>;
  }

  return (
    <div className="flex flex-col gap-2 px-3 pb-3">
      <RuleObjektRows
        artist={rule.artist}
        groups={groups}
        headed={query.data.pages[0]?.headed ?? false}
      />
      <InfiniteSentinel
        label={m.infinite_query_load_more_aria()}
        hasNextPage={query.hasNextPage}
        isFetchingNextPage={query.isFetchingNextPage}
        isError={query.isFetchNextPageError}
        fetchNextPage={() => void query.fetchNextPage({ cancelRefetch: false })}
      />
      <p className="text-muted-foreground text-xs">{fadedNote(rule.version, owner)}</p>
    </div>
  );
}

type RuleGroup = Awaited<ReturnType<typeof client.list.ruleObjekts>>["groups"][number];

function RuleObjektRows({
  artist,
  groups,
  headed,
}: {
  artist: string;
  groups: RuleGroup[];
  headed: boolean;
}) {
  const [ref, { width }] = useElementSize<HTMLDivElement>();
  const columns = ruleColumns(width);
  const rows = ruleRows(groups, headed, columns);

  return (
    <div ref={ref}>
      {/* `key`: every row's height changes with the column count, and virtua keeps what it
          measured */}
      {width > 0 ? (
        <WindowVirtualizer key={columns} data={rows}>
          {(row) =>
            row.type === "heading" ? (
              <h4
                key={row.key}
                className={cn("text-muted-foreground pb-2 text-xs", !row.first && "border-t pt-2")}
              >
                <span className="text-foreground font-semibold">
                  {shortNo(artist, row.group.season, row.group.collectionNo)}
                </span>
                {" · "}
                {m.rule_can_match({ count: formatCount(row.group.canMatch) })}
              </h4>
            ) : (
              <ul
                key={row.key}
                className="grid gap-2 pb-2"
                style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
              >
                {row.objekts.map((objekt) => (
                  <li key={objekt.slug}>
                    <ObjektCard objekt={objekt} faded={!objekt.wanted} hideLabel={false} />
                  </li>
                ))}
              </ul>
            )
          }
        </WindowVirtualizer>
      ) : null}
    </div>
  );
}
