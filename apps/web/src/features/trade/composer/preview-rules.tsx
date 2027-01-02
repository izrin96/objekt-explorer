import { DotsThreeIcon, PlusIcon } from "@phosphor-icons/react";
import { type FollowedRatio, ownRatioOf } from "@repo/api/schemas/trade-ratio";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Menu, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { Popover, PopoverPopup, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { SheetDescription, SheetHeader, SheetPanel, SheetTitle } from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";
import { RatioChip } from "@/features/list/ratio-chip";
import { RatioField } from "@/features/list/ratio-field";
import { type RatioSide, ratioLabel } from "@/features/list/ratio-text";
import { ConfirmRule } from "@/features/list/rules/confirm-rule";
import { listRulesOptions, RULE_KEYS, ruleObjektsOptions } from "@/features/list/rules/queries";
import { ruleInputOf } from "@/features/list/rules/rule-draft";
import { RuleFace } from "@/features/list/rules/rule-face";
import { shortNo } from "@/features/list/rules/rule-face-text";
import { mergeRulePages } from "@/features/list/rules/rule-layout";
import { RuleMenuItems } from "@/features/list/rules/rule-menu-items";
import { useRuleFaceText } from "@/features/list/rules/use-rule-face-text";
import { emptyRuleText, fadedNote, useRuleText } from "@/features/list/rules/words";
import { CardGridSkeleton } from "@/features/objekt/card-grid";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { versionName } from "@/features/objekt/reprint";
import { PanelCardGrid } from "@/features/objekt/virtual-card-grid";
import { LoadError } from "@/features/trade/load-error";
import { formatCount } from "@/lib/number";
import { client } from "@/lib/orpc";
import { refusalText } from "@/lib/refusal";
import { m } from "@/paraglide/messages";

export type Rule = Awaited<ReturnType<typeof client.list.rules>>[number];

type RuleSheetAction = (rule: Rule, from: HTMLElement | null) => void;

export function PreviewRules({
  slug,
  follows,
  ratio,
  empty,
  fallback,
  onAddRule,
  onEditRule,
  onSeeObjekts,
}: {
  slug: string;
  follows: FollowedRatio;
  ratio: RatioSide | null;
  empty: boolean;
  fallback: () => HTMLElement | null;
  onAddRule: () => void;
  onEditRule: RuleSheetAction;
  onSeeObjekts: RuleSheetAction;
}) {
  const rulesQuery = useQuery(listRulesOptions(slug));
  const rules = rulesQuery.data;
  const [confirm, setConfirm] = useState<{
    rule: Rule;
    action: "delete" | "detach";
    open: boolean;
  } | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex min-w-0 flex-col gap-1.5 empty:hidden">
      {rulesQuery.isError ? (
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
          {m.common_error_loading_data()}
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => void rulesQuery.refetch()}
          >
            {m.common_error_retry()}
          </Button>
        </p>
      ) : null}
      {rules && rules.length > 0 ? (
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {rules.map((rule) => (
            <li key={rule.id} className="flex min-w-0 items-center gap-0.5">
              <RuleChip rule={rule} slug={slug} follows={follows} ratio={ratio} />
              <RuleMenu
                rule={rule}
                onSeeObjekts={onSeeObjekts}
                onEditRule={onEditRule}
                onConfirm={(action) => setConfirm({ rule, action, open: true })}
              />
            </li>
          ))}
        </ul>
      ) : null}
      {confirm ? (
        <ConfirmRule
          key={confirm.rule.id}
          slug={slug}
          rule={confirm.rule}
          focusAfterDone={() => addRef.current ?? fallback()}
          action={confirm.open ? confirm.action : null}
          onClose={() =>
            setConfirm((current) =>
              current?.rule.id === confirm.rule.id ? { ...current, open: false } : current,
            )
          }
        />
      ) : null}
      {empty ? null : (
        <Button
          ref={addRef}
          type="button"
          variant="outline"
          size="xs"
          className="w-fit"
          onClick={onAddRule}
        >
          <PlusIcon />
          {m.rule_add()}
        </Button>
      )}
    </div>
  );
}

function RuleMenu({
  rule,
  onSeeObjekts,
  onEditRule,
  onConfirm,
}: {
  rule: Rule;
  onSeeObjekts: RuleSheetAction;
  onEditRule: RuleSheetAction;
  onConfirm: (action: "delete" | "detach") => void;
}) {
  const ruleText = useRuleText();
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <Menu>
      <MenuTrigger
        ref={trigger}
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-muted-foreground shrink-0"
            aria-label={m.rule_menu({ rule: ruleText(rule) })}
          />
        }
      >
        <DotsThreeIcon weight="bold" />
      </MenuTrigger>
      <MenuPopup align="end" className="min-w-44">
        <RuleMenuItems
          covers={rule.covers}
          onSeeObjekts={() => onSeeObjekts(rule, trigger.current)}
          onEdit={() => onEditRule(rule, trigger.current)}
          onConfirm={onConfirm}
        />
      </MenuPopup>
    </Menu>
  );
}

export function RuleObjektsSheet({ slug, rule }: { slug: string; rule: Rule }) {
  const ruleText = useRuleText();
  const query = useInfiniteQuery(ruleObjektsOptions(slug, rule.id));
  const groups = query.data ? mergeRulePages(query.data.pages) : [];
  const headed = query.data?.pages[0]?.headed ?? false;
  const sections = headed
    ? groups.map((group) => ({
        title: `${shortNo(rule.artist, group.season, group.collectionNo)} · ${m.rule_can_match({
          count: formatCount(group.canMatch),
        })}`,
        items: group.objekts,
      }))
    : [{ title: null, items: groups.flatMap((group) => group.objekts) }];

  return (
    <>
      <SheetHeader>
        <SheetTitle className="font-display">{ruleText(rule)}</SheetTitle>
        <SheetDescription>{fadedNote(rule.version, true)}</SheetDescription>
      </SheetHeader>
      <SheetPanel>
        {query.data === undefined ? (
          query.isError ? (
            <LoadError bordered={false} error={query.error} onRetry={() => void query.refetch()} />
          ) : (
            <CardGridSkeleton />
          )
        ) : groups.length === 0 && !query.hasNextPage ? (
          <p className="text-muted-foreground text-sm">{emptyRuleText(rule.version)}</p>
        ) : (
          <PanelCardGrid
            sections={sections}
            getKey={(objekt) => objekt.slug}
            renderItem={(objekt) => (
              <ObjektCard objekt={objekt} faded={!objekt.wanted} hideLabel={false} />
            )}
            more={{
              has: query.hasNextPage,
              loading: query.isFetchingNextPage,
              failed: query.isFetchNextPageError,
              load: () => void query.fetchNextPage({ cancelRefetch: false }),
            }}
          />
        )}
      </SheetPanel>
    </>
  );
}

function RuleChip({
  rule,
  slug,
  follows,
  ratio,
}: {
  rule: Rule;
  slug: string;
  follows: FollowedRatio;
  ratio: RatioSide | null;
}) {
  const ruleText = useRuleText();
  const [open, setOpen] = useState(false);
  const own = ratio && ownRatioOf(rule.ratio, follows);
  const text = useRuleFaceText()(rule, { total: rule.canMatch });
  const name = versionName(text.name, text.version);
  const spoken = [name, text.about, text.count, text.prio].filter(Boolean).join(" · ");
  const face = (
    <RuleFace
      text={text}
      samples={rule.samples}
      chip={own && ratio ? <RatioChip ratio={own} side={ratio} owner rule /> : null}
    />
  );
  if (!ratio) return face;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className="hover:bg-accent/50 focus-visible:ring-ring min-w-0 cursor-pointer rounded-lg outline-none focus-visible:ring-2"
        aria-label={
          own
            ? m.trade_composer_rule_ratio_set({
                rule: spoken,
                ratio: ratioLabel(own, ratio, { owner: true, rule: true }),
              })
            : m.trade_composer_rule_ratio({ rule: spoken })
        }
      >
        {face}
      </PopoverTrigger>
      <PopoverPopup className="w-80">
        <PopoverTitle className="text-sm">{ruleText(rule)}</PopoverTitle>
        <div className="mt-2">
          <RuleRatioForm rule={rule} slug={slug} follows={follows} onDone={() => setOpen(false)} />
        </div>
      </PopoverPopup>
    </Popover>
  );
}

function RuleRatioForm({
  rule,
  slug,
  follows,
  onDone,
}: {
  rule: Rule;
  slug: string;
  follows: FollowedRatio;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const stored = ownRatioOf(rule.ratio, follows);
  const [typed, setTyped] = useState(stored);
  const ratio = ownRatioOf(typed, follows);
  const save = useMutation({
    mutationFn: async (ratio: number | null) => {
      const input = ruleInputOf(rule);
      if (!input) throw new Error("rule has no definition to send back");
      await client.list.updateRule({ slug, ruleId: rule.id, rule: input, ratio });
    },
    onSuccess: async () => {
      onDone();
      toastManager.add({ type: "success", title: m.ratio_set_success() });
      await Promise.all(RULE_KEYS.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
    onError: (error) => {
      toastManager.add({
        type: "error",
        title: m.ratio_set_error(),
        description: refusalText(error),
      });
    },
  });
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (ratio !== stored) save.mutate(ratio);
      }}
    >
      <RatioField
        side="want"
        subject="rule"
        value={typed}
        onChange={setTyped}
        disabled={save.isPending}
        follows={follows}
      />
      <Button
        type="submit"
        size="sm"
        className="self-end"
        loading={save.isPending}
        disabled={ratio === stored}
      >
        {m.common_actions_save()}
      </Button>
    </form>
  );
}
