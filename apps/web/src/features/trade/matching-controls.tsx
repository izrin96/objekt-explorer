import type { PostType } from "@repo/api/schemas/trade";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { TogglePrimitive } from "@/components/ui/toggle";
import { SingleSelect } from "@/features/filters/single-select";
import { ListRoleBadge } from "@/features/list/list-role-badge";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import {
  type CompareRefusal,
  compareOptions,
  compareRefusal,
  compareValue,
  comparedList,
  pickOf,
  scopeOf,
  type TradeList,
} from "./compare-rule";
import { ALL_LISTS, COMPARE } from "./compare-with";
import { MatchHelp } from "./match-help";
import { mutualCountOptions } from "./queries";

const COUNT_CAP = 99;

const REFUSAL_TEXT: Record<CompareRefusal, () => string> = {
  oneWay: m.trade_compare_why_one_way,
};

type Mode = "any" | "mutual";

type MatchingProps = {
  mode: Mode;
  urlType: PostType;
  list: string | undefined;
  tradeLists: readonly TradeList[];
  listReady: boolean;
  onChange: (patch: { match?: Mode; list?: string | undefined }) => void;
};

function MutualButton({
  pressed,
  onChange,
  count,
}: {
  pressed: boolean;
  onChange: (on: boolean) => void;
  count: number | undefined;
}) {
  const shown =
    count === undefined ? null : count > COUNT_CAP ? `${COUNT_CAP}+` : formatCount(count);
  return (
    <TogglePrimitive
      pressed={pressed}
      onPressedChange={onChange}
      render={
        <Button
          size="sm"
          variant="outline"
          className="data-pressed:border-foreground data-pressed:bg-input/64 dark:data-pressed:bg-input whitespace-nowrap"
        />
      }
      aria-label={
        shown && count
          ? m.trade_tab_with_count({ label: m.trade_mutual_only(), count: shown })
          : undefined
      }
    >
      {m.trade_mutual_only()}
      {count !== 0 ? (
        <span aria-hidden className="text-muted-foreground min-w-[2ch] text-xs">
          {shown}
        </span>
      ) : null}
    </TogglePrimitive>
  );
}

export function MatchingControls(props: MatchingProps) {
  const { mode, urlType, list, tradeLists, listReady, onChange } = props;
  const mutual = mode === "mutual";
  const scope = scopeOf(mode, urlType);
  const selected = comparedList(list, tradeLists, scope);
  // asked beside the feed on a cold cache, the count ranks everyone a second time
  const { data, isError } = useQuery({
    ...mutualCountOptions(comparedList(list, tradeLists, scopeOf("mutual", urlType))?.slug),
    enabled: listReady,
  });

  const setMutual = (on: boolean) => {
    const next: Mode = on ? "mutual" : "any";
    onChange({ match: next, list: comparedList(list, tradeLists, scopeOf(next, urlType))?.slug });
  };

  return (
    <>
      <SingleSelect
        label={m.trade_list_label()}
        options={[
          { value: ALL_LISTS, label: COMPARE.allLabel() },
          ...compareOptions(tradeLists).map((choice) => {
            const item = choice.kind === "pair" ? choice.have : choice.list;
            const refusal = compareRefusal(item, tradeLists, scope);
            return {
              value: item.slug,
              label:
                choice.kind === "pair" ? (
                  <span className="flex flex-wrap items-center gap-1.5">
                    <ListRoleBadge type={choice.have.listType} />
                    {choice.have.name}
                    <span aria-hidden className="text-muted-foreground">
                      ⇄
                    </span>
                    <ListRoleBadge type={choice.want.listType} />
                    {choice.want.name}
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5">
                    <ListRoleBadge type={item.listType} />
                    {item.name}
                  </span>
                ),
              text:
                choice.kind === "pair"
                  ? m.trade_list_pair_option({ have: choice.have.name, want: choice.want.name })
                  : item.name,
              disabled: refusal !== null,
              hint: refusal ? REFUSAL_TEXT[refusal]() : undefined,
            };
          }),
        ]}
        value={selected ? compareValue(selected, tradeLists) : ALL_LISTS}
        defaultValue={ALL_LISTS}
        showValue
        onChange={(value) => onChange({ list: value === ALL_LISTS ? undefined : value })}
      />
      <span className="flex items-center gap-1">
        <MutualButton
          pressed={mutual}
          onChange={setMutual}
          count={data ?? (isError ? 0 : undefined)}
        />
        <MatchHelp />
      </span>
    </>
  );
}

export function ComparedLine({
  mode,
  urlType,
  list,
  tradeLists,
}: Pick<MatchingProps, "mode" | "urlType" | "list" | "tradeLists">) {
  const selected = comparedList(list, tradeLists, scopeOf(mode, urlType));
  if (!selected) return null;
  return (
    <p className="text-muted-foreground text-xs text-pretty">
      {COMPARE.one(selected, pickOf(selected, tradeLists).paired)}
    </p>
  );
}
