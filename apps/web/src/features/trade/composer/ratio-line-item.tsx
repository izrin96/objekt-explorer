import { PlusIcon, XIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { flushSync } from "react-dom";

import { MessageMarkup } from "@/components/shared/message-markup";
import { Button } from "@/components/ui/button";
import { useEditList } from "@/features/list/actions";
import { type StoredList, toDraft, toEditInput } from "@/features/list/list-draft";
import { RatioNumber } from "@/features/list/ratio-field";
import { ownRatioWords, ratioPair, type RatioSide } from "@/features/list/ratio-text";
import { m } from "@/paraglide/messages";

import { type RatioLineState, type RatioNumbers, ratioToSend, type TypedRatio } from "./ratio-line";

export type RatioLineProps = {
  line: RatioLineState;
  onTyped: (typed: TypedRatio) => void;
};

export function RatioLine({ line, onTyped }: RatioLineProps) {
  const root = useRef<HTMLDivElement>(null);
  if (line.kind === "off") return null;
  const change = (typed: TypedRatio) => {
    flushSync(() => onTyped(typed));
    root.current?.querySelector<HTMLElement>("input, button")?.focus();
  };

  return (
    <div ref={root} className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      {line.kind === "line" ? (
        <>
          <RatioSentence ratio={line.ratio} onChange={onTyped} />
          <Button variant="ghost" size="xs" onClick={() => change("none")}>
            <XIcon />
            {m.ratio_remove()}
          </Button>
        </>
      ) : (
        <Button
          variant="ghost"
          size="xs"
          className="-ms-2"
          onClick={() =>
            change(line.kind === "both" ? ratioPair(line.have, "have") : { give: 1, get: 1 })
          }
        >
          <PlusIcon />
          {line.kind === "both" ? m.ratio_set_one() : m.ratio_add()}
        </Button>
      )}
    </div>
  );
}

function RatioSentence({
  ratio,
  onChange,
}: {
  ratio: RatioNumbers;
  onChange: (ratio: RatioNumbers) => void;
}) {
  const words = ownRatioWords(ratioToSend({ kind: "line", ratio })!);
  return (
    <div className="text-sm leading-9">
      <MessageMarkup
        parts={m.ratio_post_own.parts({ give: "", get: "" })}
        markup={{
          give: () => (
            <RatioNumber
              value={ratio.give}
              onChange={(give) => onChange({ ...ratio, give })}
              label={m.ratio_field_mine({ ratio: words })}
              emptyIsOne
            />
          ),
          get: () => (
            <RatioNumber
              value={ratio.get}
              onChange={(get) => onChange({ ...ratio, get })}
              label={m.ratio_field_theirs({ ratio: words })}
              emptyIsOne
            />
          ),
        }}
      />
    </div>
  );
}

/** A side's list's own Ratio for all, where the post has no ratio in its place. */
export function SideRatio({
  stored,
  side,
  ratio,
  removable,
}: {
  stored: StoredList;
  side: RatioSide;
  ratio: number;
  removable: boolean;
}) {
  const edit = useEditList(m.ratio_set_success);
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2">
      <p className="text-sm text-pretty">{ownRatioWords(ratioPair(ratio, side))}</p>
      {removable ? (
        <Button
          variant="ghost"
          size="xs"
          loading={edit.isPending}
          onClick={() =>
            edit.mutate(toEditInput(stored.slug, { ...toDraft(stored), ratio: null }, stored.ratio))
          }
        >
          <XIcon />
          {m.ratio_remove()}
        </Button>
      ) : null}
    </div>
  );
}
