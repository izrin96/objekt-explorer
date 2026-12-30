import { type ListRuleInput, ruleDef } from "@repo/api/schemas/list-rule";

import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { useRuleText } from "./words";

export function RulePreview({
  input,
  counts,
  pending,
}: {
  input: ListRuleInput | null;
  counts:
    | {
        covers: number;
        owned: number;
        canMatch: number;
        problem: "nothing_to_match" | "no_collections" | null;
      }
    | undefined;
  pending: boolean;
}) {
  const ruleText = useRuleText();
  const label = input === null ? null : ruleText(ruleDef(input));
  return (
    <div role="status" aria-busy={pending}>
      {input === null ? (
        <p className="text-muted-foreground text-sm">{m.rule_incomplete()}</p>
      ) : (
        <div className="bg-muted/48 flex flex-col gap-1 rounded-lg border px-3 py-2.5">
          <span className="text-sm">{label}</span>
          {counts === undefined ? (
            <span className="text-muted-foreground text-xs">{m.rule_counting()}</span>
          ) : counts.problem === "no_collections" ? (
            <span className="text-destructive-foreground text-xs text-pretty">
              {input.version === "reprint" ? m.rule_no_reprints() : m.rule_no_collections()}
            </span>
          ) : (
            <>
              <span className="text-muted-foreground text-xs">
                {counts.covers === 1
                  ? m.rule_preview_counts_one({ owned: formatCount(counts.owned) })
                  : m.rule_preview_counts({
                      covers: formatCount(counts.covers),
                      owned: formatCount(counts.owned),
                    })}{" "}
                ·{" "}
                <span className="text-foreground font-medium">
                  {m.rule_can_match({ count: formatCount(counts.canMatch) })}
                </span>
              </span>
              {counts.problem === "nothing_to_match" ? (
                <span className="text-destructive-foreground text-xs text-pretty">
                  {m.rule_nothing_to_match()}
                </span>
              ) : null}
            </>
          )}
        </div>
      )}
    </div>
  );
}
