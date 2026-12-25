import { ArrowsLeftRightIcon, WarningIcon } from "@phosphor-icons/react";
import type { ReactNode, Ref } from "react";

import { WithNumber, WithNumbers } from "@/components/shared/with-number";
import { Button } from "@/components/ui/button";
import { nearCountText } from "@/lib/near-text";
import { TONE_EDGE, TONE_FILL, TONE_INK } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { type NearGroup, nearPicksOf } from "../near-picks";
import { objektsIn } from "../set-picks";
import { matchesFit } from "./matches";
import type { AddedMatches } from "./types";

export function NearLine({
  group,
  names,
  onAdd,
}: {
  group: NearGroup;
  names: string;
  onAdd: () => void;
}) {
  const count = objektsIn(nearPicksOf(group));
  return (
    <div className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-dashed px-3 py-2">
      <p className="min-w-0 flex-1 text-sm text-pretty">
        {m.offer_near_line({ more: nearCountText(group.verb, count), names })}
      </p>
      <Button variant="outline" size="xs" onClick={onAdd}>
        {count === 1 ? m.offer_near_add_one() : m.offer_near_add()}
      </Button>
    </div>
  );
}

export function StatusLine({
  tone,
  children,
  action,
}: {
  tone: "progress" | "warning";
  children: ReactNode;
  action?: ReactNode;
}) {
  const Icon = tone === "progress" ? ArrowsLeftRightIcon : WarningIcon;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-2",
        TONE_FILL[tone],
        TONE_EDGE[tone],
      )}
    >
      <Icon aria-hidden className={cn("size-4 shrink-0", TONE_INK[tone])} />
      <p className={cn("min-w-0 flex-1 text-sm text-pretty", TONE_INK[tone])}>{children}</p>
      {action}
    </div>
  );
}

function addedText(
  { give, get, list }: { give: number; get: number; list: string | null },
  marks: { give: string; get: string },
) {
  if (give > 0 && get > 0) {
    return list === null
      ? m.offer_matches_added(marks)
      : m.offer_matches_added_post({ ...marks, list });
  }
  if (give > 0) {
    if (list === null) {
      return give === 1
        ? m.offer_matches_added_give_one()
        : m.offer_matches_added_give({ count: marks.give });
    }
    return give === 1
      ? m.offer_matches_added_post_give_one({ list })
      : m.offer_matches_added_post_give({ count: marks.give, list });
  }
  if (list === null) {
    return get === 1
      ? m.offer_matches_added_get_one()
      : m.offer_matches_added_get({ count: marks.get });
  }
  return get === 1
    ? m.offer_matches_added_post_get_one({ list })
    : m.offer_matches_added_post_get({ count: marks.get, list });
}

export function MatchesLine({
  added,
  taken,
  onRemove,
  onUndo,
  nearNames,
  takenNames,
  removeRef,
  undoRef,
}: {
  added: AddedMatches;
  nearNames: string | null;
  takenNames: string | null;
  taken: number | null;
  onRemove: () => void;
  onUndo: () => void;
  removeRef: Ref<HTMLButtonElement>;
  undoRef: Ref<HTMLButtonElement>;
}) {
  const nearOnly = added.keys.give.length + added.keys.get.length === 0;
  const alsoTook = (line: string) =>
    takenNames ? m.offer_matches_cleared_with_near({ line, names: takenNames }) : line;
  if (taken !== null) {
    return (
      <StatusLine
        tone="progress"
        action={
          <Button ref={undoRef} variant="outline" size="xs" onClick={onUndo}>
            {m.common_actions_undo()}
          </Button>
        }
      >
        {nearOnly || taken === 0 ? (
          m.offer_near_cleared({ names: takenNames ?? "" })
        ) : taken === 1 ? (
          alsoTook(m.offer_matches_cleared_one())
        ) : (
          <WithNumber
            count={taken}
            render={(count) => alsoTook(m.offer_matches_cleared({ count }))}
          />
        )}
      </StatusLine>
    );
  }
  const give = added.keys.give.length;
  const get = added.keys.get.length === 0 ? 0 : (added.getObjekts ?? added.keys.get.length);
  const fit = matchesFit(added);
  const remove = (
    <Button ref={removeRef} variant="outline" size="xs" onClick={onRemove}>
      {nearOnly ? m.common_actions_remove() : m.offer_matches_remove()}
    </Button>
  );
  if (nearOnly) {
    return (
      <StatusLine tone="progress" action={remove}>
        {m.offer_near_added({ names: nearNames ?? "" })}
      </StatusLine>
    );
  }
  return (
    <StatusLine tone="progress" action={remove}>
      <WithNumbers
        numbers={{
          give,
          get,
          fitGive: fit.give ?? 0,
          fitGet: fit.get ?? 0,
          matchedGive: added.matched.give,
          matchedGet: added.matched.get,
        }}
        render={(marks) => {
          const line = addedText({ give, get, list: added.postName }, marks);
          const caps = [
            fit.give !== null
              ? m.offer_matches_capped_give({ max: marks.fitGive, count: marks.matchedGive })
              : null,
            fit.get !== null
              ? m.offer_matches_capped_get({ max: marks.fitGet, count: marks.matchedGet })
              : null,
          ].filter((cap) => cap !== null);
          const capped =
            caps.length === 0
              ? line
              : m.offer_matches_with_caps({
                  line,
                  caps:
                    caps.length === 2
                      ? m.offer_matches_caps_both({ give: caps[0]!, get: caps[1]! })
                      : caps[0]!,
                });
          return nearNames ? m.offer_matches_with_near({ line: capped, names: nearNames }) : capped;
        }}
      />
    </StatusLine>
  );
}
